const { spawnSync } = require('node:child_process')
const { once } = require('node:events')

// Next starts its own worker. On Unix the detached CLI leads a process group.
async function waitForNext(child, runtime = process, killTree = spawnSync) {
  let stopping = false
  const stop = () => {
    if (stopping || !child.pid) return
    stopping = true
    if (runtime.platform === 'win32') {
      const result = killTree('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
      if (result.status !== 0 && child.exitCode === null && !child.signalCode) child.kill()
    } else {
      try {
        runtime.kill(-child.pid, 'SIGTERM')
      } catch (error) {
        if (error.code !== 'ESRCH') throw error
      }
    }
  }
  runtime.on('SIGINT', stop)
  runtime.on('SIGTERM', stop)
  try {
    const [code] = await once(child, 'exit')
    return stopping ? 0 : code ?? 0
  } finally {
    stop()
    runtime.off('SIGINT', stop)
    runtime.off('SIGTERM', stop)
  }
}

module.exports = { waitForNext }
