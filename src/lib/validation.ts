// All input from outside (forms, URL) is parsed here with Zod.
import { z } from 'zod'
import { CATEGORIES } from './categories'

/** Form fields arrive as strings. "12" becomes 12; "", "1.5" and "abc" are errors. */
function wholeNumber(min: number, max: number) {
  return z
    .string()
    .trim()
    .regex(/^-?\d+$/, 'Enter a whole number')
    .transform(Number)
    .pipe(z.number().min(min, `Must be at least ${min}`).max(max, `Must be at most ${max}`))
}

/** PostgreSQL text cannot hold a null byte. */
const NO_NULL_BYTE = /^[^\0]*$/

export const componentInput = z.object({
  partNumber: z
    .string()
    .trim()
    .min(2, 'At least 2 characters')
    .max(30, 'At most 30 characters')
    .regex(/^[A-Z0-9-]+$/, 'Capital letters, digits and dashes only'),
  name: z
    .string()
    .trim()
    .min(3, 'At least 3 characters')
    .max(80, 'At most 80 characters')
    .regex(NO_NULL_BYTE),
  category: z.enum(CATEGORIES, 'Choose a category'),
  manufacturer: z
    .string()
    .trim()
    .min(2, 'At least 2 characters')
    .max(60, 'At most 60 characters')
    .regex(NO_NULL_BYTE),
  description: z.string().trim().max(500, 'At most 500 characters').regex(NO_NULL_BYTE),
  weightG: wholeNumber(1, 100_000),
  maxTempC: wholeNumber(-100, 2_000),
  published: z.boolean(),
})
export type ComponentInput = z.infer<typeof componentInput>

/** A wrong or empty value in the URL is ignored, not an error page. */
const optionalText = z.string().trim().min(1).max(80).regex(NO_NULL_BYTE).optional().catch(undefined)

export const filterInput = z.object({
  q: optionalText,
  category: z.enum(CATEGORIES).optional().catch(undefined),
  manufacturer: optionalText,
})
export type Filters = z.infer<typeof filterInput>

/** The id bound to the save action. It comes back from the browser, so it can be tampered with. */
export const savedIdInput = z.int().positive().max(2_147_483_647).nullable()

export const idInput = z.string().regex(/^\d{1,9}$/).transform(Number)

/** The version sent with the form. Versions start at 1, so a missing or wrong one (0) never matches. */
export const versionInput = z.string().regex(/^\d{1,9}$/).transform(Number).catch(0)

/** "3,7,12" becomes [3, 7, 12]. Exactly 2 or 3 different ids are allowed. */
export const compareIdsInput = z
  .string()
  .transform((value) => value.split(','))
  .pipe(z.array(idInput))
  .transform((ids) => [...new Set(ids)])
  .pipe(z.array(z.number()).min(2).max(3))
