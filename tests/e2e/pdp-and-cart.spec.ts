import { expect, test } from '@playwright/test'

test.describe('Product Detail, Tag Links, Care Accordion & Cart Funnel', () => {
  test('verifies PDP tags use ?q=, strips mock tag, toggles Care accordion, and completes cart lifecycle', async ({
    page,
  }) => {
    await page.goto('/en/products')
    const firstProduct = page.locator('article a').first()
    await expect(firstProduct).toBeVisible()
    await firstProduct.click()
    await page.waitForURL(/\/en\/products\/\d+/)

    // Internal mock tag must never appear publicly
    await expect(page.locator('a[href*="q=mock"]')).toHaveCount(0)

    // Any visible tag links must use ?q= (not ?search=)
    const tagLinks = page.locator('a[href*="/en/products?q="]')
    if ((await tagLinks.count()) > 0) {
      await expect(page.locator('a[href*="/en/products?search="]')).toHaveCount(
        0
      )
    }

    // Care & Handling accordion toggles aria-expanded
    const careSummary = page.locator('details summary').first()
    await expect(careSummary).toHaveAttribute('aria-expanded', 'false')
    await careSummary.click()
    await expect(careSummary).toHaveAttribute('aria-expanded', 'true')

    // Add to Cart updates header badge and persists on /en/cart
    const addToCart = page.getByRole('button', { name: /add to (demo )?cart/i })
    await addToCart.click()
    await expect(page.locator('header a[href="/en/cart"]')).toContainText('(1)')

    await page.goto('/en/cart')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // Cart item links back to product detail
    const cartProductLink = page
      .locator('ul li a[href*="/en/products/"]')
      .first()
    await expect(cartProductLink).toBeVisible()

    // Remove item returns to empty cart state
    await page
      .getByRole('button', { name: /remove/i })
      .first()
      .click()
    await expect(
      page.getByRole('link', { name: /continue shopping/i })
    ).toBeVisible()
  })
})
