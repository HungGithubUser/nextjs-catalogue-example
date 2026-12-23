// Keyboard users must not be thrown back to the top of the page after an action.
import { expect, test } from '@playwright/test'
import { resetData } from '../tests/reset-data'
import { dataRows, openInteractive } from './helpers'

test.beforeEach(resetData)

test('the focus stays in the search field and on Apply, and Reset empties the form', async ({ page }) => {
  await openInteractive(page, '/')
  const search = page.getByLabel('Search')
  await search.fill('probe')
  await search.press('Enter')
  await expect(dataRows(page)).toHaveCount(2)
  await expect(search).toBeFocused()

  await page.getByLabel('Category').selectOption('actuator')
  await page.getByRole('button', { name: 'Apply' }).press('Enter')
  await expect(dataRows(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Apply' })).toBeFocused()

  await page.getByRole('link', { name: 'Reset' }).press('Enter')
  await expect(dataRows(page)).toHaveCount(12)
  await expect(search).toHaveValue('')
  await expect(page.getByLabel('Category')).toHaveValue('')
})

test('the focus stays on the role switch', async ({ page }) => {
  await openInteractive(page, '/')
  await page.getByRole('button', { name: 'Switch to editor' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Switch to viewer' })).toBeFocused()
})

test('the focus stays on "Clear selection"', async ({ page }) => {
  await openInteractive(page, '/')
  await page.getByLabel('Compare Thermo Probe 100').check()
  await page.getByRole('button', { name: 'Clear selection' }).press('Enter')
  await expect(page.getByText('(0 ticked)')).toBeVisible()
  // The browser takes the focus from a disabled button one frame later, so wait for that.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  await expect(page.getByRole('button', { name: 'Clear selection' })).toBeFocused({ timeout: 1 })
})
