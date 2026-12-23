'use client'
// Client Component, because useActionState is a hook: it holds the answer of
// the Server Action (errors, typed values) and tells us while it is pending.
import { useActionState } from 'react'
import type { FormState } from '@/app/actions'
import { CATEGORIES } from '@/lib/validation'

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>
  initial: Record<string, string>
}

export function ComponentForm({ action, initial }: Props) {
  // The browser never gets the action's code, only a reference; calling it
  // sends a POST request to the server.
  const [state, formAction, pending] = useActionState(action, {})
  const values = state.values ?? initial
  const errors = state.fieldErrors ?? {}

  function field(name: keyof typeof errors, label: string, type = 'text') {
    const error = errors[name]?.join('. ')
    return (
      <label className="flex flex-col text-sm">
        {label}
        <input
          type={type}
          name={name}
          defaultValue={values[name]}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
          className="input"
        />
        {error && (
          <span id={`${name}-error`} className="text-red-800">
            {error}
          </span>
        )}
      </label>
    )
  }

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-3">
      {state.message && (
        <p role="alert" className="rounded border border-red-800 bg-red-50 p-2 text-red-900">
          {state.message}
        </p>
      )}
      {field('partNumber', 'Part number')}
      {field('name', 'Name')}
      <label className="flex flex-col text-sm">
        Category
        <select name="category" defaultValue={values.category} required className="input">
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </label>
      {field('manufacturer', 'Manufacturer')}
      <label className="flex flex-col text-sm">
        Description
        <textarea name="description" defaultValue={values.description} rows={3} className="input" />
      </label>
      {field('weightG', 'Weight in g', 'number')}
      {field('maxTempC', 'Max. temperature in °C', 'number')}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={values.published === 'on'} />
        Published (visible to viewers)
      </label>
      <button disabled={pending} className="button self-start disabled:opacity-60">
        {pending ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}
