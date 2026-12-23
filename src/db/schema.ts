// Drizzle's description of the table, for typed queries.
// The table itself, the roles and the RLS policies are created by db/schema.sql.
import { boolean, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import type { Category } from '@/lib/categories'

export const components = pgTable('components', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  partNumber: text('part_number').notNull().unique(),
  name: text().notNull(),
  category: text().$type<Category>().notNull(),
  manufacturer: text().notNull(),
  description: text().notNull().default(''),
  weightG: integer('weight_g').notNull(),
  maxTempC: integer('max_temp_c').notNull(),
  published: boolean().notNull().default(false),
  version: integer().notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export type Component = typeof components.$inferSelect
