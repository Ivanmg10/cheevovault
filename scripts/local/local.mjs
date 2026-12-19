import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { constants, existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import accounts from '../mock/personas.js'
import helpers from './helpers.js'

const { parseNetstat, parseLsof, classify, isBroken, windowTitle, mainWorktree, consoleOf, settings } = helpers
const root = fileURLToPath(new URL('../../', import.meta.url))
const windows = process.platform === 'win32'
const run = promisify(execFile)
const url = ({ host, port }) => `http://${host}:${port}`

async function ensureEnv() {
  const target = join(root, '.env.local')
  if (existsSync(target)) return true
  const { stdout } = await run('git', ['worktree', 'list', '--porcelain'], { cwd: root })
  const main = mainWorktree(stdout)
  const source = main && join(main, '.env.local')
  if (!source || !existsSync(source)) return false
  await copyFile(source, target, constants.COPYFILE_EXCL)
  console.log('Copied .env.local from ' + source)
  return true
}

async function listener(port) {
  if (windows) {
    const { stdout } = await run('netstat', ['-ano'], { maxBuffer: 8 * 1024 * 1024 })
    return parseNetstat(stdout, port)
  }
  try {
    const { stdout } = await run('lsof', ['-nP', '-iTCP:' + port, '-sTCP:LISTEN', '-t'])
    return parseLsof(stdout)
  } catch (error) {
    if (error.code === 1 && !error.stderr) return null
    throw error
  }
}

async function lockPort(distDir) {
  const path = join(root, distDir, 'dev', 'lock')
  try {
    const { pid, port } = JSON.parse(await readFile(path, 'utf8'))
    if (!Number.isSafeInteger(pid) || pid <= 0) return null
    try {
      process.kill(pid, 0)
    } catch (error) {
      if (error.code === 'ESRCH') {
        await unlink(path)
        return null
      }
      if (error.code !== 'EPERM') throw error
    }
    return Number(port)
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null
    throw error
  }
}

async function checkHealth(server, timeout = 60_000) {
  try {
    const response = await fetch(url(server) + '/', {
      redirect: 'manual', signal: AbortSignal.timeout(timeout),
    })
    return isBroken(response.status, await response.text()) ? 'broken' : 'healthy'
  } catch {
    return 'timeout'
  }
}

async function windowOf(pid) {
  const query = 'Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine | ConvertTo-Json -Compress'
  try {
    const { stdout } = await run('powershell', ['-NoProfile', '-Command', query], { maxBuffer: 32 * 1024 * 1024 })
    return consoleOf(JSON.parse(stdout), pid)
  } catch {
    return null
  }
}

async function stopPort(port) {
  const pid = await listener(port)
  if (!pid) return null
  try {
    if (windows) await run('taskkill', ['/PID', String(await windowOf(pid) ?? pid), '/T', '/F'])
    else process.kill(pid, 'SIGTERM')
  } catch (error) {
    // The mock parent may have already closed its socket on child exit.
    if (await listener(port)) throw error
  }
  const deadline = Date.now() + 10_000
  while (await listener(port)) {
    if (Date.now() >= deadline) throw new Error(`Port ${port} is still occupied`)
    await sleep(200)
  }
  return `:${port} (PID ${pid})`
}

async function launch(server, title) {
  const { name, port, dbPort, distDir, command } = server
  const env = { ...process.env, NEXT_DIST_DIR: distDir, PORT: String(port) }
  if (dbPort) Object.assign(env, { MOCK_PORT: String(port), MOCK_DB_PORT: String(dbPort) })
  const options = { cwd: root, env, detached: true, stdio: 'ignore' }
  await mkdir(join(root, distDir), { recursive: true })
  const child = windows
    ? spawn('cmd.exe', ['/c', 'start', `"${title}"`, 'cmd', '/k', command],
      { ...options, windowsVerbatimArguments: true })
    : spawn('sh', ['-c', `${command} > ${distDir}/local.log 2>&1`], options)
  await once(child, 'spawn')
  child.unref()

  const deadline = Date.now() + 180_000
  while (Date.now() < deadline) {
    const remaining = Math.max(1, deadline - Date.now())
    if (await checkHealth(server, Math.min(60_000, remaining)) === 'healthy') return
    await sleep(1000)
  }
  throw new Error(`${name} did not become healthy in 180 seconds`)
}

async function manage(server, stop) {
  const { name, port, dbPort, distDir } = server
  const title = windowTitle(name, port, basename(root))
  try {
    if (stop) {
      const stopped = [await stopPort(port)]
      if (dbPort) stopped.push(await stopPort(dbPort))
      await lockPort(distDir)
      console.log(name, stopped.some(Boolean) ? 'stopped ' + stopped.filter(Boolean).join(', ') : 'already stopped')
      return
    }
    if (name === 'app' && !await ensureEnv()) {
      console.error('Skipped app — the normal server needs .env.local')
      process.exitCode = 1
      return
    }
    const listeningPid = await listener(port)
    const locked = await lockPort(distDir)
    const health = listeningPid && locked === port ? await checkHealth(server) : null
    const action = classify({ listeningPid, lockPort: locked, port, health })
    if (action !== 'reuse') {
      if (action === 'restart') await stopPort(port)
      if (dbPort) await stopPort(dbPort)
      await lockPort(distDir)
      await launch(server, title)
    }
    const result = { start: 'started', restart: 'restarted', reuse: 'reused' }[action]
    console.log(`✓ ${name.padEnd(5)} ${url(server)}  (${result})`)
    if (dbPort) {
      console.log('Use 127.0.0.1 for the mock and localhost for the app. Cookies are shared across ports on the same host.')
      console.log(accounts.personas.slice(0, 5).map(p => `${p.username} / ${p.password}`).join(' · '))
    }
  } catch (error) {
    const location = windows ? `window "${title}"` : join(root, distDir, 'local.log')
    console.error(`✗ ${name} ${url(server)} — ${error.message}. Check ${location}`)
    process.exitCode = 1
  }
}

try {
  const { servers, stop } = settings(process.argv.slice(2), process.env)
  console.log(root)
  await Promise.all(servers.map(server => manage(server, stop)))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
