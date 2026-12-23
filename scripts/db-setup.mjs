// Resets the demo database: roles, table, RLS policies, seed data.
// Connects as the admin. The app itself never uses this connection.
import { readFile } from 'node:fs/promises'
import pg from 'pg'

const url = process.env.ADMIN_DATABASE_URL
if (!url) throw new Error('ADMIN_DATABASE_URL is not set. Copy .env.example to .env first.')

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  for (const file of ['schema.sql', 'seed.sql']) {
    await client.query(await readFile(new URL(`../db/${file}`, import.meta.url), 'utf8'))
  }
  const { rows } = await client.query('select count(*)::int as n from components')
  console.log(`Database ready: ${rows[0].n} components.`)
} finally {
  await client.end()
}
