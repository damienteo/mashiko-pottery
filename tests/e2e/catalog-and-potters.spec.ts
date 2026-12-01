import { expect, test } from '@playwright/test'

test.describe('Catalog Discovery, Sorting & Potters Directory', () => {
  test('filters products by category pill, search, and sort order', async ({
    page,
  }) => {
    await page.goto('/en/products')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // Category pill filter updates URL
    const secondPill = page.locator('section [role="group"] button').nth(1)
    await secondPill.click()
    await expect(page).toHaveURL(/category=/)

    // Sort selector updates URL
    const sortSelect = page.locator('#pfb-sort')
    await expect(sortSelect).toBeVisible()
    await sortSelect.selectOption('price_asc')
    await expect(page).toHaveURL(/sort=price_asc/)

    // Keyword search updates URL
    const searchInput = page.locator('#pfb-name')
    await searchInput.fill('bowl')
    await searchInput.press('Enter')
    await expect(page).toHaveURL(/q=bowl/)

    // Clear resets filters
    await page
      .locator('button[type="button"]', { hasText: /clear/i })
      .first()
      .click()
    await expect(page).not.toHaveURL(/q=bowl/)
  })

  test('browses potters directory and navigates to an individual studio', async ({
    page,
  }) => {
    await page.goto('/en/potters')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const firstStudio = page.locator('main a[href*="/en/potters/"]').first()
    await expect(firstStudio).toBeVisible()
    await firstStudio.click()

    await expect(page).toHaveURL(/\/en\/potters\/\d+/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})
