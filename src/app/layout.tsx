import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { getRole } from '@/lib/session'
import { RoleSwitch } from '@/ui/RoleSwitch'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Component catalogue (learning project)', template: '%s | Component catalogue' },
  description: 'A small Next.js learning project with invented data.',
}

// Server Component. Runs on a full page load; when the user follows a link, only the
// page renders again. That is why the actions call revalidatePath('/', 'layout').
export default async function RootLayout({ children }: { children: ReactNode }) {
  const role = await getRole()
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900">
        <header className="border-b border-slate-300 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
            <Link href="/" className="text-lg font-semibold">
              Component catalogue
            </Link>
            {role === 'editor' && (
              <Link href="/components/new" className="link">
                New component
              </Link>
            )}
            <div className="ml-auto">
              <RoleSwitch role={role} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 py-6 text-sm text-slate-700">
          Learning project, December 2026. Invented data, no real login.
        </footer>
      </body>
    </html>
  )
}
