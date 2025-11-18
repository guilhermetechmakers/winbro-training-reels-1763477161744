import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { checkoutApi } from '@/lib/api'
import type {
  CheckoutInput,
  CheckoutResponse,
} from '@/types/api'

// Query keys
export const checkoutKeys = {
  all: ['checkout'] as const,
  plans: () => [...checkoutKeys.all, 'plans'] as const,
  paymentMethods: () => [...checkoutKeys.all, 'payment-methods'] as const,
  invoicePreview: (planId: string, promoCode?: string) =>
    [...checkoutKeys.all, 'invoice-preview', planId, promoCode] as const,
}

// Get subscription plans
export function useSubscriptionPlans() {
  return useQuery({
    queryKey: checkoutKeys.plans(),
    queryFn: () => checkoutApi.getPlans(),
    staleTime: 1000 * 60 * 10, // 10 minutes
  })
}

// Get payment methods
export function usePaymentMethods() {
  return useQuery({
    queryKey: checkoutKeys.paymentMethods(),
    queryFn: () => checkoutApi.getPaymentMethods(),
  })
}

// Validate promo code
export function useValidatePromoCode() {
  return useMutation({
    mutationFn: ({ code, planId }: { code: string; planId: string }) =>
      checkoutApi.validatePromoCode(code, planId),
    onSuccess: (data) => {
      if (data.valid) {
        toast.success('Promo code applied successfully')
      } else {
        toast.error(data.message || 'Invalid promo code')
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to validate promo code')
    },
  })
}

// Get invoice preview
export function useInvoicePreview(planId: string, promoCode?: string, enabled = true) {
  return useQuery({
    queryKey: checkoutKeys.invoicePreview(planId, promoCode),
    queryFn: () => checkoutApi.getInvoicePreview(planId, promoCode),
    enabled: enabled && !!planId,
  })
}

// Process checkout
export function useProcessCheckout() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data: CheckoutInput) => checkoutApi.processCheckout(data),
    onSuccess: (data: CheckoutResponse) => {
      queryClient.invalidateQueries({ queryKey: checkoutKeys.all })
      toast.success(data.message || 'Subscription activated successfully!')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to process checkout')
    },
  })
}

// Save payment method
export function useSavePaymentMethod() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (paymentData: {
      type: 'card'
      card_number: string
      expiry_month: number
      expiry_year: number
      cvv: string
      name: string
    }) => checkoutApi.savePaymentMethod(paymentData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: checkoutKeys.paymentMethods() })
      toast.success('Payment method saved successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to save payment method')
    },
  })
}
