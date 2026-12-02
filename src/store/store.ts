import { configureStore, combineReducers } from '@reduxjs/toolkit'
import cartReducer, { cartPersistenceMiddleware } from './cartSlice'
import { loadCartFromStorage } from './localStorage'
import { initialState as cartInitialState } from './cartSlice'
import adminPotterReducer from './admin/potterSlice'
import adminProductReducer from './admin/productSlice'
import authReducer from './user/authSlice'
import userReducer from './user/userSlice'
import uiReducer from './uiSlice'
import sellerProfileReducer from './seller/sellerSlice'
import sellerInventoryReducer from './seller/sellerInventorySlice'

const rootReducer = combineReducers({
  // admin features
  adminPotter: adminPotterReducer,
  adminProduct: adminProductReducer,

  cart: cartReducer,

  // other features
  auth: authReducer,
  user: userReducer,
  ui: uiReducer,

  // seller profile
  seller: sellerProfileReducer,
  sellerInventory: sellerInventoryReducer,
})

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
