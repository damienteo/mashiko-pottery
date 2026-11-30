/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import React from 'react'
import { render, screen } from '@testing-library/react'
import HeritageBanner from '@/components/home/HeritageBanner'

jest.mock('next-intl/server', () => ({
  getTranslations: async (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
  getLocale: async () => 'en',
}))

jest.mock('@/components/ui/SmartImage', () => ({
  __esModule: true,
  default: function MockSmartImage({
    alt,
    src,
  }: {
    alt?: string
    src: string
  }) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img alt={alt} src={src} />
    )
  },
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

describe('HeritageBanner', () => {
  it('renders the Mashiko heritage story and navigation CTAs', async () => {
    render(await HeritageBanner())

    expect(screen.getByText('home.heritage.eyebrow')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'home.heritage.title' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'home.heritage.imageAlt' })
    ).toHaveAttribute('src', '/images/pottery-fallback.webp')
    expect(
      screen.getByRole('link', { name: 'home.heritage.ctaPrimary' })
    ).toHaveAttribute('href', '/en/about')
    expect(
      screen.getByRole('link', { name: 'home.heritage.ctaSecondary' })
    ).toHaveAttribute('href', '/en/products')
  })
})
