/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import React from 'react'
import { render, screen } from '@testing-library/react'
import CategoryStrip from '@/components/home/CategoryStrip'
import { PRODUCT_CATEGORIES } from '@/constants/productCategories'

jest.mock('next-intl/server', () => ({
  getTranslations: async (ns?: string) => {
    const fn = (key: string) => (ns ? `${ns}.${key}` : key)
    fn.has = () => true
    return fn
  },
  getLocale: async () => 'en',
}))

jest.mock('@/components/ui/IntentLink', () => ({
  __esModule: true,
  default: function MockIntentLink({
    href,
    children,
  }: {
    href: string
    children: React.ReactNode
  }) {
    return <a href={href}>{children}</a>
  },
}))

describe('CategoryStrip', () => {
  it('renders category links for every product category and an all-pieces link', async () => {
    render(await CategoryStrip())

    expect(
      screen.getByRole('heading', { name: 'home.categories.title' })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: /home\.categories\.viewAll/ })
    ).toHaveAttribute('href', '/en/products')

    for (const category of PRODUCT_CATEGORIES) {
      expect(
        screen.getByRole('link', { name: `products.categories.${category}` })
      ).toHaveAttribute('href', `/en/products?category=${category}`)
    }
  })
})
