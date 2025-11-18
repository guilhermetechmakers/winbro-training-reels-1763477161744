// Common types for the application

export interface User {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  role: 'admin' | 'trainer' | 'operator' | 'customer_admin'
  created_at: string
  updated_at: string
}

export interface Reel {
  id: string
  title: string
  description: string
  duration: number
  video_url: string
  thumbnail_url?: string
  machine_model?: string
  tooling?: string
  process_step?: string
  tags: string[]
  skill_level: 'beginner' | 'intermediate' | 'advanced'
  language: string
  status: 'draft' | 'pending' | 'published' | 'archived'
  customer_scope?: string
  uploader_id: string
  created_at: string
  updated_at: string
  transcript?: Transcript
}

export interface Transcript {
  id: string
  reel_id: string
  text: string
  segments: TranscriptSegment[]
  language: string
  confidence?: number
  version: number
  created_at: string
  updated_at: string
}

export interface TranscriptSegment {
  id: string
  start_time: number
  end_time: number
  text: string
  words?: TranscriptWord[]
  confidence?: number
}

export interface TranscriptWord {
  word: string
  start_time: number
  end_time: number
  confidence?: number
}

export interface Course {
  id: string
  title: string
  description: string
  target_roles: string[]
  prerequisites?: string[]
  estimated_time: number
  modules: CourseModule[]
  status: 'draft' | 'published' | 'archived'
  visibility: 'tenant' | 'public' | 'internal'
  enrollment_method: 'open' | 'invite' | 'assignment'
  expiration_date?: string
  created_at: string
  updated_at: string
}

export interface CourseModule {
  id: string
  course_id: string
  reel_id: string
  order: number
  quiz?: Quiz
}

export interface Quiz {
  id: string
  module_id: string
  questions: QuizQuestion[]
  time_limit?: number
  pass_threshold: number
  attempts_allowed?: number
}

export interface QuizQuestion {
  id: string
  question: string
  type: 'single' | 'multiple'
  options: QuizOption[]
  correct_answer_ids: string[]
  points: number
}

export interface QuizOption {
  id: string
  text: string
}

export interface QuizAttempt {
  id: string
  quiz_id: string
  user_id: string
  answers: QuizAnswer[]
  score: number
  passed: boolean
  started_at: string
  completed_at?: string
}

export interface QuizAnswer {
  question_id: string
  selected_option_ids: string[]
}

export interface Certificate {
  id: string
  course_id: string
  user_id: string
  issued_at: string
  verification_token: string
  pdf_url?: string
}

export interface Library {
  id: string
  name: string
  customer_id: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  user_id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  read: boolean
  created_at: string
}

export interface Subscription {
  id: string
  customer_id: string
  plan: 'basic' | 'professional' | 'enterprise'
  status: 'active' | 'canceled' | 'past_due'
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
}
