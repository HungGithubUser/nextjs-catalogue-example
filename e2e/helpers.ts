import { expect, type Page } from '@playwright/test'

export const dataRows = (page: Page) => page.locator('tbody tr')

/** Next.js adds its own hidden role="alert" (the route announcer) to <body>, so look inside <main>. */
export const formAlert = (page: Page) => page.getByRole('main').getByRole('alert')

export async function becomeEditor(page: Page) {
  await page.getByRole('button', { name: 'Switch to editor' }).click()
  await expect(page.getByRole('button', { name: 'Switch to viewer' })).toBeVisible()
}

/**
 * Opens a page and waits until React runs in it. Without this, a fast click is an ordinary
 * browser form post, and a test about browser state would not test it.
 */
export async function openInteractive(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'networkidle' })
}
