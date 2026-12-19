const { execFileSync } = require('node:child_process')
const { readdirSync } = require('node:fs')
const { join } = require('node:path')
const { mainWorktree } = require('../local/helpers')

function hasImages(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .some(file => file.isFile() && /\.(png|jpg|webp)$/i.test(file.name))
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

function avatarDir({ env = process.env, local = join(__dirname, 'avatars'), exec = execFileSync } = {}) {
  if (env.MOCK_AVATARS_DIR) return env.MOCK_AVATARS_DIR
  if (hasImages(local)) return local

  let main
  try {
    main = mainWorktree(exec('git', ['worktree', 'list', '--porcelain'], {
      cwd: join(__dirname, '../..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }))
  } catch {
    return local
  }
  const shared = main && join(main, 'scripts', 'mock', 'avatars')
  return shared && hasImages(shared) ? shared : local
}

module.exports = { avatarDir }
