import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Download, ArrowRight, FileText } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

export default function CheckoutSuccessPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const subscriptionId = searchParams.get('subscriptionId')
  const invoiceId = searchParams.get('invoiceId')

  useEffect(() => {
    // Scroll to top on mount
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-success/10 mb-6">
            <CheckCircle2 className="h-12 w-12 text-success" />
          </div>
          <h1 className="text-4xl font-bold mb-4">Payment Successful!</h1>
          <p className="text-lg text-muted-foreground">
            Your subscription has been activated successfully
          </p>
        </div>

        <Card className="animate-fade-in-up mb-6">
          <CardHeader>
            <CardTitle>What's Next?</CardTitle>
            <CardDescription>
              Your subscription is now active. Here's what you can do next:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-semibold">1</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Access Your Dashboard</h3>
                <p className="text-sm text-muted-foreground">
                  Start exploring your new subscription features and manage your account
                </p>
              </div>
            </div>

            <Separator />

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-semibold">2</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Configure Your Organization</h3>
                <p className="text-sm text-muted-foreground">
                  Set up your organization settings, invite team members, and customize your workspace
                </p>
              </div>
            </div>

            <Separator />

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-semibold">3</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Start Creating Content</h3>
                <p className="text-sm text-muted-foreground">
                  Upload your first training reel or explore the content library
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {subscriptionId && invoiceId && (
          <Card className="animate-fade-in-up mb-6">
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Order Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subscription ID</span>
                <span className="font-mono text-sm">{subscriptionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Invoice ID</span>
                <span className="font-mono text-sm">{invoiceId}</span>
              </div>
              <Separator />
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  // In a real app, this would download the invoice PDF
                  window.open(`/invoices/${invoiceId}`, '_blank')
                }}
              >
                <Download className="h-4 w-4 mr-2" />
                Download Invoice
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="sm:w-auto"
          >
            Go to Dashboard
          </Button>
          <Button
            onClick={() => navigate('/library')}
            className="sm:w-auto"
          >
            Explore Library
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Need help?{' '}
            <a href="/help" className="text-primary hover:underline">
              Contact Support
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
