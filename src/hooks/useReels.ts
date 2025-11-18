import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import type { Reel } from '@/types'
import type { PaginatedResponse, CreateReelInput, UpdateReelInput } from '@/types/api'

// Query keys
export const reelKeys = {
  all: ['reels'] as const,
  lists: () => [...reelKeys.all, 'list'] as const,
  list: (filters?: string) => [...reelKeys.lists(), { filters }] as const,
  details: () => [...reelKeys.all, 'detail'] as const,
  detail: (id: string) => [...reelKeys.details(), id] as const,
}

// Get all reels
export const useReels = (filters?: Record<string, any>) => {
  return useQuery({
    queryKey: reelKeys.list(JSON.stringify(filters)),
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params.append(key, String(value))
        })
      }
      const queryString = params.toString()
      const response = await api.get<PaginatedResponse<Reel>>(
        `/reels${queryString ? `?${queryString}` : ''}`
      )
      return response
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  })
}

// Get reel by ID
export const useReel = (id: string) => {
  return useQuery({
    queryKey: reelKeys.detail(id),
    queryFn: async () => {
      const response = await api.get<Reel>(`/reels/${id}`)
      return response
    },
    enabled: !!id,
  })
}

// Create reel mutation
export const useCreateReel = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (reel: CreateReelInput) => {
      const response = await api.post<Reel>('/reels', reel)
      return response
    },
    onSuccess: (newReel) => {
      queryClient.invalidateQueries({ queryKey: reelKeys.lists() })
      queryClient.setQueryData(reelKeys.detail(newReel.id), newReel)
      toast.success('Reel created successfully!')
    },
    onError: (error: any) => {
      toast.error(`Failed to create reel: ${error.message || 'Unknown error'}`)
    },
  })
}

// Update reel mutation
export const useUpdateReel = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: UpdateReelInput }) => {
      const response = await api.put<Reel>(`/reels/${id}`, updates)
      return response
    },
    onSuccess: (updatedReel) => {
      queryClient.setQueryData(reelKeys.detail(updatedReel.id), updatedReel)
      queryClient.invalidateQueries({ queryKey: reelKeys.lists() })
      toast.success('Reel updated successfully!')
    },
    onError: (error: any) => {
      toast.error(`Failed to update reel: ${error.message || 'Unknown error'}`)
    },
  })
}

// Delete reel mutation
export const useDeleteReel = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/reels/${id}`)
    },
    onSuccess: (_, deletedId) => {
      queryClient.removeQueries({ queryKey: reelKeys.detail(deletedId) })
      queryClient.invalidateQueries({ queryKey: reelKeys.lists() })
      toast.success('Reel deleted successfully!')
    },
    onError: (error: any) => {
      toast.error(`Failed to delete reel: ${error.message || 'Unknown error'}`)
    },
  })
}
