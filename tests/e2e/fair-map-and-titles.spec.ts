import { expect, test } from '@playwright/test'

test.describe('Fair Map & Demo Prototype Disclaimers', () => {
  test('renders /en/fair-map and /ja/fair-map with heading and non-affiliation notice', async ({
    page,
  }) => {
    for (const path of ['/en/fair-map', '/ja/fair-map']) {
      const res = await page.goto(path)
      expect(res?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('[role="note"]').first()).toBeVisible()
    }
  })

  test('renders demo indicators in document titles across EN and JA routes', async ({
    page,
  }) => {
    for (const path of ['/en', '/en/about', '/en/potters', '/en/products']) {
      await page.goto(path)
      await expect(page).toHaveTitle(/Demo/i)
    }

    for (const path of ['/ja', '/ja/about', '/ja/potters', '/ja/products']) {
      await page.goto(path)
      await expect(page).toHaveTitle(/デモ|Demo/i)
    }
  })
})
