import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import type { Middleware } from '@reduxjs/toolkit'
import type { RootState } from './store'
import {
  clearCartFromStorage,
  loadCartFromStorage,
  saveCartToStorage,
} from './localStorage'
import { logoutUser, selectCurrentUser } from './user/authSlice'
import type { CartItem } from '@/types/cart'

interface CartState {
  items: CartItem[]
  isLoading: boolean
  isSuccess: boolean
  error: string | null
  fetchedLocale: string | null
}

export const initialState: CartState = {
  items: [],
  isLoading: false,
  isSuccess: false,
  error: null,
  fetchedLocale: null,
}

/**
 * Fetch the authenticated user's cart from /api/cart.
 * Skipped for unauthenticated guests, who persist cart items in localStorage.
 */
export const fetchCart = createAsyncThunk<
  CartItem[],
  string | undefined,
  { state: RootState }
>(
  'cart/fetchCart',
  async (locale) => {
    const query = locale ? `?locale=${encodeURIComponent(locale)}` : ''
    const res = await fetch(`/api/cart${query}`)
    if (!res.ok) throw new Error('Failed to fetch cart')
    return (await res.json()) as CartItem[]
  },
  {
    condition: (_, { getState }) => {
      const { auth, cart } = getState()
      return Boolean(auth.user) && !cart.isLoading
    },
  }
)

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<CartItem>) {
      const idx = state.items.findIndex((i) => i.id === action.payload.id)
      if (idx >= 0) {
        const item = state.items[idx]
        const stockCap =
          typeof action.payload.stock === 'number'
            ? action.payload.stock
            : item.stock
        if (typeof stockCap === 'number') {
          item.stock = stockCap
        }
        const nextQty = item.quantity + action.payload.quantity
        item.quantity =
          typeof stockCap === 'number' && stockCap > 0
            ? Math.min(stockCap, nextQty)
            : nextQty
      } else {
        const stockCap = action.payload.stock
        const qty =
          typeof stockCap === 'number' && stockCap > 0
            ? Math.min(stockCap, action.payload.quantity)
            : action.payload.quantity
        state.items.push({ ...action.payload, quantity: qty })
      }
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.id !== action.payload)
    },
    clearCart(state) {
      state.items = []
    },
    updateQuantity(
      state,
      action: PayloadAction<{ id: number; quantity: number }>
    ) {
      const { id, quantity } = action.payload
      const existing = state.items.find((item) => item.id === id)
      if (existing) {
        if (quantity > 0) {
          existing.quantity =
            typeof existing.stock === 'number' && existing.stock > 0
              ? Math.min(existing.stock, quantity)
              : quantity
        } else {
          state.items = state.items.filter((item) => item.id !== id)
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        state.items = action.payload
        state.fetchedLocale = action.meta.arg ?? 'en'
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = action.error.message ?? 'Unknown error'
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.items = loadCartFromStorage()
        state.isLoading = false
        state.isSuccess = false
        state.error = null
        state.fetchedLocale = null
      })
  },
})

export const { addToCart, removeFromCart, clearCart, updateQuantity } =
  cartSlice.actions

/**
 * Thunk to merge guest cart items into authenticated user's server cart.
 */
export const mergeCart = createAsyncThunk<
  void,
  { items: CartItem[]; locale?: string },
  { state: RootState }
>('cart/merge', async ({ items, locale }, { dispatch }) => {
  if (items.length === 0) {
    await dispatch(fetchCart(locale))
    return
  }

  const res = await fetch('/api/cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: items.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
      })),
    }),
  })
  if (!res.ok) return

  clearCartFromStorage()
  await dispatch(fetchCart(locale))
})

export const selectCartItems = (state: RootState) => state.cart.items
export const selectCartLoading = (state: RootState) => state.cart.isLoading
export const selectCartError = (state: RootState) => state.cart.error
export const selectCartFetchedLocale = (state: RootState) =>
  state.cart.fetchedLocale

/**
 * Total number of items in the cart.
 */
export const selectCartCount = (state: RootState): number =>
  state.cart.items.reduce(
    (sum: number, item: CartItem): number => sum + item.quantity,
    0
  )

/**
 * Total price of all items in the cart.
 */
export const selectCartTotal = (state: RootState): number =>
  state.cart.items.reduce(
    (sum: number, item: CartItem): number => sum + item.quantity * item.price,
    0
  )

export default cartSlice.reducer

function syncAuthenticatedCartAction(action: {
  type: string
  payload?: unknown
}) {
  if (typeof fetch !== 'function') return

  if (action.type === addToCart.type) {
    const item = action.payload as CartItem
    void fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: item.id,
        quantity: item.quantity,
      }),
      keepalive: true,
    }).catch(() => {})
    return
  }

  if (action.type === updateQuantity.type) {
    const { id, quantity } = action.payload as { id: number; quantity: number }
    if (quantity > 0) {
      void fetch('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: id, quantity }),
        keepalive: true,
      }).catch(() => {})
    } else {
      void fetch(`/api/cart?productId=${encodeURIComponent(String(id))}`, {
        method: 'DELETE',
        keepalive: true,
      }).catch(() => {})
    }
    return
  }

  if (action.type === removeFromCart.type) {
    const id = action.payload as number
    void fetch(`/api/cart?productId=${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
      keepalive: true,
    }).catch(() => {})
    return
  }

  if (action.type === clearCart.type) {
    void fetch('/api/cart', {
      method: 'DELETE',
      keepalive: true,
    }).catch(() => {})
  }
}

/**
 * Middleware to persist cart to localStorage for guests or sync to /api/cart when signed in.
 */
export const cartPersistenceMiddleware: Middleware<unknown, RootState> =
  (storeAPI) => (next) => (action) => {
    const result = next(action)
    const cartActionTypes: string[] = [
      addToCart.type,
      removeFromCart.type,
      updateQuantity.type,
      clearCart.type,
    ]
    const typedAction = action as { type: string; payload?: unknown }
    if (!cartActionTypes.includes(typedAction.type)) {
      return result
    }

    const state = storeAPI.getState()
    const user = selectCurrentUser(state)
    if (user) {
      syncAuthenticatedCartAction(typedAction)
    } else {
      saveCartToStorage(state)
    }
    return result
  }
