// API response types

export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  limit: number
  total: number
}

export interface AuthResponse {
  user: {
    id: string
    email: string
    full_name?: string
    role: string
  }
  token: string
  refresh_token?: string
}

export interface SignInInput {
  email: string
  password: string
}

export interface SignUpInput {
  email: string
  password: string
  full_name: string
  company?: string
  role?: string
}

export interface CreateReelInput {
  title: string
  description: string
  machine_model?: string
  tooling?: string
  process_step?: string
  tags: string[]
  skill_level: 'beginner' | 'intermediate' | 'advanced'
  language: string
  customer_scope?: string
  auto_transcribe?: boolean
}

export interface UpdateReelInput {
  title?: string
  description?: string
  machine_model?: string
  tooling?: string
  process_step?: string
  tags?: string[]
  skill_level?: 'beginner' | 'intermediate' | 'advanced'
  status?: 'draft' | 'pending' | 'published' | 'archived'
  change_note?: string
}

export interface UpdateTranscriptInput {
  segments: TranscriptSegmentInput[]
  change_note?: string
}

export interface TranscriptSegmentInput {
  id?: string
  start_time: number
  end_time: number
  text: string
  words?: TranscriptWordInput[]
}

export interface TranscriptWordInput {
  word: string
  start_time: number
  end_time: number
  confidence?: number
}

export interface ReprocessVideoInput {
  output_formats: string[]
  quality_presets?: string[]
}

export interface UpdatePermissionsInput {
  visibility: 'tenant' | 'public' | 'internal'
  user_permissions?: Array<{
    user_id: string
    can_view: boolean
    can_edit: boolean
  }>
}
