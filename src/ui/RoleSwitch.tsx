import { switchRoleAction } from '@/app/actions'
import { ROLES, type Role } from '@/lib/session'

// Server Component with a form: works without any JavaScript in the browser.
export function RoleSwitch({ role }: { role: Role }) {
  return (
    <form action={switchRoleAction} className="flex items-center gap-2 text-sm">
      <span>
        Demo role (no real login): <strong>{role}</strong>
      </span>
      {ROLES.filter((other) => other !== role).map((other) => (
        <button key={other} name="role" value={other} className="link">
          Switch to {other}
        </button>
      ))}
    </form>
  )
}
