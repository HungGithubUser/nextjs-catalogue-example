import Form from 'next/form'
import { listComponents, listManufacturers } from '@/db/queries'
import { CATEGORIES } from '@/lib/categories'
import { getRole } from '@/lib/session'
import { filterInput } from '@/lib/validation'
import { ComponentTable } from '@/ui/ComponentTable'
import { SearchField } from '@/ui/SearchField'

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
  // The manufacturer comes from the URL. If no component has it, the form must still show it.
  if (filters.manufacturer && !manufacturers.includes(filters.manufacturer)) {
    manufacturers.push(filters.manufacturer)
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Components</h1>

      {/* A GET form: submitting it navigates to /?q=...  No handler.
          key on a select: when its filter in the URL changes (e.g. the back button), React builds
          the select again, so it shows the new defaultValue. */}
      <Form action="/" className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex max-w-full flex-col text-sm">
          Search
          <SearchField value={filters.q ?? ''} />
        </label>
        <label className="flex max-w-full flex-col text-sm">
          Category
          <select
            key={filters.category}
            name="category"
            defaultValue={filters.category ?? ''}
            className="input"
          >
            <option value="">All</option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="flex max-w-full flex-col text-sm">
          Manufacturer
          <select
            key={filters.manufacturer}
            name="manufacturer"
            defaultValue={filters.manufacturer ?? ''}
            className="input"
          >
            <option value="">All</option>
            {manufacturers.map((manufacturer) => (
              <option key={manufacturer}>{manufacturer}</option>
            ))}
          </select>
        </label>
        <button className="button">Apply</button>
        {/* A plain link loads the page again. That also clears choices that were not applied yet. */}
        <a href="/" className="link py-1.5">
          Reset
        </a>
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
