'use client' // React needs a Client Component to catch errors.

// Shown when a page fails, for example because the database is down. In production the
// browser gets no details; the server log has them.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold">Something went wrong</h1>
      <p role="alert" className="mb-4">
        The page could not be loaded.
      </p>
      <button type="button" onClick={() => retry()} className="button">
        Try again
      </button>
      {/* A plain link: with <Link> to the same address, Next.js would keep showing the error. */}
      <a href="/" className="link ml-4">
        Open the list
      </a>
    </>
  )
}
