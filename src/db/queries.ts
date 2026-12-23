// All SQL of the app. Each function takes the role and runs under it,
// so Row Level Security decides which rows come back.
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

/** Inserts when id is null, otherwise updates. Returns the id, or undefined if no row matched. */
export async function saveComponent(
  role: Role,
  id: number | null,
  input: ComponentInput,
): Promise<number | undefined> {
  const rows = await withRole(role, (tx) =>
    id === null
      ? tx.insert(components).values(input).returning({ id: components.id })
      : tx
          .update(components)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(components.id, id))
          .returning({ id: components.id }),
  )
  return rows[0]?.id
}
