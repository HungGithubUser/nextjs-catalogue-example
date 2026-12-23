'use client'
// Client Component: React ignores a new defaultValue once the user has typed. So when the
// search in the URL changes (e.g. the back button), an effect puts it into the field. Building the field
// again with a `key` would be shorter, but then it loses the keyboard focus.
import { useEffect, useRef } from 'react'

export function SearchField({ value }: { value: string }) {
  const input = useRef<HTMLInputElement>(null)
  const shown = useRef(value)
  const submitted = useRef<string>(undefined)

  useEffect(() => {
    const form = input.current?.form
    const remember = () => {
      submitted.current = input.current?.value.trim()
    }
    form?.addEventListener('submit', remember)
    return () => form?.removeEventListener('submit', remember)
  }, [])

  useEffect(() => {
    if (shown.current === value) return // first render: keep what is already typed
    shown.current = value
    // Our own search arrived: keep the field, the user may already be typing the next one.
    const own = submitted.current === value
    submitted.current = undefined
    if (!own && input.current) input.current.value = value
  }, [value])

  // The server drops a search of more than 80 characters (src/lib/validation.ts).
  return <input ref={input} type="search" name="q" defaultValue={value} maxLength={80} className="input" />
}
