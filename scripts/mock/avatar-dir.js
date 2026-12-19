const { readdirSync } = require('node:fs')
const { join } = require('node:path')

// The pictures are versioned in scripts/mock/avatars/; MOCK_AVATARS_DIR points at another set.
function avatarDir({ env = process.env, local = join(__dirname, 'avatars') } = {}) {
  return env.MOCK_AVATARS_DIR || local
}

// Every picture the mock shows: each persona's but nuevo's (a new account has none yet) and the
// four platform ones. start.mjs refuses to start while any is missing.
function missingAvatars(dir, usernames) {
  const names = [...usernames.filter(name => name !== 'nuevo'), ...['ra', 'steam', 'psn', 'xbox'].map(p => 'platform-' + p)]
  let files = []
  try {
    files = readdirSync(dir)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  return names.filter(name => !['png', 'jpg', 'webp'].some(ext => files.includes(name + '.' + ext)))
}

module.exports = { avatarDir, missingAvatars }
