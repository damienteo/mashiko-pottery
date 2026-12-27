/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import React from 'react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { fireEvent, render, screen } from '@testing-library/react'
import CartDrawer from '@/components/cart/CartDrawer'
import cartReducer, { addToCart } from '@/store/cartSlice'
import uiReducer, { openCartDrawer } from '@/store/uiSlice'

jest.mock('next/navigation', () => ({
  usePathname: () => '/en/products/1',
}))

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string, params?: Record<string, string>) =>
    params?.amount ? `${key}:${params.amount}` : key,
}))

jest.mock('@/components/ui/SmartImage', () => ({
  __esModule: true,
  default: function MockSmartImage({ alt }: { alt?: string }) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img alt={alt} />
    )
  },
}))

jest.mock('@/components/ui/IntentLink', () => ({
  __esModule: true,
  default: function MockIntentLink({
    href,
    children,
    onClick,
    className,
  }: {
    href: string
    children: React.ReactNode
    onClick?: () => void
    className?: string
  }) {
    return (
      <a href={href} onClick={onClick} className={className}>
        {children}
      </a>
    )
  },
}))

jest.mock('@/components/currency/ApproxPrice', () => ({
  __esModule: true,
  default: () => null,
}))

function createTestStore() {
  return configureStore({
    reducer: {
      cart: cartReducer,
      ui: uiReducer,
    },
  })
}

describe('CartDrawer', () => {
  it('renders nothing when closed', () => {
    const store = createTestStore()
    render(
      <Provider store={store}>
        <CartDrawer />
      </Provider>
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows empty state when open with no items', () => {
    const store = createTestStore()
    store.dispatch(openCartDrawer())
    render(
      <Provider store={store}>
        <CartDrawer />
      </Provider>
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('empty')).toBeInTheDocument()
    expect(screen.getByText('continueShopping')).toBeInTheDocument()
  })

  it('shows free-shipping progress remaining and updates when unlocked', () => {
    const store = createTestStore()
    store.dispatch(
      addToCart({
        id: 101,
        title: 'Mashiko Tea Bowl',
        price: 12000,
        image: '',
        quantity: 1,
        stock: 5,
      })
    )
    store.dispatch(openCartDrawer())

    render(
      <Provider store={store}>
        <CartDrawer />
      </Provider>
    )

    expect(screen.getByText('Mashiko Tea Bowl')).toBeInTheDocument()
    expect(
      screen.getByText(/freeShippingRemaining:.*8,000/)
    ).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '60'
    )

    // Increment quantity to 2 -> ¥24,000 >= ¥20,000 threshold
    fireEvent.click(screen.getByRole('button', { name: 'increaseQuantity' }))
    expect(screen.getByText('freeShippingUnlocked')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100'
    )
  })

  it('removes items and closes on Escape key', () => {
    const store = createTestStore()
    store.dispatch(
      addToCart({
        id: 102,
        title: 'Kaki Glaze Mug',
        price: 4500,
        image: '',
        quantity: 1,
        stock: 2,
      })
    )
    store.dispatch(openCartDrawer())

    render(
      <Provider store={store}>
        <CartDrawer />
      </Provider>
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'remove Kaki Glaze Mug' })
    )
    expect(screen.queryByText('Kaki Glaze Mug')).not.toBeInTheDocument()
    expect(screen.getByText('empty')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
