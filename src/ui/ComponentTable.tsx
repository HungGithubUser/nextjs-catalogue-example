'use client'
// Client Component: it needs state in the browser (which rows are ticked).
// It gets its rows as props from the Server Component and never talks to the database.
import Link from 'next/link'
import { useState } from 'react'

type Row = {
  id: number
  partNumber: string
  name: string
  category: string
  manufacturer: string
  published: boolean
}

export function ComponentTable({ rows }: { rows: Row[] }) {
  const [selected, setSelected] = useState<number[]>([])

  function toggle(id: number) {
    setSelected((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))
  }

  const canCompare = selected.length === 2 || selected.length === 3

  return (
    <>
      <div className="mb-2 flex items-center gap-3 text-sm">
        {canCompare ? (
          <Link href={`/compare?ids=${selected.join(',')}`} className="button">
            Compare {selected.length} components
          </Link>
        ) : (
          <span>Tick 2 or 3 components to compare them ({selected.length} ticked).</span>
        )}
        {selected.length > 0 && (
          <button type="button" onClick={() => setSelected([])} className="link">
            Clear selection
          </button>
        )}
      </div>

      <table className="w-full border-collapse bg-white text-left text-sm">
        <caption className="sr-only">Components</caption>
        <thead>
          <tr className="border-b border-slate-300">
            <th scope="col" className="p-2">
              Compare
            </th>
            <th scope="col" className="p-2">
              Part number
            </th>
            <th scope="col" className="p-2">
              Name
            </th>
            <th scope="col" className="p-2">
              Category
            </th>
            <th scope="col" className="p-2">
              Manufacturer
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-slate-200">
              <td className="p-2">
                <input
                  type="checkbox"
                  aria-label={`Compare ${row.name}`}
                  checked={selected.includes(row.id)}
                  onChange={() => toggle(row.id)}
                />
              </td>
              <td className="p-2 font-mono">{row.partNumber}</td>
              <td className="p-2">
                <Link href={`/components/${row.id}`} className="link">
                  {row.name}
                </Link>{' '}
                {!row.published && <span className="badge">Draft</span>}
              </td>
              <td className="p-2">{row.category}</td>
              <td className="p-2">{row.manufacturer}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
