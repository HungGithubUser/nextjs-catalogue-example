// Calls the Server Action directly, like an attacker who skips the UI and
// sends the POST request by hand. Real database; only Next.js request
// functions (cookies, redirect, revalidatePath) are replaced.
import pg from 'pg'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveComponentAction } from '@/app/actions'
import { closePool } from '@/db/client'
import { encodeRole, ROLE_COOKIE } from '@/lib/session'
import { resetData, runAsAdmin } from './reset-data'

let cookieValue: string | undefined

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === ROLE_COOKIE && cookieValue ? { value: cookieValue } : undefined),
  }),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  // The real redirect() also works by throwing.
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`)
  },
}))

const admin = new pg.Pool({ connectionString: process.env.ADMIN_DATABASE_URL })
afterAll(() => Promise.all([admin.end(), closePool()]))
beforeEach(async () => {
  cookieValue = undefined
  await resetData()
})

const PART = 'HS-3'
const row = async () =>
  (await admin.query('select id, name, weight_g from components where part_number = $1', [PART]))
    .rows[0]
const count = async () => (await admin.query('select count(*)::int as n from components')).rows[0].n

function form(overrides: Record<string, string> = {}) {
  const data = new FormData()
  const fields = {
    partNumber: PART,
    name: 'Changed by test',
    category: 'sensor',
    manufacturer: 'Feldtech',
    description: 'Changed.',
    weightG: '31',
    maxTempC: '85',
    published: 'on',
    version: '1', // every seed row starts at version 1
    ...overrides,
  }
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

describe('saveComponentAction called directly', () => {
  it('refuses a viewer and changes nothing', async () => {
    cookieValue = encodeRole('viewer')
    const before = await row()

    const result = await saveComponentAction(before.id, {}, form())

    expect(result).toMatchObject({
      message: 'Only editors can save components.',
      values: { name: 'Changed by test' }, // the typed text comes back
    })
    expect(await row()).toEqual(before)
  })

  it('refuses a caller without a cookie who tries to create', async () => {
    const before = await count()

    const result = await saveComponentAction(null, {}, form({ partNumber: 'NEW-1' }))

    expect(result).toMatchObject({
      message: 'Only editors can save components.',
      values: { name: 'Changed by test' }, // the typed text comes back
    })
    expect(await count()).toBe(before)
  })

  it('refuses a cookie that says "editor" with a forged signature', async () => {
    cookieValue = `editor.${'0'.repeat(64)}`
    const before = await row()

    const result = await saveComponentAction(before.id, {}, form())

    expect(result).toMatchObject({
      message: 'Only editors can save components.',
      values: { name: 'Changed by test' }, // the typed text comes back
    })
    expect(await row()).toEqual(before)
  })

  it('rejects invalid input from an editor (Zod) and changes nothing', async () => {
    cookieValue = encodeRole('editor')
    const before = await row()

    const result = await saveComponentAction(before.id, {}, form({ weightG: '0', name: 'x' }))

    expect(result.fieldErrors).toEqual({
      weightG: ['Must be at least 1'],
      name: ['At least 3 characters'],
    })
    expect(await row()).toEqual(before)
  })

  it.each(['abc', 5.5, 0, true, [5, 6], { a: 1 }, 99_999_999_999])(
    'rejects a tampered id: %j',
    async (id) => {
      cookieValue = encodeRole('editor')
      const before = await count()

      const result = await saveComponentAction(id as number, {}, form())

      expect(result).toMatchObject({
        message: 'This component no longer exists.',
        values: { name: 'Changed by test' },
      })
      expect(await count()).toBe(before)
    },
  )

  it('rejects a null byte in a text field', async () => {
    cookieValue = encodeRole('editor')
    const result = await saveComponentAction((await row()).id, {}, form({ description: 'a\0b' }))
    expect(result.fieldErrors).toHaveProperty('description')
  })

  it('rejects a part number that another component already has', async () => {
    cookieValue = encodeRole('editor')
    const before = await row()

    const result = await saveComponentAction(before.id, {}, form({ partNumber: 'TS-100' }))

    expect(result.fieldErrors).toEqual({ partNumber: ['This part number already exists'] })
  })

  it('saves valid input from an editor and redirects to the detail page', async () => {
    cookieValue = encodeRole('editor')
    const before = await row()

    await expect(saveComponentAction(before.id, {}, form())).rejects.toThrow(
      `REDIRECT /components/${before.id}`,
    )
    expect(await row()).toEqual({ id: before.id, name: 'Changed by test', weight_g: 31 })
  })

  it('keeps the typed text when the component is gone', async () => {
    cookieValue = encodeRole('editor')

    const result = await saveComponentAction(999, {}, form())

    expect(result).toMatchObject({
      message: 'This component no longer exists.',
      values: { name: 'Changed by test' },
    })
  })

  it('explains a text that is too long in plain words', async () => {
    cookieValue = encodeRole('editor')
    const tooLong = { partNumber: 'A'.repeat(31), name: 'a'.repeat(81), manufacturer: 'a'.repeat(61) }

    const result = await saveComponentAction((await row()).id, {}, form(tooLong))

    expect(result.fieldErrors).toEqual({
      partNumber: ['At most 30 characters'],
      name: ['At most 80 characters'],
      manufacturer: ['At most 60 characters'],
    })
  })

  it('counts a line break as one character, like the browser does', async () => {
    cookieValue = encodeRole('editor')
    const { id } = await row()
    const typed = 'x' + '\n'.repeat(20) + 'x'.repeat(479) // 500 characters

    const sent = form({ description: typed.replaceAll('\n', '\r\n') }) // what a browser sends
    await expect(saveComponentAction(id, {}, sent)).rejects.toThrow('REDIRECT')

    const { rows } = await admin.query('select description from components where id = $1', [id])
    expect(rows[0].description).toBe(typed)
  })

  it('of two saves from the same version, only one is stored', async () => {
    cookieValue = encodeRole('editor')
    const { id } = await row()

    const results = await Promise.allSettled([
      saveComponentAction(id, {}, form({ name: 'First editor' })),
      saveComponentAction(id, {}, form({ name: 'Second editor' })),
    ])

    // The stored save ends in a redirect (a throw), so only the refused one has an answer.
    const answers = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
    expect(answers).toEqual([
      expect.objectContaining({
        message: expect.stringContaining('Someone else changed this component'),
      }),
    ])
    expect((await row()).name).not.toBe(answers[0]?.values?.name)
  })

  it.each(['', 'abc', '0', '2'])('refuses a version that is not the current one: %j', async (version) => {
    cookieValue = encodeRole('editor')
    const before = await row()

    const result = await saveComponentAction(before.id, {}, form({ version }))

    expect(result).toMatchObject({
      message: expect.stringContaining('Someone else changed this component'),
      values: { name: 'Changed by test', version },
    })
    expect(await row()).toEqual(before)
  })

  it('keeps the typed text when the database fails', async () => {
    cookieValue = encodeRole('editor')
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await runAsAdmin('revoke update on components from catalogue_editor')
    try {
      const result = await saveComponentAction((await row()).id, {}, form())

      expect(result).toMatchObject({
        message: 'The component could not be saved. Please try again.',
        values: { name: 'Changed by test' },
      })
      expect(log).toHaveBeenCalledOnce() // the cause is in the server log, not in the browser
    } finally {
      await runAsAdmin('grant update on components to catalogue_editor')
      log.mockRestore()
    }
  })
})
