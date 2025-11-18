import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import type { SignInInput, SignUpInput, AuthResponse } from '@/types/api'
import type { User } from '@/types'

// Query keys
export const authKeys = {
  user: ['auth', 'user'] as const,
}

// Get current user
export const useCurrentUser = () => {
  return useQuery({
    queryKey: authKeys.user,
    queryFn: async () => {
      const response = await api.get<User>('/users/me')
      return response
    },
    retry: false,
    staleTime: 1000 * 60 * 10, // 10 minutes
    enabled: !!localStorage.getItem('auth_token'),
  })
}

// Sign in mutation
export const useSignIn = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: SignInInput) => {
      const response = await api.post<AuthResponse>('/auth/login', credentials)
      if (response.token) {
        localStorage.setItem('auth_token', response.token)
      }
      return response
    },
    onSuccess: (data) => {
      if (data.user) {
        queryClient.setQueryData(authKeys.user, data.user)
      }
      toast.success('Signed in successfully!')
    },
    onError: (error: any) => {
      toast.error(`Sign in failed: ${error.message || 'Invalid credentials'}`)
    },
  })
}

// Sign up mutation
export const useSignUp = () => {
  return useMutation({
    mutationFn: async (credentials: SignUpInput) => {
      const response = await api.post<AuthResponse>('/auth/register', credentials)
      if (response.token) {
        localStorage.setItem('auth_token', response.token)
      }
      return response
    },
    onSuccess: () => {
      toast.success('Account created! Please check your email to verify your account.')
    },
    onError: (error: any) => {
      toast.error(`Sign up failed: ${error.message || 'Unable to create account'}`)
    },
  })
}

// Sign out mutation
export const useSignOut = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await api.post('/auth/logout', {})
      localStorage.removeItem('auth_token')
    },
    onSuccess: () => {
      queryClient.clear()
      toast.success('Signed out successfully!')
    },
    onError: (error: any) => {
      toast.error(`Sign out failed: ${error.message}`)
    },
  })
}

// Password reset mutation
export const usePasswordReset = () => {
  return useMutation({
    mutationFn: async (email: string) => {
      await api.post('/auth/forgot-password', { email })
    },
    onSuccess: () => {
      toast.success('Password reset email sent! Check your inbox.')
    },
    onError: (error: any) => {
      toast.error(`Password reset failed: ${error.message || 'Unable to send reset email'}`)
    },
  })
}
