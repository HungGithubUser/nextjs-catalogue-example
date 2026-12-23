import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getComponent } from '@/db/queries'
import { getRole } from '@/lib/session'
import { idInput } from '@/lib/validation'

type Props = { params: Promise<{ id: string }> }

// generateMetadata and the page both need the row; cache() makes it one query per request.
const load = cache(async (rawId: string) => {
  const id = idInput.safeParse(rawId)
  if (!id.success) notFound()
  const role = await getRole()
  // For a viewer, RLS hides drafts: the query finds no row, so the page is a 404.
  const component = await getComponent(role, id.data)
  if (!component) notFound()
  return { component, role }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { component } = await load((await params).id)
  return { title: component.name }
}

export default async function ComponentPage({ params }: Props) {
  const { component, role } = await load((await params).id)
  const facts: [string, string][] = [
    ['Part number', component.partNumber],
    ['Category', component.category],
    ['Manufacturer', component.manufacturer],
    ['Weight', `${component.weightG} g`],
    ['Max. temperature', `${component.maxTempC} °C`],
    ['Last change', component.updatedAt.toISOString().slice(0, 10)],
  ]

  return (
    <article>
      <h1 className="mb-1 text-2xl font-semibold">
        {component.name} {!component.published && <span className="badge">Draft</span>}
      </h1>
      <p className="mb-4">{component.description}</p>
      <dl className="mb-4 grid max-w-md grid-cols-2 gap-y-1 bg-white p-3 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="flex gap-4">
        <Link href="/" className="link">
          Back to the list
        </Link>
        {role === 'editor' && (
          <Link href={`/components/${component.id}/edit`} className="link">
            Edit
          </Link>
        )}
      </p>
    </article>
  )
}
