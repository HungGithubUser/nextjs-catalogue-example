// Demo "session": the role lives in a signed cookie. There is no login.
// The signature only stops a visitor from editing the cookie by hand.
import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export const ROLES = ['viewer', 'editor'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_COOKIE = 'demo_role'

function sign(role: string): string {
  const secret = process.env.COOKIE_SECRET
  if (!secret) throw new Error('COOKIE_SECRET is not set')
  return createHmac('sha256', secret).update(role).digest('hex')
}

export function encodeRole(role: Role): string {
  return `${role}.${sign(role)}`
}

/** Anything missing, unknown or with a wrong signature is a viewer. */
export function decodeRole(cookieValue: string | undefined): Role {
  const [role, signature] = (cookieValue ?? '').split('.')
  const known = ROLES.find((r) => r === role)
  if (!known || !signature) return 'viewer'
  const expected = Buffer.from(sign(known))
  const given = Buffer.from(signature)
  const valid = given.length === expected.length && timingSafeEqual(given, expected)
  return valid ? known : 'viewer'
}

export async function getRole(): Promise<Role> {
  const cookieStore = await cookies()
  return decodeRole(cookieStore.get(ROLE_COOKIE)?.value)
}
