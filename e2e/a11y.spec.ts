import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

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
    if (editor) {
      await page.getByRole('button', { name: 'Switch to editor' }).click()
      await expect(page.getByRole('button', { name: 'Switch to viewer' })).toBeVisible()
    }
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  })
}

test('the edit form with validation errors has no axe violations', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to editor' }).click()
  await expect(page.getByRole('button', { name: 'Switch to viewer' })).toBeVisible()
  await page.goto('/components/2/edit')
  await page.getByLabel('Name').fill('A')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible()

  const results = await new AxeBuilder({ page }).analyze()

  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})
