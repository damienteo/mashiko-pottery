import { configureStore, combineReducers } from '@reduxjs/toolkit'
import cartReducer, {
  addToCart,
  cartPersistenceMiddleware,
  clearCart,
  fetchCart,
  initialState as cartInitialState,
  removeFromCart,
  updateQuantity,
} from '@/store/cartSlice'
import authReducer from '@/store/user/authSlice'

function createTestStore(user: { id: string; email: string } | null) {
  const rootReducer = combineReducers({
    cart: cartReducer,
    auth: authReducer,
  })

  return configureStore({
    reducer: rootReducer,
    preloadedState: {
      cart: cartInitialState,
      auth: {
        user,
        isLoading: false,
        isSuccess: false,
        error: null,
      },
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(
        cartPersistenceMiddleware as unknown as ReturnType<
          typeof getDefaultMiddleware
        >[number]
      ),
  })
}

describe('cartSlice persistence & fetch gating', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
    jest.restoreAllMocks()
  })

  it('does not call /api/cart when fetching cart as an unauthenticated guest', async () => {
    const mockFetch = jest.fn()
    global.fetch = mockFetch

    const store = createTestStore(null)
    await store.dispatch(fetchCart('ja') as never)

    expect(mockFetch).not.toHaveBeenCalled()
    expect(store.getState().cart.items).toEqual([])
  })

  it('fetches /api/cart with locale when user is authenticated and keeps empty result empty', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    })
    global.fetch = mockFetch

    const store = createTestStore({ id: 'user-1', email: 'a@example.com' })
    await store.dispatch(fetchCart('ja') as never)

    expect(mockFetch).toHaveBeenCalledWith('/api/cart?locale=ja')
    expect(store.getState().cart.items).toEqual([])
  })

  it('removes and clears items cleanly for guests without hitting /api/cart', () => {
    const mockFetch = jest.fn()
    global.fetch = mockFetch

    const store = createTestStore(null)
    store.dispatch(
      addToCart({
        id: 1,
        title: 'Test Vase',
        price: 3800,
        quantity: 2,
        image: '/vase.png',
        stock: 5,
      })
    )
    expect(store.getState().cart.items).toHaveLength(1)

    store.dispatch(removeFromCart(1))
    expect(store.getState().cart.items).toEqual([])
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('syncs add, update, remove, and clear to /api/cart when user is signed in', () => {
    const mockFetch = jest.fn().mockResolvedValue({ ok: true })
    global.fetch = mockFetch

    const store = createTestStore({ id: 'user-1', email: 'a@example.com' })

    store.dispatch(
      addToCart({
        id: 2,
        title: 'Bowl',
        price: 2500,
        quantity: 1,
        image: '/bowl.png',
        stock: 4,
      })
    )
    expect(mockFetch).toHaveBeenNthCalledWith(
      1,
      '/api/cart',
      expect.objectContaining({ method: 'POST' })
    )

    store.dispatch(updateQuantity({ id: 2, quantity: 3 }))
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      '/api/cart',
      expect.objectContaining({ method: 'PATCH' })
    )

    store.dispatch(removeFromCart(2))
    expect(mockFetch).toHaveBeenNthCalledWith(
      3,
      '/api/cart?productId=2',
      expect.objectContaining({ method: 'DELETE' })
    )

    store.dispatch(clearCart())
    expect(mockFetch).toHaveBeenNthCalledWith(
      4,
      '/api/cart',
      expect.objectContaining({ method: 'DELETE' })
    )
  })
})
