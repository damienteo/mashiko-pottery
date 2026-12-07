/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  ThemeProvider,
  THEME_STORAGE_KEY,
} from '@/components/layout/ThemeProvider'
import ThemeToggle from '@/components/layout/ThemeToggle'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: jest.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  })
}

describe('ThemeProvider & ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
    mockMatchMedia(false)
  })

  it('applies dark class on mount when localStorage theme is dark', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    render(
      <ThemeProvider locale="en">
        <ThemeToggle />
      </ThemeProvider>
    )

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(
      screen.getByRole('button', { name: 'switchToLight' })
    ).toBeInTheDocument()
  })

  it('preserves dark class across locale changes even when html className is overwritten', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    const { rerender } = render(
      <ThemeProvider locale="en">
        <ThemeToggle />
      </ThemeProvider>
    )

    expect(document.documentElement.classList.contains('dark')).toBe(true)

    // Simulate Next.js [locale] RootLayout reconciliation resetting html className
    document.documentElement.className = 'font-inter font-playfair antialiased'
    rerender(
      <ThemeProvider locale="ja">
        <ThemeToggle />
      </ThemeProvider>
    )

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(
      screen.getByRole('button', { name: 'switchToLight' })
    ).toBeInTheDocument()
  })

  it('restores dark class via MutationObserver if stripped externally without locale change', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    render(
      <ThemeProvider locale="en">
        <ThemeToggle />
      </ThemeProvider>
    )

    expect(document.documentElement.classList.contains('dark')).toBe(true)

    act(() => {
      document.documentElement.className =
        'font-inter font-playfair antialiased'
    })

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true)
    })
  })

  it('keeps multiple ThemeToggle instances synchronized and persists to localStorage', () => {
    render(
      <ThemeProvider locale="en">
        <ThemeToggle />
        <ThemeToggle />
      </ThemeProvider>
    )

    const initialButtons = screen.getAllByRole('button', {
      name: 'switchToDark',
    })
    expect(initialButtons).toHaveLength(2)

    fireEvent.click(initialButtons[0])

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(
      screen.getAllByRole('button', { name: 'switchToLight' })
    ).toHaveLength(2)

    const darkButtons = screen.getAllByRole('button', { name: 'switchToLight' })
    fireEvent.click(darkButtons[1])

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(
      screen.getAllByRole('button', { name: 'switchToDark' })
    ).toHaveLength(2)
  })

  it('falls back to prefers-color-scheme: dark and honors explicit light override', () => {
    mockMatchMedia(true)

    const { unmount } = render(
      <ThemeProvider locale="en">
        <ThemeToggle />
      </ThemeProvider>
    )

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    unmount()

    document.documentElement.className = ''
    localStorage.setItem(THEME_STORAGE_KEY, 'light')

    render(
      <ThemeProvider locale="en">
        <ThemeToggle />
      </ThemeProvider>
    )

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(
      screen.getByRole('button', { name: 'switchToDark' })
    ).toBeInTheDocument()
  })

  it('wires ThemeProvider with locale in root [locale] layout', () => {
    const layoutSource = readFileSync(
      path.join(__dirname, '../../../src/app/[locale]/layout.tsx'),
      'utf8'
    )
    expect(layoutSource).toMatch(/<ThemeProvider locale=\{locale\}>/)
  })
})
