import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { saveComponentAction } from '@/app/actions'
import { getComponent } from '@/db/queries'
import { getRole } from '@/lib/session'
import { idInput } from '@/lib/validation'
import { ComponentForm } from '@/ui/ComponentForm'
import { EditorsOnly } from '@/ui/EditorsOnly'

export const metadata: Metadata = { title: 'Edit component' }

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const role = await getRole()
  if (role !== 'editor') return <EditorsOnly />

  const id = idInput.safeParse((await params).id)
  const component = id.success ? await getComponent(role, id.data) : undefined
  if (!component) notFound()

  // bind() fixes the first argument (id). It happens here, on the server, so the
  // form also works while the browser has no JavaScript.
  const action = saveComponentAction.bind(null, component.id)

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Edit {component.name}</h1>
      <ComponentForm
        action={action}
        initial={{
          partNumber: component.partNumber,
          name: component.name,
          category: component.category,
          manufacturer: component.manufacturer,
          description: component.description,
          weightG: String(component.weightG),
          maxTempC: String(component.maxTempC),
          published: component.published ? 'on' : '',
          version: String(component.version),
        }}
      />
    </>
  )
}
