const { parseArgs } = require('node:util')

function parseNetstat(output, port) {
  for (const row of output.split('\n')) {
    const fields = row.trim().split(/\s+/)
    const [protocol, local, foreign] = fields
    const pid = fields.at(-1)
    if (protocol === 'TCP' && local?.endsWith(':' + port) &&
        ['0.0.0.0:0', '[::]:0', '*:*'].includes(foreign) && /^\d+$/.test(pid) && Number(pid) > 0) {
      return Number(pid)
    }
  }
  return null
}

function parseLsof(output) {
  const pid = output.trim().split(/\s+/)[0]
  return /^\d+$/.test(pid) && Number(pid) > 0 ? Number(pid) : null
}

function classify({ listeningPid, lockPort, port, health }) {
  if (!listeningPid) return 'start'
  return lockPort === port && health === 'healthy' ? 'reuse' : 'restart'
}

function isBroken(status, body) {
  return status >= 500 || body.includes('Jest worker encountered')
}

function windowTitle(name, port, folder) {
  return `CheevoVault :${port}${name === 'mock' ? ' mock' : ''} · ${folder}`
}

function mainWorktree(porcelain) {
  return /^worktree (.+)$/m.exec(porcelain)?.[1] ?? null
}

// The console window a dev server was started in (`cmd /k npm run dev…`), so stopping the
// server closes its window too instead of leaving an empty one behind.
function consoleOf(processes, pid) {
  const byPid = new Map(processes.map(p => [p.ProcessId, p]))
  const seen = new Set()
  for (let p = byPid.get(pid); p && !seen.has(p.ProcessId); p = byPid.get(p.ParentProcessId)) {
    seen.add(p.ProcessId)
    if (/^cmd\.exe$/i.test(p.Name) && /\s\/k\s/i.test(p.CommandLine ?? '') && /npm run dev/.test(p.CommandLine ?? '')) {
      return p.ProcessId
    }
  }
  return null
}

function settings(args, env) {
  const { values: { only, stop } } = parseArgs({
    args, options: { only: { type: 'string' }, stop: { type: 'boolean', default: false } },
  })
  const port = (key, fallback) => {
    const value = Number(env[key] ?? fallback)
    if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error('Invalid ' + key)
    return value
  }
  const app = { name: 'app', host: 'localhost', port: port('PORT', 3000), distDir: '.next', command: 'npm run dev' }
  const mock = {
    name: 'mock', host: '127.0.0.1', port: port('MOCK_PORT', 3100), dbPort: port('MOCK_DB_PORT', 54329),
    distDir: '.next-mock', command: 'npm run dev:mock',
  }
  if (new Set([app.port, mock.port, mock.dbPort]).size !== 3) throw new Error('Ports must be distinct')
  const servers = [app, mock].filter(server => only === undefined || server.name === only)
  if (!servers.length) throw new Error('Expected --only app or --only mock')
  return { servers, stop }
}

module.exports = { parseNetstat, parseLsof, classify, isBroken, windowTitle, mainWorktree, consoleOf, settings }
