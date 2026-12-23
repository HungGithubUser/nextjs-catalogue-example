import type { Metadata } from 'next'
import Link from 'next/link'
import { getComponents } from '@/db/queries'
import type { Component } from '@/db/schema'
import { getRole } from '@/lib/session'
import { compareIdsInput } from '@/lib/validation'

export const metadata: Metadata = { title: 'Compare' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const ROWS: [string, (component: Component) => string][] = [
  ['Part number', (c) => c.partNumber],
  ['Category', (c) => c.category],
  ['Manufacturer', (c) => c.manufacturer],
  ['Weight', (c) => `${c.weightG} g`],
  ['Max. temperature', (c) => `${c.maxTempC} °C`],
  ['Description', (c) => c.description],
]

// /compare?ids=1,2,3  The ids are in the URL, so a comparison can be shared as a link.
export default async function ComparePage({ searchParams }: Props) {
  const ids = compareIdsInput.safeParse((await searchParams).ids)
  const found = ids.success ? await getComponents(await getRole(), ids.data) : []

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Compare components</h1>
      {ids.success && found.length < ids.data.length && (
        <p role="status" className="mb-4">
          Some of the chosen components are not available.
        </p>
      )}
      {found.length < 2 ? (
        <p>Choose 2 or 3 components in the list to compare them.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse bg-white text-left text-sm">
            <caption className="sr-only">Comparison of {found.length} components</caption>
            <thead>
              <tr className="border-b border-slate-300">
                <td className="p-2" />
                {found.map((component) => (
                  <th key={component.id} scope="col" className="p-2">
                    <Link href={`/components/${component.id}`} className="link">
                      {component.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, value]) => (
                <tr key={label} className="border-b border-slate-200 align-top">
                  <th scope="row" className="p-2">
                    {label}
                  </th>
                  {found.map((component) => (
                    <td key={component.id} className="p-2">
                      {value(component)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4">
        <Link href="/" className="link">
          Back to the list
        </Link>
      </p>
    </>
  )
}
