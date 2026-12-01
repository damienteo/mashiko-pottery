/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import NewsletterSignup from '@/components/home/NewsletterSignup'

const mockSuccess = jest.fn()
const mockError = jest.fn()

jest.mock('next-intl/server', () => ({
  getTranslations: async () => (key: string) => key,
}))

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
}))

jest.mock('@/components/ui/Toast', () => ({
  useToast: () => ({
    success: mockSuccess,
    error: mockError,
  }),
}))

describe('NewsletterSignup', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders interactive newsletter form without coming-soon text', async () => {
    render(await NewsletterSignup())

    expect(screen.queryByText('newsletter.comingSoon')).not.toBeInTheDocument()
    const input = screen.getByPlaceholderText('newsletter.placeholder')
    const button = screen.getByRole('button', { name: 'newsletter.button' })

    expect(input).toBeEnabled()
    expect(button).toBeEnabled()
  })

  it('validates email client-side and posts valid submit to /api/newsletter', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ ok: true, email: 'collector@example.com' }),
    })
    global.fetch = fetchMock

    render(await NewsletterSignup())

    const input = screen.getByPlaceholderText('newsletter.placeholder')
    const button = screen.getByRole('button', { name: 'newsletter.button' })

    fireEvent.change(input, { target: { value: 'invalid-email' } })
    fireEvent.click(button)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'newsletter.invalidEmail'
    )
    expect(mockError).toHaveBeenCalledWith('newsletter.invalidEmail')
    expect(mockSuccess).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: 'collector@example.com' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'collector@example.com',
          locale: 'en',
        }),
      })
      expect(mockSuccess).toHaveBeenCalledWith('newsletter.demoSuccess')
      expect(input).toHaveValue('')
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
