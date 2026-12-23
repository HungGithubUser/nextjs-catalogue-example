import { expect, test, type Page } from '@playwright/test'

// Seed data (db/seed.sql): 12 published components and 2 drafts, ids 13 and 14.
const DRAFT_ID = 13

const dataRows = (page: Page) => page.locator('tbody tr')

// Next.js adds its own hidden role="alert" element (the route announcer) to <body>,
// so the tests look for our alert inside <main>.

async function becomeEditor(page: Page) {
  await page.getByRole('button', { name: 'Switch to editor' }).click()
  await expect(page.getByRole('button', { name: 'Switch to viewer' })).toBeVisible()
}

test('search and filters narrow the list and live in the URL', async ({ page }) => {
  await page.goto('/')
  await expect(dataRows(page)).toHaveCount(12)

  await page.getByLabel('Search').fill('probe')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page).toHaveURL(/[?&]q=probe/)
  await expect(dataRows(page)).toHaveCount(2)
  await expect(page.getByRole('status')).toHaveText('2 components found')

  await page.getByLabel('Search').fill('')
  await page.getByLabel('Category').selectOption('sensor')
  await page.getByLabel('Manufacturer').selectOption('Alpenmess')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page).toHaveURL(/category=sensor/)
  await expect(page).toHaveURL(/manufacturer=Alpenmess/)
  await expect(dataRows(page)).toHaveCount(2)
  await expect(page.getByRole('link', { name: 'Pressure Cell 10 bar' })).toBeVisible()

  // The URL alone is enough to get the same list back.
  await page.reload()
  await expect(dataRows(page)).toHaveCount(2)
  await expect(page.getByLabel('Category')).toHaveValue('sensor')

  await page.getByRole('link', { name: 'Reset' }).click()
  await expect(dataRows(page)).toHaveCount(12)
  await expect(page.getByLabel('Category')).toHaveValue('')
})

test('a viewer sees no drafts, an editor does', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Draft', { exact: true })).toHaveCount(0)
  const response = await page.goto(`/components/${DRAFT_ID}`)
  expect(response?.status()).toBe(404)

  await page.goto('/')
  await becomeEditor(page)
  await expect(dataRows(page)).toHaveCount(14)
  await expect(page.getByText('Draft', { exact: true })).toHaveCount(2)
  await page.goto(`/components/${DRAFT_ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Thermo Probe 300')
})

test('compare two components side by side', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Tick 2 or 3 components')).toBeVisible()
  await page.getByLabel('Compare Linear Actuator 50 mm').check()
  await page.getByLabel('Compare Linear Actuator 150 mm').check()
  await page.getByRole('link', { name: 'Compare 2 components' }).click()

  await expect(page).toHaveURL(/\/compare\?ids=\d+,\d+/)
  await expect(page.getByRole('columnheader', { name: 'Linear Actuator 50 mm' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Linear Actuator 150 mm' })).toBeVisible()
  const weight = page.getByRole('row', { name: /^Weight/ })
  await expect(weight.getByRole('cell')).toHaveText(['480 g', '760 g'])
})

test('an editor edits a component; invalid input is refused with a message', async ({ page }) => {
  await page.goto('/')
  await becomeEditor(page)
  await page.getByRole('link', { name: 'Compact PLC 16 I/O' }).click()
  await page.getByRole('link', { name: 'Edit' }).click()

  // "A" passes the browser's own check (required) but not the server's (min. 3 characters).
  await page.getByLabel('Name').fill('A')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Please correct the marked fields.')
  await expect(page.getByText('At least 3 characters')).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('A') // the typed value is kept

  await page.getByLabel('Name').fill('Compact PLC 24 I/O')
  await page.getByLabel('Max. temperature in °C').fill('65')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page).toHaveURL(/\/components\/\d+$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compact PLC 24 I/O')
  await expect(page.getByText('65 °C')).toBeVisible()
  await page.goto('/?q=PLC')
  await expect(page.getByRole('link', { name: 'Compact PLC 24 I/O' })).toBeVisible()
})

test('an editor creates a draft that viewers cannot see', async ({ page }) => {
  await page.goto('/')
  await becomeEditor(page)
  await page.getByRole('link', { name: 'New component' }).click()
  await page.getByLabel('Part number').fill('FS-7')
  await page.getByLabel('Name').fill('Flow Sensor 7')
  await page.getByLabel('Manufacturer').fill('Feldtech')
  await page.getByLabel('Weight in g').fill('150')
  await page.getByLabel('Max. temperature in °C').fill('90')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Flow Sensor 7')
  await expect(page.getByText('Draft', { exact: true })).toBeVisible()
  const draftUrl = page.url()

  await page.getByRole('button', { name: 'Switch to viewer' }).click()
  await expect(page.getByRole('button', { name: 'Switch to editor' })).toBeVisible()
  expect((await page.goto(draftUrl))?.status()).toBe(404)
  await page.goto('/?q=Flow')
  await expect(page.getByRole('status')).toHaveText('0 components found')
})

test('a viewer who still has the edit form open cannot save', async ({ page, context }) => {
  await page.goto('/')
  await becomeEditor(page)
  await page.goto('/components/1/edit')
  await expect(page.getByLabel('Name')).toHaveValue('Thermo Probe 100')

  // In a second tab the same browser becomes a viewer again. The form in the
  // first tab is still on screen, so the UI does not protect anything here.
  const otherTab = await context.newPage()
  await otherTab.goto('/')
  await otherTab.getByRole('button', { name: 'Switch to viewer' }).click()
  await expect(otherTab.getByRole('button', { name: 'Switch to editor' })).toBeVisible()

  await page.getByLabel('Name').fill('Changed by a viewer')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Only editors can save components.')

  await otherTab.goto('/components/1')
  await expect(otherTab.getByRole('heading', { level: 1 })).toHaveText('Thermo Probe 100')
})

test('without JavaScript the edit form still shows errors and saves', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await becomeEditor(page)
  await page.goto('/components/2/edit')

  await page.getByLabel('Name').fill('A')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('At least 3 characters')).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('A')

  await page.getByLabel('Name').fill('Saved without JavaScript')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(/\/components\/2$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saved without JavaScript')
  await context.close()
})

test('odd values in the URL are ignored, not an error page', async ({ page }) => {
  for (const query of ['q=%00', 'manufacturer=%00', 'category=nope', 'q=a&q=b']) {
    const response = await page.goto(`/?${query}`)
    expect(response?.status(), query).toBe(200)
    await expect(dataRows(page)).toHaveCount(12)
  }
})
