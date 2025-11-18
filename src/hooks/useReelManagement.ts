import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import type { ReelVersion, ChangeHistory, ReprocessJob, ReelPermission } from '@/types'
import type { UpdateTranscriptInput, ReprocessVideoInput, UpdatePermissionsInput } from '@/types/api'
import { reelKeys } from './useReels'

// Get versions for a reel
export const useReelVersions = (reelId: string) => {
  return useQuery({
    queryKey: [...reelKeys.detail(reelId), 'versions'],
    queryFn: async () => {
      const response = await api.get<ReelVersion[]>(`/reels/${reelId}/versions`)
      return response
    },
    enabled: !!reelId,
  })
}

// Get change history for a reel
export const useReelChangeHistory = (reelId: string) => {
  return useQuery({
    queryKey: [...reelKeys.detail(reelId), 'change-history'],
    queryFn: async () => {
      const response = await api.get<ChangeHistory[]>(`/reels/${reelId}/change-history`)
      return response
    },
    enabled: !!reelId,
  })
}

// Revert to a previous version
export const useRevertVersion = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ reelId, versionId }: { reelId: string; versionId: string }) => {
      const response = await api.post<{ reel: any }>(`/reels/${reelId}/versions/${versionId}/revert`, {})
      return response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: reelKeys.detail(variables.reelId) })
      queryClient.invalidateQueries({ queryKey: [...reelKeys.detail(variables.reelId), 'versions'] })
      queryClient.invalidateQueries({ queryKey: [...reelKeys.detail(variables.reelId), 'change-history'] })
      toast.success('Reverted to previous version successfully!')
    },
    onError: (error: any) => {
      toast.error(`Failed to revert version: ${error.message || 'Unknown error'}`)
    },
  })
}

// Update transcript
export const useUpdateTranscript = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ reelId, transcript }: { reelId: string; transcript: UpdateTranscriptInput }) => {
      const response = await api.put(`/reels/${reelId}/transcript`, transcript)
      return response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: reelKeys.detail(variables.reelId) })
      queryClient.invalidateQueries({ queryKey: [...reelKeys.detail(variables.reelId), 'change-history'] })
      toast.success('Transcript updated successfully!')
    },
    onError: (error: any) => {
      toast.error(`Failed to update transcript: ${error.message || 'Unknown error'}`)
    },
  })
}

// Reprocess video
export const useReprocessVideo = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ reelId, options }: { reelId: string; options: ReprocessVideoInput }) => {
      const response = await api.post<ReprocessJob>(`/reels/${reelId}/reprocess`, options)
      return response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...reelKeys.detail(variables.reelId), 'reprocess'] })
      toast.success('Video reprocessing started!')
    },
    onError: (error: any) => {
      toast.error(`Failed to start reprocessing: ${error.message || 'Unknown error'}`)
    },
  })
}

// Get reprocess job status
export const useReprocessJob = (reelId: string, jobId?: string) => {
  return useQuery({
    queryKey: [...reelKeys.detail(reelId), 'reprocess', jobId],
    queryFn: async () => {
      const response = await api.get<ReprocessJob>(`/reels/${reelId}/reprocess/${jobId}`)
      return response
    },
    enabled: !!reelId && !!jobId,
    refetchInterval: (query) => {
      // Poll every 2 seconds if job is still processing
      const data = query.state.data
      return data?.status === 'processing' || data?.status === 'pending' ? 2000 : false
    },
  })
}

// Get permissions for a reel
export const useReelPermissions = (reelId: string) => {
  return useQuery({
    queryKey: [...reelKeys.detail(reelId), 'permissions'],
    queryFn: async () => {
      const response = await api.get<ReelPermission>(`/reels/${reelId}/permissions`)
      return response
    },
    enabled: !!reelId,
  })
}

// Update permissions
export const useUpdatePermissions = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ reelId, permissions }: { reelId: string; permissions: UpdatePermissionsInput }) => {
      const response = await api.put<ReelPermission>(`/reels/${reelId}/permissions`, permissions)
      return response
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...reelKeys.detail(variables.reelId), 'permissions'] })
      toast.success('Permissions updated successfully!')
    },
    onError: (error: any) => {
      toast.error(`Failed to update permissions: ${error.message || 'Unknown error'}`)
    },
  })
}
