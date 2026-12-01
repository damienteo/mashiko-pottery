/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import TrustBar from '@/components/home/TrustBar'

jest.mock('next-intl/server', () => ({
  getTranslations: async (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
}))

describe('TrustBar', () => {
  it('renders all four storefront trust pillars', async () => {
    render(await TrustBar())

    for (const key of ['direct', 'shipping', 'authentic', 'guarantee']) {
      expect(screen.getByText(`home.trust.${key}.title`)).toBeInTheDocument()
      expect(screen.getByText(`home.trust.${key}.detail`)).toBeInTheDocument()
    }
  })
})
