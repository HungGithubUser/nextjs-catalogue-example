'use server'
// Server Actions: the only code that writes. Each exported function here is a
// public HTTP endpoint (POST), so each one checks the role and parses its input.
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { saveComponent, type SaveResult } from '@/db/queries'
import { encodeRole, getRole, ROLE_COOKIE, ROLES } from '@/lib/session'
import { componentInput, savedIdInput, versionInput, type ComponentInput } from '@/lib/validation'

export type FormState = {
  message?: string
  fieldErrors?: Partial<Record<keyof ComponentInput, string[]>>
  values?: Record<string, string> // what the user typed, to refill the form
}

export async function saveComponentAction(
  boundId: number | null, // bound by the page; null means "create"
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  // Every refusal below sends the typed text back. Without it, the form shows the stored data again.
  const text = (name: string) => String(formData.get(name) ?? '')
  const values = {
    partNumber: text('partNumber'),
    name: text('name'),
    category: text('category'),
    manufacturer: text('manufacturer'),
    description: text('description').replaceAll('\r\n', '\n'), // a form sends each line break as \r\n
    weightG: text('weightG'),
    maxTempC: text('maxTempC'),
  }
  const published = formData.get('published') === 'on'
  const version = text('version')
  const refill = { ...values, published: published ? 'on' : '', version }

  // 1. Who is calling? Never trust that the UI hid the form.
  const role = await getRole()
  if (role !== 'editor') {
    return { message: 'Only editors can save components.', values: refill }
  }

  // 2. Is the input valid? The bound id also travels through the browser.
  const id = savedIdInput.safeParse(boundId)
  if (!id.success) return { message: 'This component no longer exists.', values: refill }
  const parsed = componentInput.safeParse({ ...values, published })
  if (!parsed.success) {
    return {
      message: 'Please correct the marked fields.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: refill,
    }
  }

  // 3. Write. The database checks the role again (grants + RLS).
  let result: SaveResult
  try {
    result = await saveComponent(role, id.data, versionInput.parse(version), parsed.data)
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        message: 'Please correct the marked fields.',
        fieldErrors: { partNumber: ['This part number already exists'] },
        values: refill,
      }
    }
    // For example no connection. The details belong in the server log, not in the browser.
    console.error('Saving a component failed:', error)
    return { message: 'The component could not be saved. Please try again.', values: refill }
  }
  if (result === 'missing') return { message: 'This component no longer exists.', values: refill }
  if (result === 'changed') {
    // The form keeps its old version number, so saving again is refused too.
    return {
      message:
        'Someone else changed this component after you opened it, so nothing was saved. ' +
        'Copy the text you want to keep, then open the edit page again.',
      values: refill,
    }
  }

  // 4. Show the result. redirect() works by throwing, so it stays outside try/catch.
  revalidatePath('/', 'layout')
  redirect(`/components/${result.id}`)
}

export async function switchRoleAction(formData: FormData): Promise<void> {
  const role = z.enum(ROLES).parse(formData.get('role'))
  const cookieStore = await cookies()
  cookieStore.set(ROLE_COOKIE, encodeRole(role), { httpOnly: true, sameSite: 'lax', path: '/' })
  revalidatePath('/', 'layout')
}

/** Postgres error 23505 = unique_violation. Drizzle wraps the driver error in `cause`. */
function isUniqueViolation(error: unknown): boolean {
  const cause = (error as { cause?: { code?: string } }).cause
  return cause?.code === '23505'
}
