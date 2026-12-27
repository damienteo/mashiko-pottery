import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

interface UIState {
  sidebarOpen: boolean
  modalOpen: boolean
  cartDrawerOpen: boolean
}

const initialState: UIState = {
  sidebarOpen: false,
  modalOpen: false,
  cartDrawerOpen: false,
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openSidebar(state) {
      state.sidebarOpen = true
    },
    closeSidebar(state) {
      state.sidebarOpen = false
    },
    openModal(state) {
      state.modalOpen = true
    },
    closeModal(state) {
      state.modalOpen = false
    },
    openCartDrawer(state) {
      state.cartDrawerOpen = true
    },
    closeCartDrawer(state) {
      state.cartDrawerOpen = false
    },
    toggleCartDrawer(state) {
      state.cartDrawerOpen = !state.cartDrawerOpen
    },
  },
})

export const {
  openSidebar,
  closeSidebar,
  openModal,
  closeModal,
  openCartDrawer,
  closeCartDrawer,
  toggleCartDrawer,
} = uiSlice.actions
export const selectUI = (state: RootState) => state.ui
export const selectCartDrawerOpen = (state: RootState) =>
  state.ui.cartDrawerOpen

export default uiSlice.reducer
