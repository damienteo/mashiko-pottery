/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { act, fireEvent, render, screen } from '@testing-library/react'
import LanguageSelector, {
  buildLocaleTarget,
} from '@/components/layout/LanguageSelector'
import {
  NavigationPendingMain,
  NavigationPendingProvider,
} from '@/components/navigation/NavigationPendingProvider'
import { PENDING_UI_DELAY_MS } from '@/components/navigation/pendingUi'

const mockPush = jest.fn()
const mockPrefetch = jest.fn()
let mockPathname = '/en/products/5'
let mockSearch = 'sort=price'
let mockLocale = 'en'

jest.mock('@/i18n/routing', () => ({
  routing: {
    locales: ['en', 'ja', 'zh'],
    defaultLocale: 'en',
  },
}))

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    prefetch: mockPrefetch,
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(mockSearch),
}))

jest.mock('next-intl', () => ({
  useLocale: () => mockLocale,
  useTranslations: () => (key: string) =>
    key === 'loading' ? 'Loading…' : key,
}))

describe('buildLocaleTarget', () => {
  it('preserves nested paths and query strings', () => {
    expect(buildLocaleTarget('/zh/products/5', 'page=2', 'ja')).toBe(
      '/ja/products/5?page=2'
    )
  })

  it('handles locale root cleanly without trailing slash or query', () => {
    expect(buildLocaleTarget('/en', '', 'zh')).toBe('/zh')
  })
})

describe('LanguageSelector', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mockPush.mockReset()
    mockPrefetch.mockReset()
    mockPathname = '/en/products/5'
    mockSearch = 'sort=price'
    mockLocale = 'en'
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('prefetches only alternate locales on hover/focus and deduplicates repeats', () => {
    render(
      <NavigationPendingProvider>
        <LanguageSelector />
      </NavigationPendingProvider>
    )

    const select = screen.getByRole('combobox', { name: 'Select language' })
    fireEvent.focus(select)
    fireEvent.mouseEnter(select)
    fireEvent.pointerDown(select)

    expect(mockPrefetch).toHaveBeenCalledTimes(2)
    expect(mockPrefetch).toHaveBeenCalledWith('/ja/products/5?sort=price')
    expect(mockPrefetch).toHaveBeenCalledWith('/zh/products/5?sort=price')
    expect(mockPrefetch).not.toHaveBeenCalledWith('/en/products/5?sort=price')
  })

  it('triggers pending UI and disables select while navigating to a new locale', () => {
    mockPush.mockImplementation(
      () =>
        new Promise<void>(() => {
          /* keep transition pending */
        })
    )

    render(
      <NavigationPendingProvider>
        <LanguageSelector />
        <NavigationPendingMain>
          <p>Catalog body</p>
        </NavigationPendingMain>
      </NavigationPendingProvider>
    )

    const select = screen.getByRole('combobox', { name: 'Select language' })
    fireEvent.change(select, { target: { value: 'ja' } })

    expect(mockPush).toHaveBeenCalledWith('/ja/products/5?sort=price')
    expect(select).toHaveValue('ja')
    expect(select).toBeDisabled()
    expect(select).toHaveAttribute('aria-busy', 'true')

    const main = screen.getByText('Catalog body').closest('main')
    expect(main).toHaveAttribute('aria-busy', 'true')

    act(() => {
      jest.advanceTimersByTime(PENDING_UI_DELAY_MS)
    })

    expect(screen.getByText('Catalog body').parentElement).toHaveClass(
      'opacity-60'
    )
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  })
})
