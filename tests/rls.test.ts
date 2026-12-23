// Integration test against the real database.
// Proves: a viewer cannot read or change drafts, even with hand-written SQL
// sent through the app's own login (catalogue_app). No UI is involved.
import { sql } from 'drizzle-orm'
import pg from 'pg'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { closePool, withRole } from '@/db/client'
import { resetData } from './reset-data'

const admin = new pg.Pool({ connectionString: process.env.ADMIN_DATABASE_URL })
// One connection only, so "the next user of this connection" is predictable.
const appLogin = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 })

afterAll(() => Promise.all([admin.end(), appLogin.end(), closePool()]))
beforeEach(resetData)

/** Hand-written SQL in one transaction, the way the app sets the role. No ORM. */
async function rawAs(role: 'catalogue_viewer' | 'catalogue_editor' | null, text: string) {
  const client = await appLogin.connect()
  try {
    await client.query('begin')
    if (role) await client.query(`set local role ${role}`)
    const result = await client.query(text)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

const DRAFT = 'TS-300X'
const draftAsAdmin = async () =>
  (await admin.query('select name, published from components where part_number = $1', [DRAFT]))
    .rows[0]

describe('the login the app uses', () => {
  it('is not a superuser, cannot bypass RLS and does not own the table', async () => {
    const { rows } = await admin.query(
      `select rolsuper, rolbypassrls, rolinherit,
              (select tableowner from pg_tables where tablename = 'components') as owner
         from pg_roles where rolname = 'catalogue_app'`,
    )
    expect(rows[0]).toEqual({
      rolsuper: false,
      rolbypassrls: false,
      rolinherit: false,
      owner: 'postgres',
    })
  })

  it('connects as catalogue_app', async () => {
    const { rows } = await rawAs(null, 'select session_user, current_user')
    expect(rows[0]).toEqual({ session_user: 'catalogue_app', current_user: 'catalogue_app' })
  })

  it('can read nothing before a role is set (fails closed)', async () => {
    await expect(rawAs(null, 'select * from components')).rejects.toMatchObject({
      code: '42501', // insufficient_privilege
    })
  })
})

describe('viewer', () => {
  it('gets published rows only from a raw "select *"', async () => {
    const { rows } = await rawAs('catalogue_viewer', 'select part_number, published from components')
    expect(rows).toHaveLength(12)
    expect(rows.every((row) => row.published)).toBe(true)
  })

  it('gets nothing when asking for drafts directly', async () => {
    const byFlag = await rawAs('catalogue_viewer', 'select * from components where not published')
    const byKey = await rawAs(
      'catalogue_viewer',
      `select * from components where part_number = '${DRAFT}'`,
    )
    expect(byFlag.rows).toEqual([])
    expect(byKey.rows).toEqual([])
  })

  it('gets no drafts through the app helper withRole() either', async () => {
    const result = await withRole('viewer', (tx) =>
      tx.execute(sql`select count(*)::int as n from components where not published`),
    )
    expect(result.rows[0]).toEqual({ n: 0 })
  })

  it('cannot update a draft, and the row stays as it was', async () => {
    const before = await draftAsAdmin()
    await expect(
      rawAs(
        'catalogue_viewer',
        `update components set name = 'hacked', published = true where part_number = '${DRAFT}'`,
      ),
    ).rejects.toMatchObject({ code: '42501' })
    expect(await draftAsAdmin()).toEqual(before)
    expect(before).toEqual({ name: 'Thermo Probe 300 (draft)', published: false })
  })
})

describe('editor', () => {
  it('sees drafts too', async () => {
    const { rows } = await rawAs('catalogue_editor', 'select * from components where not published')
    expect(rows).toHaveLength(2)
  })
})

describe('pooled connections', () => {
  it('the role ends with the transaction and does not leak to the next user', async () => {
    const during = await rawAs('catalogue_editor', 'select current_user')
    const after = await rawAs(null, 'select current_user') // same connection (max: 1)
    expect(during.rows[0].current_user).toBe('catalogue_editor')
    expect(after.rows[0].current_user).toBe('catalogue_app')
  })

  it('withRole(): the role is gone as soon as its transaction ends', async () => {
    const after = await withRole('editor', async (tx) => {
      await tx.execute(sql`commit`)
      return tx.execute(sql`select current_user`)
    })
    expect(after.rows[0]).toEqual({ current_user: 'catalogue_app' })
  })
})

describe('configuration', () => {
  it('says so when DATABASE_URL is missing', async () => {
    vi.stubEnv('DATABASE_URL', undefined)
    try {
      await expect(withRole('viewer', async () => 'ran')).rejects.toThrow('DATABASE_URL is not set')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
