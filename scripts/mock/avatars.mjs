import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import platformAvatars from './platform-avatars.js'
import { AVATAR_MAX_BYTES, avatarUrl, sniffImageType } from '../../src/lib/avatarImage.ts'

export async function avatars(db, ids, dir = platformAvatars.dir) {
  const files = await readdir(dir, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  for (const [name, id] of Object.entries(ids)) {
    for (const ext of ['png', 'jpg', 'webp']) {
      const file = name + '.' + ext
      if (!files.some(f => f.isFile() && f.name === file)) continue
      const path = dir instanceof URL ? new URL(file, dir) : join(dir, file)
      const { size } = await stat(path)
      const bytes = size > AVATAR_MAX_BYTES ? null : await readFile(path)
      const mime = bytes && bytes.length <= AVATAR_MAX_BYTES && sniffImageType(bytes)
      if (!mime) {
        console.warn('[mock] ignoring invalid or oversized avatar ' + file)
        continue
      }
      await db.query('INSERT INTO user_avatars(user_id,image,mime) VALUES ($1,$2,$3)', [id, bytes, mime])
      await db.query('UPDATE users SET avatar = $1 WHERE id = $2', [avatarUrl(id, Date.now()), id])
      break
    }
  }
}
