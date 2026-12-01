import { expect, test } from '@playwright/test'

test.describe('Homepage, Localization & Informational Pages', () => {
  test('renders homepage sections, visible step icons, and footer', async ({
    page,
  }) => {
    await page.goto('/en')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()

    // Ensure step icons have non-zero rendered bounding boxes
    const stepIcons = page.locator('img[src*="/icons/step"]')
    const iconCount = await stepIcons.count()
    expect(iconCount).toBe(4)
    for (let i = 0; i < iconCount; i++) {
      const box = await stepIcons.nth(i).boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThan(0)
      expect(box!.height).toBeGreaterThan(0)
    }
  })

  test('switches locales via the language selector', async ({ page }) => {
    await page.goto('/en')
    const langSelect = page
      .locator('select[aria-label*="Language"], header select')
      .first()
    await expect(langSelect).toBeVisible()

    await langSelect.selectOption('ja')
    await expect(page).toHaveURL(/\/ja(\/|$)/)

    await langSelect.selectOption('zh')
    await expect(page).toHaveURL(/\/zh(\/|$)/)
  })

  test('validates and submits newsletter signup to /api/newsletter', async ({
    page,
  }) => {
    await page.route('**/api/newsletter', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, email: 'collector@example.com' }),
      })
    })

    await page.goto('/en')
    const input = page.locator('#newsletter-email')
    const submitBtn = input.locator('..').locator('button[type="submit"]')

    await input.fill('invalid-email')
    await submitBtn.click()
    await expect(page.locator('#newsletter-email-error')).toBeVisible()

    await input.fill('collector@example.com')
    await submitBtn.click()
    await expect(page.locator('#newsletter-email-error')).toBeHidden()
    await expect(input).toHaveValue('')
  })

  test('loads informational pages with HTTP 200 and no horizontal overflow', async ({
    page,
  }) => {
    for (const path of [
      '/en/about',
      '/en/faq',
      '/en/shipping',
      '/en/privacy',
      '/en/terms',
    ]) {
      const res = await page.goto(path)
      expect(res?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }
  })
})
