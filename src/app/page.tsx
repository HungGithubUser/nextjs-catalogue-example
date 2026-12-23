import Form from 'next/form'
import Link from 'next/link'
import { listComponents, listManufacturers } from '@/db/queries'
import { getRole } from '@/lib/session'
import { CATEGORIES, filterInput } from '@/lib/validation'
import { ComponentTable } from '@/ui/ComponentTable'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

// The list. Search and filters live in the URL (?q=...&category=...), so a
// link to a filtered list can be shared and the back button works.
export default async function CataloguePage({ searchParams }: Props) {
  const filters = filterInput.parse(await searchParams)
  const role = await getRole()
  const [rows, manufacturers] = await Promise.all([
    listComponents(role, filters),
    listManufacturers(role),
  ])

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Components</h1>

      {/* A GET form: submitting it navigates to /?q=...  No state, no handler.
          key: when the filters in the URL change (e.g. Reset), React builds the
          form again, so the fields show the new defaultValue. */}
      <Form action="/" key={JSON.stringify(filters)} className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-sm">
          Search
          <input type="search" name="q" defaultValue={filters.q} className="input" />
        </label>
        <label className="flex flex-col text-sm">
          Category
          <select name="category" defaultValue={filters.category ?? ''} className="input">
            <option value="">All</option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          Manufacturer
          <select name="manufacturer" defaultValue={filters.manufacturer ?? ''} className="input">
            <option value="">All</option>
            {manufacturers.map((manufacturer) => (
              <option key={manufacturer}>{manufacturer}</option>
            ))}
          </select>
        </label>
        <button className="button">Apply</button>
        <Link href="/" className="link py-1.5">
          Reset
        </Link>
      </Form>

      <p className="mb-2 text-sm" role="status">
        {rows.length} {rows.length === 1 ? 'component' : 'components'} found
      </p>

      <ComponentTable
        rows={rows.map(({ id, partNumber, name, category, manufacturer, published }) => ({
          id,
          partNumber,
          name,
          category,
          manufacturer,
          published,
        }))}
      />
    </>
  )
}
