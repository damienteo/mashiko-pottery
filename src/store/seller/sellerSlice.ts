// src/store/sellerSlice.ts

import {
  createSlice,
  createAsyncThunk,
  type PayloadAction,
  type WithSlice,
} from '@reduxjs/toolkit'
import { rootReducer, type RootState } from '../store'
import type { SellerProfile } from '@/types/seller'

// Async thunk: fetch the seller profile
export const fetchSellerProfile = createAsyncThunk<SellerProfile, void>(
  'seller/fetchProfile',
  async () => {
    const res = await fetch('/api/seller/profile')
    if (!res.ok) throw new Error('Failed to fetch seller profile')
    return (await res.json()) as SellerProfile
  }
)

interface SellerState {
  profile: SellerProfile | null
  isLoading: boolean
  isSuccess: boolean
  error: string | null
}

const initialState: SellerState = {
  profile: null,
  isLoading: false,
  isSuccess: false,
  error: null,
}

const sellerSlice = createSlice({
  name: 'seller',
  initialState,
  reducers: {
    // Merge local updates into the profile
    updateSellerProfile(state, action: PayloadAction<Partial<SellerProfile>>) {
      if (state.profile) {
        state.profile = { ...state.profile, ...action.payload }
      }
    },
    // Clear the profile (e.g., on logout)
    clearSellerProfile(state) {
      state.profile = null
      state.isSuccess = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSellerProfile.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(fetchSellerProfile.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        state.profile = action.payload
      })
      .addCase(fetchSellerProfile.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = action.error.message ?? 'Unknown error'
      })
  },
})

const injectedSellerSlice = sellerSlice.injectInto(rootReducer)

declare module '../store' {
  export interface LazyLoadedSlices extends WithSlice<typeof sellerSlice> {}
}

const selectSlice = (state: RootState) => injectedSellerSlice.selectSlice(state)

export const { updateSellerProfile, clearSellerProfile } = sellerSlice.actions

export const selectSellerProfile = (state: RootState) =>
  selectSlice(state).profile
export const selectSellerLoading = (state: RootState) =>
  selectSlice(state).isLoading
export const selectSellerSuccess = (state: RootState) =>
  selectSlice(state).isSuccess
export const selectSellerError = (state: RootState) => selectSlice(state).error

export default sellerSlice.reducer
