import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from '../store'
import type { User, Credentials } from '@/types/user'
import { buildEmailRedirectUrl } from '@/lib/auth/authRedirect'

async function supabaseClient() {
  const { supabase } = await import('@/lib/supabase/client')
  return supabase
}

function getBrowserOrigin(): string | undefined {
  return typeof window !== 'undefined' ? window.location.origin : undefined
}

interface AuthState {
  user: User | null
  isLoading: boolean
  isSuccess: boolean
  error: string | null
}

const initialState: AuthState = {
  user: null,
  isLoading: false,
  isSuccess: false,
  error: null,
}

export const signUpWithOtp = createAsyncThunk<
  void,
  string | { email: string; callback?: string }
>('auth/signUpWithOtp', async (arg, { rejectWithValue }) => {
  const email = typeof arg === 'string' ? arg : arg.email
  const callback = typeof arg === 'string' ? undefined : arg.callback
  const origin = getBrowserOrigin()
  const emailRedirectTo = origin
    ? buildEmailRedirectUrl(origin, callback)
    : undefined

  const supabase = await supabaseClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
    },
  })
  if (error) return rejectWithValue(error.message)
})

export const signUpWithPassword = createAsyncThunk<
  { user: User | null; hasSession: boolean },
  { email: string; password: string; callback?: string }
>(
  'auth/signUpWithPassword',
  async ({ email, password, callback }, { rejectWithValue }) => {
    const origin = getBrowserOrigin()
    const emailRedirectTo = origin
      ? buildEmailRedirectUrl(origin, callback)
      : undefined

    const supabase = await supabaseClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    })

    if (error) return rejectWithValue(error.message)

    if (!data.session || !data.user) {
      return { user: null, hasSession: false }
    }

    return {
      user: {
        id: data.user.id,
        email: data.user.email,
      },
      hasSession: true,
    }
  }
)

// Async thunk to sign in with either password or OTP (magic-link)
export const signInWithPasswordOrOtp = createAsyncThunk<
  User | null,
  Credentials & { callback?: string }
>(
  'auth/signInWithPasswordOrOtp',
  async ({ email, password, callback }, { rejectWithValue }) => {
    const supabase = await supabaseClient()
    const origin = getBrowserOrigin()
    const emailRedirectTo =
      !password && origin ? buildEmailRedirectUrl(origin, callback) : undefined

    const { data, error } = password
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signInWithOtp({
          email,
          options: emailRedirectTo ? { emailRedirectTo } : {},
        })
    if (error) {
      return rejectWithValue(error.message)
    }

    // On signInWithOtp, data.user will be null until the user opens the magic link
    if (!data.user) return null

    const { id, email: userEmail } = data.user
    return {
      id,
      email: userEmail,
    }
  }
)

export const requestPasswordReset = createAsyncThunk<
  void,
  { email: string; locale: string }
>(
  'auth/requestPasswordReset',
  async ({ email, locale }, { rejectWithValue }) => {
    const origin = getBrowserOrigin()
    const redirectTo = origin
      ? buildEmailRedirectUrl(origin, `/${locale}/reset-password`)
      : undefined

    const supabase = await supabaseClient()
    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      redirectTo ? { redirectTo } : undefined
    )
    if (error) return rejectWithValue(error.message)
  }
)

export const updatePassword = createAsyncThunk<User | null, string>(
  'auth/updatePassword',
  async (password, { rejectWithValue }) => {
    const supabase = await supabaseClient()
    const { data, error } = await supabase.auth.updateUser({ password })
    if (error) return rejectWithValue(error.message)

    if (!data.user) return null
    return {
      id: data.user.id,
      email: data.user.email,
    }
  }
)

export const verifyEmailOtp = createAsyncThunk<
  User,
  { email: string; token: string }
>('auth/verifyEmailOtp', async ({ email, token }, { rejectWithValue }) => {
  const supabase = await supabaseClient()
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  })

  if (error || !data.user) {
    return rejectWithValue(error?.message || 'OTP verification failed')
  }

  const { id, email: userEmail } = data.user
  return {
    id,
    email: userEmail,
  }
})

export const logoutUser = createAsyncThunk<void>(
  'auth/logoutUser',
  async (_, { rejectWithValue }) => {
    const supabase = await supabaseClient()
    const { error } = await supabase.auth.signOut()
    if (error) return rejectWithValue(error.message)
  }
)

export const fetchSupabaseUser = createAsyncThunk<User | null>(
  'auth/fetchSupabaseUser',
  async () => {
    const supabase = await supabaseClient()
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession()

    if (sessionError || !sessionData.session?.user) return null

    const { id, email } = sessionData.session.user
    return {
      id,
      email,
    }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signUpWithOtp.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(signUpWithOtp.fulfilled, (state) => {
        state.isLoading = false
        state.isSuccess = true
      })
      .addCase(signUpWithOtp.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(signUpWithPassword.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(signUpWithPassword.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        if (action.payload.user) {
          state.user = action.payload.user
        }
      })
      .addCase(signUpWithPassword.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(signInWithPasswordOrOtp.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(
        signInWithPasswordOrOtp.fulfilled,
        (state, action: PayloadAction<User | null>) => {
          state.isLoading = false
          state.isSuccess = !!action.payload
          state.user = action.payload
        }
      )
      .addCase(signInWithPasswordOrOtp.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(requestPasswordReset.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(requestPasswordReset.fulfilled, (state) => {
        state.isLoading = false
        state.isSuccess = true
      })
      .addCase(requestPasswordReset.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(updatePassword.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(updatePassword.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        if (action.payload) {
          state.user = action.payload
        }
      })
      .addCase(updatePassword.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(verifyEmailOtp.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(
        verifyEmailOtp.fulfilled,
        (state, action: PayloadAction<User>) => {
          state.isLoading = false
          state.isSuccess = true
          state.user = action.payload
        }
      )
      .addCase(verifyEmailOtp.rejected, (state, action) => {
        state.isLoading = false
        state.isSuccess = false
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null
        state.isSuccess = false
        state.error = null
      })
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true
        state.isSuccess = false
        state.error = null
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.error = (action.payload as string) || action.error.message || null
      })
      .addCase(fetchSupabaseUser.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(
        fetchSupabaseUser.fulfilled,
        (state, action: PayloadAction<User | null>) => {
          state.isLoading = false
          state.user = action.payload
        }
      )
      .addCase(fetchSupabaseUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = (action.payload as string) || action.error.message || null
      })
  },
})

export const { clearAuthError } = authSlice.actions

export const selectCurrentUser = (state: RootState) => state.auth.user
export const selectAuthLoading = (state: RootState) => state.auth.isLoading
export const selectAuthSuccess = (state: RootState) => state.auth.isSuccess
export const selectAuthError = (state: RootState) => state.auth.error

export default authSlice.reducer
