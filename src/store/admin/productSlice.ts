import type { ProductFilters, Pagination } from '@/types/common'
import { fetchProductsList } from '@/store/thunks/fetchProductsList'
import {
  createSlice,
  createAsyncThunk,
  type PayloadAction,
  type WithSlice,
} from '@reduxjs/toolkit'
import { rootReducer, type RootState } from '../store'
import type { Product } from '@/types/product'

const CREATE_ENDPOINT = '/api/admin/product'
const UPDATE_ENDPOINT = '/api/admin/product'
const DELETE_ENDPOINT = '/api/admin/product'

interface AdminProductState {
  product: Product | null
  products: Product[]
  isLoading: boolean
  isSuccess: boolean
  error: string | null
  filters: ProductFilters
  pagination: Pagination
}

const initialState: AdminProductState = {
  product: null,
  products: [],
  isLoading: false,
  isSuccess: false,
  error: null,
  filters: {
    name: null,
    category: null,
    active: null,
    style: null,
    priceMin: null,
    priceMax: null,
  },
  pagination: {
    limit: 10,
    page: 1,
    total: 0,
    totalPages: 0,
  },
}

export const createAdminProduct = createAsyncThunk<Product, Partial<Product>>(
  'adminProduct/create',
  async (productData, { rejectWithValue }) => {
    const res = await fetch(CREATE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData),
    })
    if (!res.ok) {
      const err = await res.json()
      return rejectWithValue(err.message || 'Product creation failed')
    }
    return (await res.json()) as Product
  }
)

export const updateAdminProduct = createAsyncThunk<Product, Partial<Product>>(
  'adminProduct/update',
  async (productData, { rejectWithValue }) => {
    const res = await fetch(UPDATE_ENDPOINT, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData),
    })
    if (!res.ok) {
      const err = await res.json()
      return rejectWithValue(err.message || 'Product update failed')
    }
    return (await res.json()) as Product
  }
)

export const deleteAdminProduct = createAsyncThunk<{ id: number }, number>(
  'adminProduct/delete',
  async (productId, { rejectWithValue }) => {
    const res = await fetch(DELETE_ENDPOINT, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: productId }),
    })
    if (!res.ok) {
      const err = await res.json()
      return rejectWithValue(err.message || 'Product deletion failed')
    }
    return { id: productId }
  }
)

export const fetchAdminProduct = createAsyncThunk<Product, number>(
  'adminProduct/fetch',
  async (productId, { rejectWithValue }) => {
    const res = await fetch(`/api/products/${productId}`)
    if (!res.ok) {
      const err = await res.json()
      return rejectWithValue(err.message || 'Failed to fetch product')
    }
    return (await res.json()) as Product
  }
)

const adminProductSlice = createSlice({
  name: 'adminProduct',
  initialState,
  reducers: {
    setAdminProductFilters(
      state,
      action: PayloadAction<Partial<ProductFilters>>
    ) {
      state.filters = { ...state.filters, ...action.payload }
      // Whenever filters change, reset to page 1 by default
      state.pagination.page = 1
    },
    resetAdminProductFilters(state) {
      state.filters = {
        name: null,
        category: null,
        active: null,
        style: null,
        priceMin: null,
        priceMax: null,
      }
      state.pagination.page = 1
    },
    setAdminProductPage(state, action: PayloadAction<number>) {
      state.pagination.page = action.payload
    },
    setAdminProductLimit(state, action: PayloadAction<number>) {
      state.pagination.limit = action.payload
      state.pagination.page = 1
    },
    resetAdminProductState(state) {
      state.product = null
      state.products = []
      state.isLoading = false
      state.isSuccess = false
      state.error = null
      state.filters = {
        name: null,
        category: null,
        active: null,
        style: null,
        priceMin: null,
        priceMax: null,
      }
      state.pagination = {
        limit: 10,
        page: 1,
        total: 0,
        totalPages: 0,
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createAdminProduct.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(
        createAdminProduct.fulfilled,
        (state, action: PayloadAction<Product>) => {
          state.isLoading = false
          state.isSuccess = true
          state.product = action.payload
        }
      )
      .addCase(createAdminProduct.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(updateAdminProduct.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(
        updateAdminProduct.fulfilled,
        (state, action: PayloadAction<Product>) => {
          state.isLoading = false
          state.isSuccess = true
          state.product = action.payload
        }
      )
      .addCase(updateAdminProduct.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(deleteAdminProduct.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(deleteAdminProduct.fulfilled, (state) => {
        state.isLoading = false
        state.isSuccess = true
        state.product = null
      })
      .addCase(deleteAdminProduct.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(fetchAdminProduct.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(
        fetchAdminProduct.fulfilled,
        (state, action: PayloadAction<Product>) => {
          state.isLoading = false
          state.isSuccess = true
          state.product = action.payload
        }
      )
      .addCase(fetchAdminProduct.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(fetchProductsList.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(
        fetchProductsList.fulfilled,
        (
          state,
          action: PayloadAction<{
            products: Product[]
            filters: ProductFilters
            pagination: Pagination & { append?: boolean }
          }>
        ) => {
          state.isLoading = false
          state.isSuccess = true

          const incoming = action.payload.products

          state.products = incoming

          state.filters = action.payload.filters
          state.pagination = {
            ...action.payload.pagination,
          }
        }
      )
      .addCase(fetchProductsList.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = action.error.message ?? 'Unknown error'
      })
  },
})

const injectedAdminProductSlice = adminProductSlice.injectInto(rootReducer)

declare module '../store' {
  export interface LazyLoadedSlices extends WithSlice<
    typeof adminProductSlice
  > {}
}

const selectSlice = (state: RootState) =>
  injectedAdminProductSlice.selectSlice(state)

export const selectAdminProduct = (state: RootState) =>
  selectSlice(state).product
export const selectAdminProductLoading = (state: RootState) =>
  selectSlice(state).isLoading
export const selectAdminProductSuccess = (state: RootState) =>
  selectSlice(state).isSuccess
export const selectAdminProductError = (state: RootState) =>
  selectSlice(state).error
export const selectAdminProductItems = (state: RootState) =>
  selectSlice(state).products
export const selectAdminProductFilters = (state: RootState) =>
  selectSlice(state).filters
export const selectAdminProductPagination = (state: RootState) =>
  selectSlice(state).pagination

// Selectors for admin product list (fetchProductsList)
export const selectAdminProductListLoading = (state: RootState) =>
  selectSlice(state).isLoading
export const selectAdminProductListSuccess = (state: RootState) =>
  selectSlice(state).isSuccess
export const selectAdminProductListError = (state: RootState) =>
  selectSlice(state).error
export const selectAdminProductListItems = (state: RootState) =>
  selectSlice(state).products
export const selectAdminProductListFilters = (state: RootState) =>
  selectSlice(state).filters
export const selectAdminProductListPagination = (state: RootState) =>
  selectSlice(state).pagination

export default adminProductSlice.reducer
export const {
  setAdminProductFilters,
  resetAdminProductFilters,
  setAdminProductPage,
  setAdminProductLimit,
  resetAdminProductState,
} = adminProductSlice.actions
