// The edit form: what happens to the typed text, the marks and the focus when a save fails.
import { expect, test } from '@playwright/test'
import { resetData } from '../tests/reset-data'
import { becomeEditor, formAlert, openInteractive } from './helpers'

test.beforeEach(resetData)
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await becomeEditor(page)
})

test('a failed save keeps the chosen category and the checkbox', async ({ page }) => {
  await openInteractive(page, '/components/3/edit')
  await page.getByLabel('Category').selectOption('connector')
  await page.getByLabel('Published').uncheck()
  await page.getByLabel('Name').fill('A')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(formAlert(page)).toHaveText('Please correct the marked fields.')
  await expect(page.getByLabel('Category')).toHaveValue('connector')
  await expect(page.getByLabel('Published')).not.toBeChecked()

  await page.getByLabel('Name').fill('Pressure Plug')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pressure Plug')
  await expect(page.getByRole('definition').filter({ hasText: 'connector' })).toBeVisible()
})

test('a description that is too long is marked and explained', async ({ page }) => {
  await openInteractive(page, '/components/3/edit')
  const description = page.getByLabel('Description')
  // The browser stops at 500, so take its limit away to see the answer of the server.
  await description.evaluate((field) => field.removeAttribute('maxlength'))
  await description.fill('x'.repeat(501))
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(formAlert(page)).toHaveText('Please correct the marked fields.')
  await expect(description).toHaveAttribute('aria-invalid', 'true')
  await expect(description).toHaveAccessibleDescription('At most 500 characters')
})

test('a description of 500 characters with line breaks is saved', async ({ page }) => {
  await openInteractive(page, '/components/3/edit')
  await page.getByLabel('Description').fill('x' + '\n'.repeat(20) + 'x'.repeat(479))
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(/\/components\/3$/)
})

test('after an error the focus is on the message, and a field keeps its own name', async ({ page }) => {
  await openInteractive(page, '/components/3/edit')
  await page.getByLabel('Name').fill('A')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(formAlert(page)).toBeFocused()
  const name = page.getByRole('textbox', { name: 'Name', exact: true })
  await expect(name).toHaveAccessibleDescription('At least 3 characters')
  await expect(page.getByLabel('Part number')).toHaveAccessibleDescription(
    'Capital letters, digits and dashes',
  )
})

test('two editors: the second save is refused and overwrites nothing', async ({ page, context }) => {
  const otherTab = await context.newPage()
  await openInteractive(page, '/components/6/edit')
  await openInteractive(otherTab, '/components/6/edit')

  await otherTab.getByLabel('Weight in g').fill('999')
  await otherTab.getByRole('button', { name: 'Save' }).click()
  await expect(otherTab).toHaveURL(/\/components\/6$/)

  await page.getByLabel('Description').fill('My new description.')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(formAlert(page)).toContainText('Someone else changed this component')
  await expect(page.getByLabel('Description')).toHaveValue('My new description.')

  await otherTab.reload()
  await expect(otherTab.getByText('999 g')).toBeVisible()
  await expect(otherTab.getByText('My new description.')).toHaveCount(0)
})

test('two editors without JavaScript: saving again is refused too', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await becomeEditor(page)
  const otherTab = await context.newPage()
  await page.goto('/components/6/edit')
  await otherTab.goto('/components/6/edit')

  await otherTab.getByLabel('Weight in g').fill('999')
  await otherTab.getByRole('button', { name: 'Save' }).click()
  await expect(otherTab).toHaveURL(/\/components\/6$/)

  await page.getByLabel('Description').fill('My new description.')
  for (let attempt = 1; attempt <= 2; attempt++) {
    // The server builds the whole page again here, but the form must keep the old version number.
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(formAlert(page)).toContainText('Someone else changed this component')
    await expect(page.getByLabel('Description')).toHaveValue('My new description.')
  }
  await context.close()
})
