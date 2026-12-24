# How it works

Notes for reading the code. Start with `src/app/page.tsx`.

## How a request flows

`GET /?q=probe&category=sensor`

1. Next.js maps the URL to `src/app/page.tsx`, wrapped by `src/app/layout.tsx`. The folder structure is the router.
2. Both are Server Components. The page runs on every request. The layout runs on a full page load; when the user follows a link, only the page renders again.
3. `getRole()` (`src/lib/session.ts`) reads the cookie and checks its signature. Anything invalid counts as viewer.
4. `filterInput.parse()` (`src/lib/validation.ts`) turns the query string into typed filters. Wrong values are dropped.
5. `listComponents(role, filters)` (`src/db/queries.ts`) builds the SQL. `withRole()` (`src/db/client.ts`) runs it in a transaction after `SET LOCAL ROLE`.
6. PostgreSQL applies the policy from `db/schema.sql`. A viewer gets published rows only.
7. The server sends HTML. The browser then loads the React and Next.js runtime and the code of the Client Components, not the code of the Server Components.

In Next.js 16, `searchParams`, `params` and `cookies()` are promises, so they are awaited.

## Server Component or Client Component

A Server Component is the default. It can be `async`, can query the database, and sends no JavaScript of its own to the browser. It cannot use `useState` or event handlers.

A Client Component starts with `'use client'`. It is rendered on the server once (HTML) and then again in the browser (hydration), where it can hold state.

This app has four:

- `src/ui/ComponentTable.tsx` remembers which rows are ticked for comparing.
- `src/ui/ComponentForm.tsx` uses `useActionState` to show errors.
- `src/ui/SearchField.tsx` puts the search from the URL into the field when it changes, without losing the keyboard focus or text that is being typed.
- `src/app/error.tsx` is shown when a page fails. React can only catch errors in a Client Component.

What a Client Component imports is sent to the browser too. That is why the four categories have their own file, `src/lib/categories.ts`: the form needs them, but not Zod.

The other way round, `import 'server-only'` in `src/db/client.ts`, `src/db/queries.ts` and `src/lib/session.ts` makes the build fail if a Client Component imports one of them.

Data goes one way: the server page passes plain props to the Client Component. Search and filter are a GET form (`next/form`), and the state is the URL.

## Server Action

`saveComponentAction` in `src/app/actions.ts`. The file starts with `'use server'`, so each exported function becomes an HTTP POST endpoint. The form gets a reference, not the code.

The steps: check the role, validate with Zod, write, then `revalidatePath` and `redirect`.

The role check is inside the action because anyone can send that POST by hand. Hiding the form protects nothing. If the check is forgotten, the database still refuses, because the viewer role has no write rights.

On an error the action returns `{ message, fieldErrors, values }`. `useActionState` hands that to the form, which shows the errors and refills the fields. Every refusal sends `values` back, also when the role is gone or the database fails. Without them React resets the form to the stored data and the typed text is lost.

If the server cannot be reached at all, there is no answer to refill from: `src/app/error.tsx` replaces the form and the typed text is lost.

### Two editors at the same time

Each row has a `version`, a number that goes up by 1 with every save. The form sends the version it was opened with, and the update asks for it:

```sql
UPDATE components SET ..., version = 4 WHERE id = 6 AND version = 3;
```

If somebody else saved first, no row matches and nothing is overwritten. The action then checks whether the component still exists, to give the right message. The form keeps its old version, so pressing Save again is refused too.

A number is safer here than `updated_at`: JavaScript dates have milliseconds, PostgreSQL has microseconds, so the two would often not be equal.

## Caching choice

Nothing is cached, on purpose.

- Every page reads the role cookie, so Next.js renders it per request. The build output marks all routes `ƒ (Dynamic)`.
- The rows depend on the role. A shared cache could show an editor's drafts to a viewer.
- Cache Components (`'use cache'`) stay off in `next.config.ts`.
- After a write, `revalidatePath('/', 'layout')` empties the browser's router cache, so no old list is shown.

Cost: one or two short transactions per page view. A next step would be to cache the published list for viewers only and invalidate it with a tag after a save.

## RLS with pooled connections

The problem: connections are shared between requests. A plain `SET ROLE` would stay on the connection and leak to the next request.

The solution in `withRole()`:

```sql
BEGIN;
SET LOCAL ROLE catalogue_viewer;  -- ends at COMMIT or ROLLBACK
SELECT ...;
COMMIT;
```

- The app logs in as `catalogue_app`: no superuser, no `BYPASSRLS`, not the table owner, `NOINHERIT`. It has no rights on the table itself, so a query that forgets `withRole()` fails instead of leaking.
- `src/db/client.ts` exports neither the pool nor `db`; app code can only query through `withRole()`.
- Because all of it happens in one transaction, it also works behind PgBouncer in transaction mode.

Limit: `catalogue_app` may switch to the editor role. RLS guards against mistakes in queries, not against someone who can run any SQL as the app.

## Nine questions about the design

1. **Why are drafts safe if a developer forgets `WHERE published`?**
   The policy `viewer_reads_published` filters in the database. → `db/schema.sql`, proof in `tests/rls.test.ts`

2. **How do you stop the role leaking between pooled connections?**
   `SET LOCAL` inside a transaction; one test shows it with raw SQL on one connection, one with `withRole()` itself. → `src/db/client.ts`, `tests/rls.test.ts`

3. **Can a viewer call the Server Action directly?**
   Yes, it is a public POST endpoint. So it checks the role itself. → `src/app/actions.ts`, `tests/action.test.ts`

4. **Why is the list not a Client Component with `useEffect` and fetch?**
   The server already has the data. No API route, no loading state, less JavaScript. → `src/app/page.tsx`

5. **Why keep filters in the URL?**
   Links can be shared, back and reload work, and the server can render the result. → `src/app/page.tsx`, `src/lib/validation.ts`

6. **Where is validation, and why on the server?**
   A Zod schema (`componentInput`), run in the action. The id is checked too, because it also comes back from the browser. Browser checks (`required`, `maxLength`) are only comfort. A form sends each line break as two characters (`\r\n`), so the action turns it back into one before Zod counts. → `src/lib/validation.ts`

7. **Why does a draft URL give a viewer 404 and not 403?**
   For the viewer role the row does not exist, so the page cannot tell "hidden" from "missing". The page itself says nothing about a draft, but ids count up, so a gap between public ids is a hint. → `src/app/components/[id]/page.tsx`

8. **What happens when two editors change the same component?**
   The second save finds no row with its old version and is refused; the typed text stays. → `src/db/queries.ts`, `tests/action.test.ts`

9. **What would you change for production?**
   Real login with sessions, migrations, pagination, and a manual accessibility test. → `README.md`, "What is left out"
