import { switchRoleAction } from '@/app/actions'
import type { Role } from '@/lib/session'

// Server Component with a form: works without any JavaScript in the browser.
export function RoleSwitch({ role }: { role: Role }) {
  const other: Role = role === 'editor' ? 'viewer' : 'editor'
  return (
    <form action={switchRoleAction} className="flex items-center gap-2 text-sm">
      <span>
        Demo role (no real login): <strong>{role}</strong>
      </span>
      {/* One button that changes its text, so it keeps the keyboard focus. */}
      <button name="role" value={other} className="link">
        Switch to {other}
      </button>
    </form>
  )
}
