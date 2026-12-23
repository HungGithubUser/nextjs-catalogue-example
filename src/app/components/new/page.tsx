import type { Metadata } from 'next'
import { saveComponentAction } from '@/app/actions'
import { getRole } from '@/lib/session'
import { ComponentForm } from '@/ui/ComponentForm'
import { EditorsOnly } from '@/ui/EditorsOnly'

export const metadata: Metadata = { title: 'New component' }

export default async function NewPage() {
  if ((await getRole()) !== 'editor') return <EditorsOnly />
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">New component</h1>
      <ComponentForm action={saveComponentAction.bind(null, null)} initial={{}} />
    </>
  )
}
