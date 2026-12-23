import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { resetData, runAsAdmin } from '../tests/reset-data'
import { becomeEditor, formAlert } from './helpers'

test.beforeEach(resetData)

// axe finds only the problems a machine can find (labels, contrast, roles...).
// It does not replace a manual check with keyboard and screen reader.
const pages = [
  { name: 'list', path: '/', editor: false },
  { name: 'filtered list without results', path: '/?q=nothing-matches', editor: false },
  { name: 'detail', path: '/components/1', editor: false },
  { name: 'compare', path: '/compare?ids=1,2,6', editor: false },
  { name: 'edit form', path: '/components/2/edit', editor: true },
]

for (const { name, path, editor } of pages) {
  test(`no axe violations: ${name}`, async ({ page }) => {
    await page.goto('/')
    if (editor) await becomeEditor(page)
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  })
}

test('the edit form with validation errors has no axe violations', async ({ page }) => {
  await page.goto('/')
  await becomeEditor(page)
  await page.goto('/components/2/edit')
  await page.getByLabel('Name').fill('A')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(formAlert(page)).toBeVisible()

  const results = await new AxeBuilder({ page }).analyze()

  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})

test('at 320 px wide only the tables scroll sideways, not the page', async ({ page }) => {
  // The longest name and manufacturer that the form allows, without a space.
  await runAsAdmin(
    "update components set name = repeat('n', 80), manufacturer = repeat('m', 60) where id in (1, 2)",
  )
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await becomeEditor(page)
  for (const { path } of pages) {
    await page.goto(path)
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(width, path).toBeLessThanOrEqual(320)
  }
})
