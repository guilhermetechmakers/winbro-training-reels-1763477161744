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

// Checkout & Payment Types
export interface SubscriptionPlan {
  id: string
  name: string
  description: string
  price: number
  currency: string
  billing_cycle: 'monthly' | 'yearly'
  features: string[]
  max_users?: number
  max_storage_gb?: number
  max_reels?: number
}

export interface BillingDetails {
  company_name: string
  billing_address: {
    line1: string
    line2?: string
    city: string
    state: string
    postal_code: string
    country: string
  }
  tax_id?: string
}

export interface PaymentMethod {
  id: string
  type: 'card' | 'bank_account'
  last4?: string
  brand?: string
  expiry_month?: number
  expiry_year?: number
  is_default: boolean
}

export interface PromoCode {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  valid: boolean
  message?: string
}

export interface InvoicePreview {
  subtotal: number
  discount: number
  tax: number
  total: number
  currency: string
  billing_cycle: string
  next_billing_date?: string
}

export interface CheckoutInput {
  plan_id: string
  billing_details: BillingDetails
  payment_method_id?: string
  promo_code?: string
  terms_accepted: boolean
}

export interface CheckoutResponse {
  subscription_id: string
  invoice_id: string
  invoice_url: string
  success: boolean
  message: string
}
