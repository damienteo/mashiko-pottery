import { combineSlices, configureStore } from '@reduxjs/toolkit'
import cartReducer, {
  cartPersistenceMiddleware,
  initialState as cartInitialState,
} from './cartSlice'
import { loadCartFromStorage } from './localStorage'
import authReducer from './user/authSlice'
import userReducer from './user/userSlice'
import uiReducer from './uiSlice'

// Augmented via module declaration by lazy-injected admin/seller slices
// so public pages never bundle admin/seller reducers or thunks.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LazyLoadedSlices {}

export const rootReducer = combineSlices({
  cart: cartReducer,
  auth: authReducer,
  user: userReducer,
  ui: uiReducer,
}).withLazyLoadedSlices<LazyLoadedSlices>()

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: {
    cart: {
      ...cartInitialState,
      items: loadCartFromStorage(),
    },
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(cartPersistenceMiddleware),
})

export type RootState = ReturnType<typeof rootReducer>
export type AppDispatch = typeof store.dispatch
