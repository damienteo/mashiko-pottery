import { expect, test } from '@playwright/test'

test.describe('Mashiko Pottery storefront & auth guards', () => {
  test('browses products, adds an item to cart, and persists cart state', async ({
    page,
  }) => {
    await page.goto('/en/products')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const firstProduct = page.locator('article a').first()
    await expect(firstProduct).toBeVisible()
    await firstProduct.click()

    await page.waitForURL(/\/en\/products\/\d+/)
    const addToCart = page.getByRole('button', { name: /add to cart/i })
    await expect(addToCart).toBeVisible()
    await addToCart.click()

    await page.goto('/en/cart')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('ul li').first()).toBeVisible()
  })

  test('redirects unauthenticated visitors away from protected routes', async ({
    page,
  }) => {
    for (const protectedRoute of [
      '/en/admin',
      '/en/seller',
      '/en/profile',
      '/en/orders',
    ]) {
      await page.goto(protectedRoute)
      await expect(page).toHaveURL(/\/en\/login/)
    }
  })

  test('renders custom 404 page with navigation on unknown routes', async ({
    page,
  }) => {
    const response = await page.goto('/en/nonexistent-route-check')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
  })
})
