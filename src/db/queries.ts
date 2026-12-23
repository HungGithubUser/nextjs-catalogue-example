// All SQL of the app. Each function takes the role and runs under it,
// so Row Level Security decides which rows come back.
import 'server-only'
import { and, asc, eq, ilike, inArray, or, type SQL } from 'drizzle-orm'
import type { Role } from '@/lib/session'
import type { ComponentInput, Filters } from '@/lib/validation'
import { withRole } from './client'
import { components, type Component } from './schema'

export function listComponents(role: Role, filters: Filters): Promise<Component[]> {
  const conditions: (SQL | undefined)[] = []
  if (filters.q) {
    const pattern = `%${filters.q.replace(/[\\%_]/g, '\\$&')}%` // % and _ are plain text
    conditions.push(
      or(
        ilike(components.name, pattern),
        ilike(components.partNumber, pattern),
        ilike(components.description, pattern),
      ),
    )
  }
  if (filters.category) conditions.push(eq(components.category, filters.category))
  if (filters.manufacturer) conditions.push(eq(components.manufacturer, filters.manufacturer))

  return withRole(role, (tx) =>
    tx.select().from(components).where(and(...conditions)).orderBy(asc(components.name)),
  )
}

export async function listManufacturers(role: Role): Promise<string[]> {
  const rows = await withRole(role, (tx) =>
    tx
      .selectDistinct({ manufacturer: components.manufacturer })
      .from(components)
      .orderBy(asc(components.manufacturer)),
  )
  return rows.map((row) => row.manufacturer)
}

export async function getComponent(role: Role, id: number): Promise<Component | undefined> {
  const rows = await withRole(role, (tx) =>
    tx.select().from(components).where(eq(components.id, id)),
  )
  return rows[0]
}

export function getComponents(role: Role, ids: number[]): Promise<Component[]> {
  return withRole(role, (tx) =>
    tx.select().from(components).where(inArray(components.id, ids)).orderBy(asc(components.id)),
  )
}

export type SaveResult = { id: number } | 'changed' | 'missing'

/**
 * Inserts when id is null, otherwise updates. The update only matches the version the
 * editor opened, so a save by somebody else in the meantime is not overwritten.
 */
export function saveComponent(
  role: Role,
  id: number | null,
  version: number,
  input: ComponentInput,
): Promise<SaveResult> {
  return withRole(role, async (tx) => {
    const saved =
      id === null
        ? await tx.insert(components).values(input).returning({ id: components.id })
        : await tx
            .update(components)
            .set({ ...input, version: version + 1, updatedAt: new Date() })
            .where(and(eq(components.id, id), eq(components.version, version)))
            .returning({ id: components.id })
    if (saved[0]) return saved[0]

    // Nothing matched: either the version is old, or the component is gone.
    const existing =
      id === null
        ? []
        : await tx.select({ id: components.id }).from(components).where(eq(components.id, id))
    return existing.length > 0 ? 'changed' : 'missing'
  })
}
