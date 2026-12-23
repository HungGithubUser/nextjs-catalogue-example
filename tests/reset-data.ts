// Puts the seed data back. Runs before every test, so no test depends on another
// one. The table itself comes from `npm run db:setup`.
import { readFile } from 'node:fs/promises'
import pg from 'pg'

export async function runAsAdmin(statement: string) {
  const client = new pg.Client({ connectionString: process.env.ADMIN_DATABASE_URL })
  await client.connect()
  try {
    await client.query(statement)
  } finally {
    await client.end()
  }
}

export async function resetData() {
  const seed = await readFile('db/seed.sql', 'utf8')
  await runAsAdmin(`truncate components restart identity; ${seed}`)
}
