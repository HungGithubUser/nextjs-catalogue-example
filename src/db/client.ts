// The app's only way to the database. The pool and `db` are not exported on purpose:
// every query must go through withRole(), so it always runs as viewer or editor.
import 'server-only'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import type { Role } from '@/lib/session'

// Keep one pool across hot reloads in `next dev`.
const globalForPool = globalThis as { cataloguePool?: Pool }
const pool = (globalForPool.cataloguePool ??= createPool())

function createPool() {
  const newPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 5000, // the default is to wait forever
  })
  // Without a listener, a lost idle connection is an uncaught error and can stop Node.
  // The pool removes the connection itself and opens a new one when needed.
  newPool.on('error', (error) => console.error('Idle database connection lost:', error.message))
  return newPool
}

const db = drizzle({ client: pool })

/** For the tests, so they can finish. */
export const closePool = () => pool.end()

// Fixed names, never user input: SET ROLE cannot take a query parameter.
const DATABASE_ROLE = { viewer: 'catalogue_viewer', editor: 'catalogue_editor' } as const

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/**
 * Runs `work` in one transaction as the given database role.
 * SET LOCAL lasts until COMMIT or ROLLBACK, so the next request that gets
 * this pooled connection starts as catalogue_app again, which may read nothing.
 */
export async function withRole<T>(role: Role, work: (tx: Tx) => Promise<T>): Promise<T> {
  // Checked here and not at the top of the file, because the build loads this file without a database.
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env first.')
  }
  return db.transaction(async (tx) => {
    await tx.execute(sql.raw(`set local role ${DATABASE_ROLE[role]}`))
    return work(tx)
  })
}
