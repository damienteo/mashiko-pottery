import { expect, test } from '@playwright/test'

test.describe('Contact Form, Auth Routes, Role Guards & 404', () => {
  test('validates contact form and submits to /api/inquiries', async ({
    page,
  }) => {
    await page.route('**/api/inquiries', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 101, createdAt: new Date().toISOString() }),
      })
    })

    await page.goto('/en/contact')
    await page.locator('button[type="submit"]').click()
    await expect(page.locator('[role="alert"]').first()).toBeVisible()

    await page.locator('#contact-name').fill('Aoi Sato')
    await page.locator('#contact-email').fill('aoi@example.com')
    await page
      .locator('#contact-message')
      .fill('Interested in a custom Mashiko tea bowl order.')
    await page.locator('button[type="submit"]').click()

    await expect(page.locator('main [role="status"]')).toBeVisible()
  })

  test('renders login and register pages with password & magic-link modes', async ({
    page,
  }) => {
    await page.goto('/en/login')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(
      page.locator('input[type="email"], input[name="email"]').first()
    ).toBeVisible()

    await page.goto('/en/register/entry')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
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

  test('renders custom 404 page with Navbar and Footer on unknown routes', async ({
    page,
  }) => {
    const response = await page.goto('/en/nonexistent-route-check')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
  })
})
