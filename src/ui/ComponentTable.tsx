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
  const [ticked, setTicked] = useState<number[]>([])
  // Only rows on screen count. Ticks of hidden rows are kept and count again when the row is back.
  const selected = ticked.filter((id) => rows.some((row) => row.id === id))

  function toggle(id: number) {
    setTicked((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))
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
        {/* Always here and not `disabled`: both would take the keyboard focus away after a click. */}
        <button
          type="button"
          onClick={() => setTicked([])}
          aria-disabled={selected.length === 0}
          className="link aria-disabled:opacity-60"
        >
          Clear selection
        </button>
      </div>

      <div className="overflow-x-auto">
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
      </div>
    </>
  )
}
