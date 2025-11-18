import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import {
  CreditCard,
  Building2,
  Tag,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  FileText,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  useSubscriptionPlans,
  usePaymentMethods,
  useValidatePromoCode,
  useInvoicePreview,
  useProcessCheckout,
} from '@/hooks/useCheckout'

// Form validation schemas
const billingDetailsSchema = z.object({
  company_name: z.string().min(1, 'Company name is required'),
  address_line1: z.string().min(1, 'Address is required'),
  address_line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  postal_code: z.string().min(1, 'Postal code is required'),
  country: z.string().min(1, 'Country is required'),
  tax_id: z.string().optional(),
})

const paymentFormSchema = z.object({
  card_number: z.string().min(16, 'Card number must be 16 digits').max(19),
  expiry_month: z.string().min(1, 'Month is required'),
  expiry_year: z.string().min(1, 'Year is required'),
  cvv: z.string().min(3, 'CVV is required').max(4),
  cardholder_name: z.string().min(1, 'Cardholder name is required'),
})

type BillingFormData = z.infer<typeof billingDetailsSchema>
type PaymentFormData = z.infer<typeof paymentFormSchema>

export default function CheckoutPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const planIdParam = searchParams.get('planId')

  // State
  const [selectedPlanId, setSelectedPlanId] = useState<string>(planIdParam || '')
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('new')
  const [promoCode, setPromoCode] = useState('')
  const [validatedPromo, setValidatedPromo] = useState<{ code: string; discount: number } | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)

  // Queries
  const { data: plans, isLoading: plansLoading } = useSubscriptionPlans()
  const { data: paymentMethods } = usePaymentMethods()
  const validatePromoMutation = useValidatePromoCode()
  const { data: invoicePreview, isLoading: invoiceLoading } = useInvoicePreview(
    selectedPlanId,
    validatedPromo?.code,
    !!selectedPlanId
  )
  const checkoutMutation = useProcessCheckout()

  // Forms
  const billingForm = useForm<BillingFormData>({
    resolver: zodResolver(billingDetailsSchema),
    defaultValues: {
      company_name: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'US',
      tax_id: '',
    },
  })

  const paymentForm = useForm<PaymentFormData>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      card_number: '',
      expiry_month: '',
      expiry_year: '',
      cvv: '',
      cardholder_name: '',
    },
  })

  // Set default plan if available
  useEffect(() => {
    if (plans && plans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(plans[0].id)
    }
  }, [plans, selectedPlanId])

  const selectedPlan = plans?.find((p) => p.id === selectedPlanId)

  // Handle promo code validation
  const handlePromoCodeSubmit = async () => {
    if (!promoCode.trim() || !selectedPlanId) return

    try {
      const result = await validatePromoMutation.mutateAsync({
        code: promoCode.trim(),
        planId: selectedPlanId,
      })
      if (result.valid) {
        setValidatedPromo({
          code: result.code,
          discount: result.discount_value,
        })
      } else {
        setValidatedPromo(null)
      }
    } catch (error) {
      setValidatedPromo(null)
    }
  }

  // Handle checkout submission
  const handleCheckout = async () => {
    if (!selectedPlanId || !termsAccepted) {
      toast.error('Please accept the terms and conditions')
      return
    }

    const billingData = billingForm.getValues()
    const isValidBilling = await billingForm.trigger()

    if (!isValidBilling) {
      toast.error('Please fill in all required billing details')
      return
    }

    // If using new payment method, validate payment form
    if (selectedPaymentMethod === 'new') {
      const isValidPayment = await paymentForm.trigger()
      if (!isValidPayment) {
        toast.error('Please fill in all payment details')
        return
      }
    }

    try {
      const checkoutData = {
        plan_id: selectedPlanId,
        billing_details: {
          company_name: billingData.company_name,
          billing_address: {
            line1: billingData.address_line1,
            line2: billingData.address_line2 || undefined,
            city: billingData.city,
            state: billingData.state,
            postal_code: billingData.postal_code,
            country: billingData.country,
          },
          tax_id: billingData.tax_id || undefined,
        },
        payment_method_id: selectedPaymentMethod !== 'new' ? selectedPaymentMethod : undefined,
        promo_code: validatedPromo?.code,
        terms_accepted: termsAccepted,
      }

      const result = await checkoutMutation.mutateAsync(checkoutData)
      
      // Navigate to success page
      navigate(`/checkout/success?subscriptionId=${result.subscription_id}&invoiceId=${result.invoice_id}`)
    } catch (error) {
      // Error handled by mutation
    }
  }

  const formatCurrency = (amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount)
  }

  const formatCardNumber = (value: string) => {
    const cleaned = value.replace(/\s/g, '')
    const match = cleaned.match(/.{1,4}/g)
    return match ? match.join(' ') : cleaned
  }

  if (plansLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-4xl font-bold mb-2">Checkout</h1>
          <p className="text-muted-foreground">
            Complete your subscription purchase
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Plan Selector */}
            <Card className="animate-fade-in">
              <CardHeader>
                <CardTitle>Select Plan</CardTitle>
                <CardDescription>Choose your subscription plan</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {plans?.map((plan) => (
                    <button
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`p-4 rounded-lg border-2 transition-all duration-200 text-left ${
                        selectedPlanId === plan.id
                          ? 'border-primary bg-primary/5 shadow-md scale-[1.02]'
                          : 'border-border hover:border-primary/50 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-lg">{plan.name}</h3>
                        {selectedPlanId === plan.id && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {plan.description}
                      </p>
                      <div className="text-2xl font-bold mb-3">
                        {formatCurrency(plan.price)}
                        <span className="text-sm font-normal text-muted-foreground">
                          /{plan.billing_cycle === 'monthly' ? 'mo' : 'yr'}
                        </span>
                      </div>
                      <ul className="space-y-1 text-sm">
                        {plan.features.slice(0, 3).map((feature, idx) => (
                          <li key={idx} className="flex items-center">
                            <CheckCircle2 className="h-4 w-4 text-success mr-2" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Billing Details */}
            <Card className="animate-fade-in">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="h-5 w-5 mr-2" />
                  Billing Details
                </CardTitle>
                <CardDescription>Company and billing information</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4">
                  <div>
                    <Label htmlFor="company_name">Company Name *</Label>
                    <Input
                      id="company_name"
                      {...billingForm.register('company_name')}
                      className="mt-1"
                    />
                    {billingForm.formState.errors.company_name && (
                      <p className="text-sm text-destructive mt-1">
                        {billingForm.formState.errors.company_name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="address_line1">Address Line 1 *</Label>
                    <Input
                      id="address_line1"
                      {...billingForm.register('address_line1')}
                      className="mt-1"
                    />
                    {billingForm.formState.errors.address_line1 && (
                      <p className="text-sm text-destructive mt-1">
                        {billingForm.formState.errors.address_line1.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="address_line2">Address Line 2</Label>
                    <Input
                      id="address_line2"
                      {...billingForm.register('address_line2')}
                      className="mt-1"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        {...billingForm.register('city')}
                        className="mt-1"
                      />
                      {billingForm.formState.errors.city && (
                        <p className="text-sm text-destructive mt-1">
                          {billingForm.formState.errors.city.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="state">State *</Label>
                      <Input
                        id="state"
                        {...billingForm.register('state')}
                        className="mt-1"
                      />
                      {billingForm.formState.errors.state && (
                        <p className="text-sm text-destructive mt-1">
                          {billingForm.formState.errors.state.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="postal_code">Postal Code *</Label>
                      <Input
                        id="postal_code"
                        {...billingForm.register('postal_code')}
                        className="mt-1"
                      />
                      {billingForm.formState.errors.postal_code && (
                        <p className="text-sm text-destructive mt-1">
                          {billingForm.formState.errors.postal_code.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="country">Country *</Label>
                      <Select
                        value={billingForm.watch('country')}
                        onValueChange={(value) => billingForm.setValue('country', value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="US">United States</SelectItem>
                          <SelectItem value="CA">Canada</SelectItem>
                          <SelectItem value="GB">United Kingdom</SelectItem>
                          <SelectItem value="AU">Australia</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="tax_id">Tax ID (Optional)</Label>
                    <Input
                      id="tax_id"
                      {...billingForm.register('tax_id')}
                      className="mt-1"
                      placeholder="EIN, VAT, etc."
                    />
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Payment Method */}
            <Card className="animate-fade-in">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="h-5 w-5 mr-2" />
                  Payment Method
                </CardTitle>
                <CardDescription>Select or add a payment method</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {paymentMethods && paymentMethods.length > 0 && (
                    <div className="space-y-2">
                      {paymentMethods.map((method) => (
                        <button
                          key={method.id}
                          onClick={() => setSelectedPaymentMethod(method.id)}
                          className={`w-full p-4 rounded-lg border-2 transition-all duration-200 text-left ${
                            selectedPaymentMethod === method.id
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <CreditCard className="h-5 w-5 mr-3" />
                              <div>
                                <p className="font-medium">
                                  {method.brand} •••• {method.last4}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Expires {method.expiry_month}/{method.expiry_year}
                                </p>
                              </div>
                            </div>
                              {selectedPaymentMethod === method.id && (
                                <CheckCircle2 className="h-5 w-5 text-primary" />
                              )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center">
                    <Separator className="flex-1" />
                    <span className="px-4 text-sm text-muted-foreground">OR</span>
                    <Separator className="flex-1" />
                  </div>

                  <button
                    onClick={() => {
                      setSelectedPaymentMethod('new')
                      setShowPaymentModal(true)
                    }}
                    className={`w-full p-4 rounded-lg border-2 transition-all duration-200 text-left ${
                      selectedPaymentMethod === 'new'
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <CreditCard className="h-5 w-5 mr-3" />
                        <span className="font-medium">Add New Payment Method</span>
                      </div>
                      {selectedPaymentMethod === 'new' && (
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      )}
                    </div>
                  </button>

                  {/* Payment Form Modal */}
                  <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Add Payment Method</DialogTitle>
                        <DialogDescription>
                          Enter your card details securely
                        </DialogDescription>
                      </DialogHeader>
                      <form
                        onSubmit={paymentForm.handleSubmit(async () => {
                          // In a real app, this would integrate with Stripe Elements
                          toast.success('Payment method added (demo)')
                          setShowPaymentModal(false)
                        })}
                        className="space-y-4"
                      >
                        <div>
                          <Label htmlFor="card_number">Card Number</Label>
                          <Input
                            id="card_number"
                            placeholder="1234 5678 9012 3456"
                            maxLength={19}
                            {...paymentForm.register('card_number', {
                              onChange: (e) => {
                                const formatted = formatCardNumber(e.target.value)
                                paymentForm.setValue('card_number', formatted)
                              },
                            })}
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label htmlFor="cardholder_name">Cardholder Name</Label>
                          <Input
                            id="cardholder_name"
                            {...paymentForm.register('cardholder_name')}
                            className="mt-1"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label htmlFor="expiry_month">Month</Label>
                            <Select
                              value={paymentForm.watch('expiry_month')}
                              onValueChange={(value) =>
                                paymentForm.setValue('expiry_month', value)
                              }
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="MM" />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                                  <SelectItem key={month} value={month.toString().padStart(2, '0')}>
                                    {month.toString().padStart(2, '0')}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label htmlFor="expiry_year">Year</Label>
                            <Select
                              value={paymentForm.watch('expiry_year')}
                              onValueChange={(value) =>
                                paymentForm.setValue('expiry_year', value)
                              }
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="YYYY" />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i).map((year) => (
                                  <SelectItem key={year} value={year.toString()}>
                                    {year}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label htmlFor="cvv">CVV</Label>
                            <Input
                              id="cvv"
                              type="password"
                              maxLength={4}
                              {...paymentForm.register('cvv')}
                              className="mt-1"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-4">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowPaymentModal(false)}
                          >
                            Cancel
                          </Button>
                          <Button type="submit">Add Card</Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-6">
              {/* Plan Summary */}
              {selectedPlan && (
                <Card className="animate-fade-in">
                  <CardHeader>
                    <CardTitle>Order Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-semibold">{selectedPlan.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {selectedPlan.billing_cycle === 'monthly' ? 'Monthly' : 'Yearly'} billing
                          </p>
                        </div>
                        <p className="font-semibold">
                          {formatCurrency(selectedPlan.price, selectedPlan.currency)}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    {/* Promo Code */}
                    <div>
                      <Label htmlFor="promo_code" className="flex items-center mb-2">
                        <Tag className="h-4 w-4 mr-2" />
                        Promo Code
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          id="promo_code"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          placeholder="Enter code"
                          className="flex-1"
                          disabled={validatePromoMutation.isPending}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handlePromoCodeSubmit}
                          disabled={!promoCode.trim() || validatePromoMutation.isPending}
                        >
                          {validatePromoMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            'Apply'
                          )}
                        </Button>
                      </div>
                      {validatedPromo && (
                        <Badge variant="outline" className="mt-2 bg-success/10 text-success border-success/20">
                          Code applied: {validatedPromo.discount}% off
                        </Badge>
                      )}
                    </div>

                    <Separator />

                    {/* Invoice Preview */}
                    {invoicePreview && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Subtotal</span>
                          <span>{formatCurrency(invoicePreview.subtotal, invoicePreview.currency)}</span>
                        </div>
                        {invoicePreview.discount > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Discount</span>
                            <span className="text-success">
                              -{formatCurrency(invoicePreview.discount, invoicePreview.currency)}
                            </span>
                          </div>
                        )}
                        {invoicePreview.tax > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Tax</span>
                            <span>{formatCurrency(invoicePreview.tax, invoicePreview.currency)}</span>
                          </div>
                        )}
                        <Separator />
                        <div className="flex justify-between font-semibold text-lg">
                          <span>Total</span>
                          <span>{formatCurrency(invoicePreview.total, invoicePreview.currency)}</span>
                        </div>
                        {invoicePreview.next_billing_date && (
                          <p className="text-xs text-muted-foreground">
                            Next billing: {new Date(invoicePreview.next_billing_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Terms Checkbox */}
                    <div className="flex items-start space-x-2 pt-4">
                      <Checkbox
                        id="terms"
                        checked={termsAccepted}
                        onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                        className="mt-1"
                      />
                      <Label
                        htmlFor="terms"
                        className="text-sm leading-relaxed cursor-pointer"
                      >
                        I agree to the{' '}
                        <a href="/terms" className="text-primary hover:underline">
                          Terms of Service
                        </a>{' '}
                        and{' '}
                        <a href="/privacy" className="text-primary hover:underline">
                          Privacy Policy
                        </a>
                      </Label>
                    </div>

                    {/* Complete Purchase Button */}
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handleCheckout}
                      disabled={
                        !selectedPlanId ||
                        !termsAccepted ||
                        checkoutMutation.isPending ||
                        invoiceLoading
                      }
                    >
                      {checkoutMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4 mr-2" />
                          Complete Purchase
                        </>
                      )}
                    </Button>

                    <p className="text-xs text-center text-muted-foreground">
                      Your payment is secure and encrypted
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
