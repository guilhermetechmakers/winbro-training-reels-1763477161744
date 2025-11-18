// Checkout API types
import type {
  SubscriptionPlan,
  PaymentMethod,
  PromoCode,
  InvoicePreview,
  CheckoutInput,
  CheckoutResponse,
} from '@/types/api'

// Simple fetch wrapper with error handling
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}${endpoint}`;
  
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Add auth token if available
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    } as HeadersInit;
  }

  const response = await fetch(url, config);

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    const error = await response.json().catch(() => ({ message: `API Error: ${response.status}` }));
    throw new Error(error.message || `API Error: ${response.status}`);
  }

  return response.json();
}

// API utilities
export const api = {
  get: <T>(endpoint: string) => apiRequest<T>(endpoint),
  post: <T>(endpoint: string, data: unknown) => 
    apiRequest<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  put: <T>(endpoint: string, data: unknown) => 
    apiRequest<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  patch: <T>(endpoint: string, data: unknown) =>
    apiRequest<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (endpoint: string) => 
    apiRequest(endpoint, { method: 'DELETE' }),
}

// Checkout API functions
export const checkoutApi = {
  // Get available subscription plans
  getPlans: () => api.get<SubscriptionPlan[]>('/checkout/plans'),
  
  // Get user's saved payment methods
  getPaymentMethods: () => api.get<PaymentMethod[]>('/checkout/payment-methods'),
  
  // Validate promo code
  validatePromoCode: (code: string, planId: string) =>
    api.post<PromoCode>('/checkout/validate-promo', { code, plan_id: planId }),
  
  // Get invoice preview
  getInvoicePreview: (planId: string, promoCode?: string) =>
    api.post<InvoicePreview>('/checkout/invoice-preview', {
      plan_id: planId,
      promo_code: promoCode,
    }),
  
  // Process checkout
  processCheckout: (data: CheckoutInput) =>
    api.post<CheckoutResponse>('/checkout/process', data),
  
  // Save payment method
  savePaymentMethod: (paymentData: {
    type: 'card'
    card_number: string
    expiry_month: number
    expiry_year: number
    cvv: string
    name: string
  }) => api.post<PaymentMethod>('/checkout/payment-methods', paymentData),
};
