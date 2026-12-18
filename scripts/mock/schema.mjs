import { readdir, readFile } from 'node:fs/promises'

export async function schema(db) {
  const migrations = new URL('../../migrations/', import.meta.url)
  const files = (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()
  for (const file of [new URL('./base-schema.sql', import.meta.url), ...files.map(name => new URL(name, migrations))]) {
    try {
      await db.exec(await readFile(file, 'utf8'))
    } catch (error) {
      throw new Error(file.pathname + ': ' + error.message, { cause: error })
    }
  }
  return files.length
}
