'use client'
// Client Component, because useActionState is a hook: it holds the answer of
// the Server Action (errors, typed values) and tells us while it is pending.
import { useActionState, useEffect, useRef, type ReactNode } from 'react'
import type { FormState } from '@/app/actions'
import { CATEGORIES } from '@/lib/categories'

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>
  initial: Record<string, string>
}

type FieldName = keyof NonNullable<FormState['fieldErrors']>

const HINTS: Partial<Record<FieldName, string>> = {
  partNumber: 'Capital letters, digits and dashes',
}

export function ComponentForm({ action, initial }: Props) {
  // The browser never gets the action's code, only a reference; calling it
  // sends a POST request to the server.
  const [state, formAction, pending] = useActionState(action, {})
  const values = state.values ?? initial
  const errors = state.fieldErrors ?? {}

  // After a failed save, move the focus to the message, so a screen reader reads it.
  const alert = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (state.message) alert.current?.focus()
  }, [state])

  /** The attributes that every input, select and textarea needs. */
  function attributes(name: FieldName) {
    const describedBy = [HINTS[name] && `${name}-hint`, errors[name] && `${name}-error`]
    return {
      id: name,
      name,
      defaultValue: values[name],
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': describedBy.filter(Boolean).join(' ') || undefined,
      className: 'input',
    }
  }

  /** Label, hint, control and error. The error is outside the label, or it would become part of the name. */
  function field(name: FieldName, label: string, control: ReactNode) {
    return (
      <div className="flex flex-col text-sm">
        <label htmlFor={name}>{label}</label>
        {HINTS[name] && (
          <span id={`${name}-hint`} className="text-slate-700">
            {HINTS[name]}
          </span>
        )}
        {control}
        {errors[name] && (
          <span id={`${name}-error`} className="text-red-800">
            {errors[name].join('. ')}
          </span>
        )}
      </div>
    )
  }

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-3">
      {state.message && (
        <p
          ref={alert}
          role="alert"
          tabIndex={-1}
          className="rounded border border-red-800 bg-red-50 p-2 text-red-900"
        >
          {state.message}
        </p>
      )}
      {/* The version that was opened. The save is refused if it is no longer the current one. */}
      <input type="hidden" name="version" value={values.version ?? ''} />
      {field('partNumber', 'Part number', <input {...attributes('partNumber')} required />)}
      {field('name', 'Name', <input {...attributes('name')} required />)}
      {field(
        'category',
        'Category',
        // key: after an action React resets the form, and a select goes back to its first
        // defaultValue. A new key builds it again with the category the user chose.
        <select key={values.category} {...attributes('category')} required>
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>,
      )}
      {field('manufacturer', 'Manufacturer', <input {...attributes('manufacturer')} required />)}
      {field(
        'description',
        'Description',
        <textarea {...attributes('description')} rows={3} maxLength={500} />,
      )}
      {field('weightG', 'Weight in g', <input {...attributes('weightG')} type="number" required />)}
      {field(
        'maxTempC',
        'Max. temperature in °C',
        <input {...attributes('maxTempC')} type="number" required />,
      )}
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
