# Component catalogue: a Next.js learning project

A small web catalogue of technical components: search, filter, compare, and an
editor role that can create and change entries. Drafts are hidden from viewers
by PostgreSQL Row Level Security, not only by the user interface.

**What this is.** A learning project from December 2026. Most of the
code was written with AI tools; I use it to learn the Next.js App Router on top
of existing React, TypeScript and PostgreSQL knowledge. It is not a product and
was never in production. All components and manufacturers are invented.

**There is no real login.** A button in the header switches between "viewer" and
"editor". The role is stored in a signed cookie. Anyone can become editor; the
switch only exists to show the two roles.

## Stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4,
PostgreSQL 17 with Row Level Security, Drizzle ORM, Zod, Vitest, Playwright, axe.

## Run it

Needs Node 24 and Docker.

```sh
cp .env.example .env          # demo values, no secrets
docker compose up -d --wait   # PostgreSQL on 127.0.0.1:54330
npm install
npm run db:setup              # roles, table, RLS policies, 14 demo rows
npm run dev                   # http://localhost:3000
```

`npm run db:setup` resets the data each time.

## Tests

```sh
npx playwright install chromium   # once
npm run typecheck
npm test                          # 34 integration tests against the real database
npm run test:e2e                  # production build + 33 browser tests (6 of them axe)
npm run test:all                  # all of the above; GitHub Actions runs it on every push to main
```

The tests use the demo database and put the seed data back before each test, so
they can run in any order and more than once. Your own changes in it are lost.

| File | What it proves |
| --- | --- |
| `tests/rls.test.ts` | With hand-written SQL through the app's own database login, a viewer cannot read or update drafts, and the role does not stay on the connection. |
| `tests/action.test.ts` | The Server Action refuses a viewer, a missing cookie and a forged cookie when called directly, and of two saves from the same version only one is stored. |
| `e2e/catalogue.spec.ts` | Search and filter, compare, edit and create in a real browser; the edit form also without JavaScript; the error page. |
| `e2e/form.spec.ts` | A refused save keeps what was typed and marks the wrong field; a line break counts as one character towards the limit of 500; a second editor cannot overwrite the first. |
| `e2e/keyboard.spec.ts` | The keyboard focus stays where it was after a search, a role switch and "Clear selection". |
| `e2e/a11y.spec.ts` | axe finds no violations on list, detail, compare and form; at 320 px wide the page does not scroll sideways. |

Both security tests were seen failing once: with RLS switched off, three tests
in `rls.test.ts` fail; with the role check deleted from the action, three tests
in `action.test.ts` fail.

## Architecture in 5 lines

1. `src/app/**/page.tsx` are Server Components: they read the role cookie, call a query and return HTML.
2. `src/db/queries.ts` holds all SQL (Drizzle); every query runs through `withRole()` in `src/db/client.ts`.
3. `withRole()` opens a transaction and runs `SET LOCAL ROLE catalogue_viewer|catalogue_editor`; `db/schema.sql` defines what each role may see.
4. Writes go through one Server Action in `src/app/actions.ts`: check role, validate with Zod, save if nobody else saved first, redirect.
5. Three small Client Components in `src/ui` (`ComponentTable.tsx`, `ComponentForm.tsx`, `SearchField.tsx`) and the error page `src/app/error.tsx` run in the browser; everything else we wrote renders only on the server.

More detail, and questions to test your understanding: [LEARN.md](LEARN.md).

## What is left out

- Real authentication and user accounts.
- Migrations: the schema is one SQL file that drops and recreates the table.
- Pagination: the list sends every row. That is fine for 14 rows; in a test with 50,000
  generated rows the page was 24 MB of HTML. It would be the first thing to add.
- Sorting, delete, change history.
- Merging: if two editors change the same component, the second save is refused and
  that editor has to open the page again. The app does not show the differences.
- Length limits in the database: only the server validation checks them (for example
  500 characters for a description).
- Full-text search: the search is a simple `ILIKE` over three columns.
- Caching: every page is rendered per request.
- Loading pages: with a `loading.tsx` for the whole app, Next.js starts the answer before
  the query is done, so a hidden draft would answer 200 instead of 404.
- ESLint: `eslint-config-next` 16.5 does not accept TypeScript 7 yet.
- An error page for the header and layout, translations, deployment.
- RLS here protects against mistakes in the app's queries. It does not protect
  against an attacker who can run any SQL as the app login, because that login
  may switch to the editor role.
- The accessibility check is automatic only; no manual screen reader test was done.
- If the server cannot be reached during a save, the error page replaces the form
  and the typed text is lost.
- Without JavaScript, comparing from the list and the error page do not work. If the
  editor role is gone when a form is sent, the typed text is lost.
- After a successful save, the next page opens without a keyboard focus. Next.js
  leaves the focus alone when the page changes, and this app adds nothing for it.
