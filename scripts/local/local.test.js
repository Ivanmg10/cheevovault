const {
  parseNetstat, parseLsof, classify, isBroken, windowTitle, mainWorktree, consoleOf, settings,
} = require('./helpers')

test.each(['0.0.0.0', '[::]', '[::1]'])('netstat finds only the local TCP listener on %s', host => {
  const rows = [
    '  TCP  127.0.0.1:30001  0.0.0.0:0  LISTENING  12',
    '  TCP  127.0.0.1:3000  127.0.0.1:80  ESTABLISHED  13',
    '  TCP  127.0.0.1:80  127.0.0.1:3000  ESTABLISHED  14',
    '  UDP  127.0.0.1:3000  *:*  15',
    `  TCP  ${host}:3000  [::]:0  LISTENING  16`,
  ].join('\r\n')
  expect(parseNetstat(rows, 3000)).toBe(16)
  expect(parseNetstat(rows, 3100)).toBeNull()
})

test.each(['0.0.0.0:0', '[::]:0', '*:*'])('netstat identifies listeners by foreign address %s regardless of locale', foreign => {
  expect(parseNetstat(`TCP  127.0.0.1:3000  ${foreign}  ABHÖREN  42`, 3000)).toBe(42)
})

test('netstat ignores established connections on the requested port', () => {
  expect(parseNetstat('TCP  127.0.0.1:3000  127.0.0.1:51234  HERGESTELLT  43', 3000)).toBeNull()
})

test('lsof returns the first positive PID or null', () => {
  expect(parseLsof('431\n432\n')).toBe(431)
  expect(parseLsof('')).toBeNull()
  expect(parseLsof('0')).toBeNull()
})

test.each([
  [null, 3000, 'broken', 'start'],
  [10, 3000, 'healthy', 'reuse'],
  [10, null, 'healthy', 'restart'],
  [10, 3100, 'healthy', 'restart'],
  [10, 3000, 'broken', 'restart'],
  [10, 3000, 'timeout', 'restart'],
])('listener %s lock %s health %s → %s', (listeningPid, lockPort, health, result) => {
  expect(classify({ listeningPid, lockPort, port: 3000, health })).toBe(result)
})

test.each([[302, '', false], [499, 'ok', false], [500, '', true],
  [200, 'Error: Jest worker encountered 2 child process exceptions', true],
])('health for %i and %s', (status, body, broken) => {
  expect(isBroken(status, body)).toBe(broken)
})

test('titles distinguish worktrees and mock windows', () => {
  expect(windowTitle('app', 3000, 'my folder')).toBe('CheevoVault :3000 · my folder')
  expect(windowTitle('mock', 3100, '256')).toBe('CheevoVault :3100 mock · 256')
})

test('main checkout is the first worktree, preserving spaces', () => {
  expect(mainWorktree('worktree C:/main repo\r\nHEAD abc\r\n\r\nworktree C:/256\r\n')).toBe('C:/main repo')
  expect(mainWorktree('')).toBeNull()
})

test('defaults, overrides and stop selection', () => {
  expect(settings([], {}).servers).toMatchObject([
    { name: 'app', host: 'localhost', port: 3000 },
    { name: 'mock', host: '127.0.0.1', port: 3100 },
  ])
  expect(settings(['--stop', '--only', 'mock'], { MOCK_PORT: '4100', MOCK_DB_PORT: '5100' }))
    .toMatchObject({ stop: true, servers: [{ name: 'mock', port: 4100, dbPort: 5100 }] })
  expect(settings(['--only', 'app'], { PORT: '4000' }).servers[0].port).toBe(4000)
})

test('invalid flags and unsafe port choices fail before touching processes', () => {
  expect(() => settings(['--only'], {})).toThrow()
  expect(() => settings(['--only', 'other'], {})).toThrow()
  expect(() => settings(['--stpo'], {})).toThrow()
  expect(() => settings([], { PORT: '0' })).toThrow()
  expect(() => settings([], { MOCK_DB_PORT: '3000' })).toThrow()
})

test('stopping a server closes the console window it was started in', () => {
  const processes = [
    { ProcessId: 1, ParentProcessId: 0, Name: 'explorer.exe', CommandLine: 'explorer' },
    { ProcessId: 10, ParentProcessId: 1, Name: 'cmd.exe', CommandLine: 'cmd  /k npm run dev:mock' },
    { ProcessId: 11, ParentProcessId: 10, Name: 'node.exe', CommandLine: 'node npm-cli.js run dev:mock' },
    { ProcessId: 12, ParentProcessId: 11, Name: 'node.exe', CommandLine: 'node start-server.js' },
    { ProcessId: 20, ParentProcessId: 1, Name: 'cmd.exe', CommandLine: 'cmd /c something else' },
    { ProcessId: 21, ParentProcessId: 20, Name: 'node.exe', CommandLine: 'node server.js' },
  ]
  expect(consoleOf(processes, 12)).toBe(10)
  expect(consoleOf(processes, 21)).toBeNull()
  expect(consoleOf(processes, 99)).toBeNull()
  expect(consoleOf([{ ProcessId: 5, ParentProcessId: 5, Name: 'node.exe' }], 5)).toBeNull()
})
