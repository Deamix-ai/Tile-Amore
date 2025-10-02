// Advanced payment processing system with multiple providers
import type { CartSummary } from './cart';

export interface PaymentProvider {
  id: string;
  name: string;
  displayName: string;
  type: 'card' | 'digital_wallet' | 'bnpl' | 'bank_transfer';
  icon: string;
  supportedCurrencies: string[];
  minAmount?: number;
  maxAmount?: number;
  processingFee?: number;
  active: boolean;
  testMode: boolean;
  config: Record<string, any>;
}

export interface PaymentMethod {
  id: string;
  providerId: string;
  type: 'card' | 'paypal' | 'apple_pay' | 'google_pay' | 'klarna' | 'clearpay' | 'bank_transfer';
  displayName: string;
  icon: string;
  description?: string;
  installments?: {
    available: boolean;
    options: Array<{
      count: number;
      fee: number;
      description: string;
    }>;
  };
  verification?: {
    required: boolean;
    methods: string[];
  };
}

export interface PaymentRequest {
  id: string;
  amount: number;
  currency: string;
  description: string;
  orderId: string;
  customerId?: string;
  paymentMethodId: string;
  billingAddress: Address;
  shippingAddress?: Address;
  items: PaymentItem[];
  metadata?: Record<string, any>;
  returnUrl?: string;
  webhookUrl?: string;
}

export interface Address {
  firstName: string;
  lastName: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  county?: string;
  postcode: string;
  country: string;
  phone?: string;
}

export interface PaymentItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category?: string;
  brand?: string;
  sku?: string;
}

export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  paymentIntentId?: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled' | 'requires_action';
  amount: number;
  currency: string;
  paymentMethod?: {
    type: string;
    last4?: string;
    brand?: string;
    expiryMonth?: number;
    expiryYear?: number;
  };
  fees?: {
    processing: number;
    gateway: number;
    total: number;
  };
  nextAction?: {
    type: 'redirect' | '3ds_challenge' | 'verification';
    url?: string;
    data?: Record<string, any>;
  };
  error?: {
    code: string;
    message: string;
    type: 'card_error' | 'validation_error' | 'api_error' | 'rate_limit_error';
    param?: string;
    declineCode?: string;
  };
  metadata?: Record<string, any>;
  receiptUrl?: string;
  refundable: boolean;
  created: number;
}

export interface RefundRequest {
  transactionId: string;
  amount?: number; // partial refund if specified
  reason: string;
  metadata?: Record<string, any>;
}

export interface RefundResult {
  success: boolean;
  refundId?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'cancelled';
  reason: string;
  created: number;
  expectedAvailability?: number; // timestamp when funds will be available
  error?: {
    code: string;
    message: string;
    type: string;
  };
}

class PaymentProcessor {
  private providers: Map<string, PaymentProvider> = new Map();
  private activeProvider: PaymentProvider | null = null;
  private testMode: boolean = true;

  constructor() {
    this.initializeProviders();
    this.selectProvider();
  }

  private initializeProviders() {
    // Validate required environment variables
    const stripePublishableKey = import.meta.env.STRIPE_PUBLISHABLE_KEY;
    const stripeSecretKey = import.meta.env.STRIPE_SECRET_KEY;
    const stripeWebhookSecret = import.meta.env.STRIPE_WEBHOOK_SECRET;
    
    const paypalClientId = import.meta.env.PAYPAL_CLIENT_ID;
    const paypalClientSecret = import.meta.env.PAYPAL_CLIENT_SECRET;

    // Stripe configuration with validation
    const stripeProvider: PaymentProvider = {
      id: 'stripe',
      name: 'Stripe',
      displayName: 'Credit/Debit Card via Stripe',
      type: 'card',
      icon: '💳',
      supportedCurrencies: ['GBP', 'USD', 'EUR'],
      processingFee: 0.014, // 1.4% + 20p for UK
      active: !!(stripePublishableKey && stripeSecretKey),
      testMode: stripePublishableKey?.includes('pk_test_') || false,
      config: {
        publishableKey: stripePublishableKey || '',
        secretKey: stripeSecretKey || '',
        webhookSecret: stripeWebhookSecret || ''
      }
    };

    // Validate Stripe configuration
    if (!stripePublishableKey || !stripeSecretKey) {
      console.warn('⚠️ Stripe credentials missing. Card payments will be disabled.');
      stripeProvider.active = false;
    }

    // PayPal configuration with validation
    const paypalProvider: PaymentProvider = {
      id: 'paypal',
      name: 'PayPal',
      displayName: 'PayPal',
      type: 'digital_wallet',
      icon: '🅿️',
      supportedCurrencies: ['GBP', 'USD', 'EUR'],
      processingFee: 0.034, // 3.4% + 20p for UK
      active: !!(paypalClientId && paypalClientSecret),
      testMode: paypalClientId?.includes('sb_') || false,
      config: {
        clientId: paypalClientId || '',
        clientSecret: paypalClientSecret || '',
        environment: paypalClientId?.includes('sb_') ? 'sandbox' : 'production'
      }
    };

    // Validate PayPal configuration
    if (!paypalClientId || !paypalClientSecret) {
      console.warn('⚠️ PayPal credentials missing. PayPal payments will be disabled.');
      paypalProvider.active = false;
    }

    // Klarna configuration
    const klarnaProvider: PaymentProvider = {
      id: 'klarna',
      name: 'Klarna',
      displayName: 'Buy Now, Pay Later with Klarna',
      type: 'bnpl',
      icon: '🔷',
      supportedCurrencies: ['GBP', 'USD', 'EUR'],
      minAmount: 1000, // £10 minimum
      maxAmount: 500000, // £5000 maximum
      active: true,
      testMode: this.testMode,
      config: {
        username: this.testMode ? 'test_username' : 'live_username',
        password: this.testMode ? 'test_password' : 'live_password',
        apiUrl: this.testMode 
          ? 'https://api.playground.klarna.com' 
          : 'https://api.klarna.com'
      }
    };

    // Apple Pay configuration
    const applePayProvider: PaymentProvider = {
      id: 'apple_pay',
      name: 'Apple Pay',
      displayName: 'Apple Pay',
      type: 'digital_wallet',
      icon: '🍎',
      supportedCurrencies: ['GBP', 'USD', 'EUR'],
      active: true,
      testMode: this.testMode,
      config: {
        merchantId: 'merchant.com.tileamore',
        merchantName: 'Tile Amore',
        countryCode: 'GB',
        currencyCode: 'GBP'
      }
    };

    // Google Pay configuration
    const googlePayProvider: PaymentProvider = {
      id: 'google_pay',
      name: 'Google Pay',
      displayName: 'Google Pay',
      type: 'digital_wallet',
      icon: '🌐',
      supportedCurrencies: ['GBP', 'USD', 'EUR'],
      active: true,
      testMode: this.testMode,
      config: {
        environment: this.testMode ? 'TEST' : 'PRODUCTION',
        merchantId: 'your_merchant_id',
        merchantName: 'Tile Amore'
      }
    };

    this.providers.set('stripe', stripeProvider);
    this.providers.set('paypal', paypalProvider);
    this.providers.set('klarna', klarnaProvider);
    this.providers.set('apple_pay', applePayProvider);
    this.providers.set('google_pay', googlePayProvider);
  }

  private selectProvider() {
    // Select primary provider (Stripe for cards)
    this.activeProvider = this.providers.get('stripe') || null;
  }

  public getAvailablePaymentMethods(amount: number, currency: string = 'GBP'): PaymentMethod[] {
    const methods: PaymentMethod[] = [];

    // Credit/Debit Cards via Stripe
    if (this.providers.get('stripe')?.active) {
      methods.push({
        id: 'stripe_card',
        providerId: 'stripe',
        type: 'card',
        displayName: 'Credit or Debit Card',
        icon: '💳',
        description: 'Visa, Mastercard, American Express'
      });
    }

    // PayPal
    if (this.providers.get('paypal')?.active) {
      methods.push({
        id: 'paypal',
        providerId: 'paypal',
        type: 'paypal',
        displayName: 'PayPal',
        icon: '🅿️',
        description: 'Pay with your PayPal account'
      });
    }

    // Apple Pay (if supported)
    if (this.providers.get('apple_pay')?.active && this.isApplePaySupported()) {
      methods.push({
        id: 'apple_pay',
        providerId: 'apple_pay',
        type: 'apple_pay',
        displayName: 'Apple Pay',
        icon: '🍎',
        description: 'Pay with Touch ID or Face ID'
      });
    }

    // Google Pay (if supported)
    if (this.providers.get('google_pay')?.active && this.isGooglePaySupported()) {
      methods.push({
        id: 'google_pay',
        providerId: 'google_pay',
        type: 'google_pay',
        displayName: 'Google Pay',
        icon: '🌐',
        description: 'Pay with Google Pay'
      });
    }

    // Klarna (if amount is within limits)
    const klarna = this.providers.get('klarna');
    if (klarna?.active && amount >= (klarna.minAmount || 0) && amount <= (klarna.maxAmount || Infinity)) {
      methods.push({
        id: 'klarna',
        providerId: 'klarna',
        type: 'klarna',
        displayName: 'Pay in 3 with Klarna',
        icon: '🔷',
        description: '3 interest-free payments',
        installments: {
          available: true,
          options: [
            {
              count: 3,
              fee: 0,
              description: '3 equal payments, no interest'
            }
          ]
        }
      });
    }

    return methods;
  }

  private isApplePaySupported(): boolean {
    if (typeof window === 'undefined') return false;
    
    return (
      'ApplePaySession' in window &&
      (window as any).ApplePaySession?.canMakePayments?.() &&
      /iPad|iPhone|iPod/.test(navigator.userAgent)
    );
  }

  private isGooglePaySupported(): boolean {
    if (typeof window === 'undefined') return false;
    
    return !!/Android/.test(navigator.userAgent) || /Chrome/.test(navigator.userAgent);
  }

  public async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    try {
      const provider = this.providers.get(request.paymentMethodId.split('_')[0]);
      if (!provider) {
        throw new Error(`Payment provider not found: ${request.paymentMethodId}`);
      }

      // Route to appropriate payment processor
      switch (provider.id) {
        case 'stripe':
          return this.processStripePayment(request);
        case 'paypal':
          return this.processPayPalPayment(request);
        case 'klarna':
          return this.processKlarnaPayment(request);
        case 'apple_pay':
          return this.processApplePayPayment(request);
        case 'google_pay':
          return this.processGooglePayPayment(request);
        default:
          throw new Error(`Unsupported payment provider: ${provider.id}`);
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      return {
        success: false,
        status: 'failed',
        amount: request.amount,
        currency: request.currency,
        error: {
          code: 'processing_error',
          message: error instanceof Error ? error.message : 'Payment processing failed',
          type: 'api_error'
        },
        refundable: false,
        created: Date.now()
      };
    }
  }

  private async processStripePayment(request: PaymentRequest): Promise<PaymentResult> {
    // Simulate Stripe processing
    return new Promise((resolve) => {
      setTimeout(() => {
        const success = Math.random() > 0.1; // 90% success rate
        
        if (success) {
          resolve({
            success: true,
            transactionId: `pi_${Math.random().toString(36).substr(2, 24)}`,
            paymentIntentId: `pi_${Math.random().toString(36).substr(2, 24)}`,
            status: 'succeeded',
            amount: request.amount,
            currency: request.currency,
            paymentMethod: {
              type: 'card',
              last4: '4242',
              brand: 'visa',
              expiryMonth: 12,
              expiryYear: 2025
            },
            fees: {
              processing: Math.round(request.amount * 0.014 + 20),
              gateway: 0,
              total: Math.round(request.amount * 0.014 + 20)
            },
            receiptUrl: `https://dashboard.stripe.com/receipts/${Math.random().toString(36)}`,
            refundable: true,
            created: Date.now()
          });
        } else {
          resolve({
            success: false,
            status: 'failed',
            amount: request.amount,
            currency: request.currency,
            error: {
              code: 'card_declined',
              message: 'Your card was declined.',
              type: 'card_error',
              declineCode: 'generic_decline'
            },
            refundable: false,
            created: Date.now()
          });
        }
      }, 2000);
    });
  }

  private async processPayPalPayment(request: PaymentRequest): Promise<PaymentResult> {
    // Simulate PayPal processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `PAYID-${Math.random().toString(36).substr(2, 16).toUpperCase()}`,
          status: 'succeeded',
          amount: request.amount,
          currency: request.currency,
          paymentMethod: {
            type: 'paypal'
          },
          fees: {
            processing: Math.round(request.amount * 0.034 + 20),
            gateway: 0,
            total: Math.round(request.amount * 0.034 + 20)
          },
          refundable: true,
          created: Date.now()
        });
      }, 1500);
    });
  }

  private async processKlarnaPayment(request: PaymentRequest): Promise<PaymentResult> {
    // Simulate Klarna processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `klarna_${Math.random().toString(36).substr(2, 16)}`,
          status: 'succeeded',
          amount: request.amount,
          currency: request.currency,
          paymentMethod: {
            type: 'klarna'
          },
          fees: {
            processing: 0, // Klarna charges merchants, not customers
            gateway: 0,
            total: 0
          },
          metadata: {
            installments: 3,
            firstPayment: Math.round(request.amount / 3),
            remainingPayments: 2
          },
          refundable: true,
          created: Date.now()
        });
      }, 1000);
    });
  }

  private async processApplePayPayment(request: PaymentRequest): Promise<PaymentResult> {
    // Simulate Apple Pay processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `applepay_${Math.random().toString(36).substr(2, 16)}`,
          status: 'succeeded',
          amount: request.amount,
          currency: request.currency,
          paymentMethod: {
            type: 'apple_pay',
            last4: '4242',
            brand: 'visa'
          },
          fees: {
            processing: Math.round(request.amount * 0.014 + 20),
            gateway: 0,
            total: Math.round(request.amount * 0.014 + 20)
          },
          refundable: true,
          created: Date.now()
        });
      }, 800);
    });
  }

  private async processGooglePayPayment(request: PaymentRequest): Promise<PaymentResult> {
    // Simulate Google Pay processing
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          transactionId: `googlepay_${Math.random().toString(36).substr(2, 16)}`,
          status: 'succeeded',
          amount: request.amount,
          currency: request.currency,
          paymentMethod: {
            type: 'google_pay',
            last4: '4242',
            brand: 'visa'
          },
          fees: {
            processing: Math.round(request.amount * 0.014 + 20),
            gateway: 0,
            total: Math.round(request.amount * 0.014 + 20)
          },
          refundable: true,
          created: Date.now()
        });
      }, 800);
    });
  }

  public async refundPayment(request: RefundRequest): Promise<RefundResult> {
    try {
      // Simulate refund processing
      return new Promise((resolve) => {
        setTimeout(() => {
          const success = Math.random() > 0.05; // 95% success rate
          
          if (success) {
            resolve({
              success: true,
              refundId: `re_${Math.random().toString(36).substr(2, 24)}`,
              amount: request.amount || 0,
              currency: 'GBP',
              status: 'succeeded',
              reason: request.reason,
              created: Date.now(),
              expectedAvailability: Date.now() + (5 * 24 * 60 * 60 * 1000) // 5 days
            });
          } else {
            resolve({
              success: false,
              amount: request.amount || 0,
              currency: 'GBP',
              status: 'failed',
              reason: request.reason,
              created: Date.now(),
              error: {
                code: 'refund_failed',
                message: 'The refund could not be processed',
                type: 'api_error'
              }
            });
          }
        }, 1000);
      });
    } catch (error) {
      return {
        success: false,
        amount: request.amount || 0,
        currency: 'GBP',
        status: 'failed',
        reason: request.reason,
        created: Date.now(),
        error: {
          code: 'processing_error',
          message: error instanceof Error ? error.message : 'Refund processing failed',
          type: 'api_error'
        }
      };
    }
  }

  public calculateFees(amount: number, paymentMethodId: string): number {
    const providerId = paymentMethodId.split('_')[0];
    const provider = this.providers.get(providerId);
    
    if (!provider?.processingFee) return 0;
    
    // Most providers charge percentage + fixed fee
    return Math.round(amount * provider.processingFee + 20); // 20p fixed fee
  }

  public validatePaymentRequest(request: PaymentRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Amount validation
    if (request.amount <= 0) {
      errors.push('Amount must be greater than 0');
    }

    if (request.amount > 1000000) { // £10,000 maximum
      errors.push('Amount exceeds maximum limit');
    }

    // Currency validation
    if (!['GBP', 'USD', 'EUR'].includes(request.currency)) {
      errors.push('Unsupported currency');
    }

    // Payment method validation
    const providerId = request.paymentMethodId.split('_')[0];
    const provider = this.providers.get(providerId);
    
    if (!provider || !provider.active) {
      errors.push('Invalid or inactive payment method');
    }

    // Address validation
    if (!request.billingAddress.firstName || !request.billingAddress.lastName) {
      errors.push('Billing address name is required');
    }

    if (!request.billingAddress.addressLine1 || !request.billingAddress.city || !request.billingAddress.postcode) {
      errors.push('Complete billing address is required');
    }

    // Postcode validation for UK
    if (request.billingAddress.country === 'GB') {
      const postcodeRegex = /^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$/i;
      if (!postcodeRegex.test(request.billingAddress.postcode)) {
        errors.push('Invalid UK postcode format');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  public isTestMode(): boolean {
    return this.testMode;
  }

  public setTestMode(testMode: boolean): void {
    this.testMode = testMode;
    // Reinitialize providers with new test mode
    this.initializeProviders();
  }
}

// Export singleton instance
export const paymentProcessor = new PaymentProcessor();

// Utility functions
export const formatPaymentAmount = (amount: number, currency: string = 'GBP'): string => {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount / 100);
};

export const getPaymentMethodIcon = (type: string): string => {
  const icons: Record<string, string> = {
    card: '💳',
    paypal: '🅿️',
    apple_pay: '🍎',
    google_pay: '🌐',
    klarna: '🔷',
    bank_transfer: '🏦'
  };
  
  return icons[type] || '💳';
};

export const getCardBrandIcon = (brand: string): string => {
  const icons: Record<string, string> = {
    visa: '💳',
    mastercard: '💳',
    amex: '💳',
    discover: '💳',
    diners: '💳',
    jcb: '💳',
    unionpay: '💳'
  };
  
  return icons[brand.toLowerCase()] || '💳';
};