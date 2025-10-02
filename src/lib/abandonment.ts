// Abandoned cart recovery and email campaign system
import { cartManager, type CartItem, type CartSummary, formatPrice } from './cart';
import { advancedAnalytics } from './analytics';

export interface AbandonedCartData {
  id: string;
  sessionId: string;
  items: CartItem[];
  cartSummary: CartSummary;
  userInfo?: {
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  };
  abandonedAt: number;
  lastReminderSent?: number;
  reminderCount: number;
  recoveredAt?: number;
  recoveryMethod?: 'email' | 'sms' | 'push' | 'retargeting';
  totalValue: number;
  currency: string;
  source: 'checkout' | 'cart' | 'product_page';
  deviceInfo: {
    userAgent: string;
    screen: string;
    referrer: string;
  };
  exitPoint: string;
  timeOnSite: number;
  pagesViewed: number;
  metadata?: Record<string, any>;
}

export interface RecoveryRule {
  id: string;
  name: string;
  trigger: {
    minValue: number;
    timeDelay: number; // minutes
    exitPoints?: string[];
    userSegments?: string[];
  };
  actions: RecoveryAction[];
  priority: number;
  active: boolean;
  testVariant?: string;
}

export interface RecoveryAction {
  type: 'email' | 'sms' | 'push' | 'popup' | 'discount' | 'retargeting';
  delay: number; // minutes after abandonment
  template: string;
  subject?: string;
  discount?: {
    type: 'percentage' | 'fixed';
    value: number;
    code: string;
    validHours: number;
  };
  priority: number;
}

export interface RecoveryEmail {
  id: string;
  cartId: string;
  type: 'reminder_1' | 'reminder_2' | 'final_notice';
  scheduledFor: number;
  sentAt?: number;
  openedAt?: number;
  clickedAt?: number;
  convertedAt?: number;
  template: string;
  subject: string;
  discount?: {
    code: string;
    value: number;
    type: 'percentage' | 'fixed';
    expiresAt: number;
  };
  status: 'scheduled' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'converted' | 'failed';
}

class AbandonedCartRecovery {
  private abandonedCarts: Map<string, AbandonedCartData> = new Map();
  private recoveryRules: RecoveryRule[] = [];
  private recoveryEmails: Map<string, RecoveryEmail[]> = new Map();
  private abandonmentTimer: number | null = null;
  private sessionStartTime: number = Date.now();
  private pageViews: number = 0;
  private currentExitPoint: string = 'unknown';

  constructor() {
    if (typeof window !== 'undefined') {
      this.initializeRecoveryRules();
      this.setupEventListeners();
      this.loadAbandonedCarts();
      this.trackSession();
    }
  }

  private initializeRecoveryRules() {
    this.recoveryRules = [
      {
        id: 'high_value_immediate',
        name: 'High Value Immediate Recovery',
        trigger: {
          minValue: 50000, // £500+
          timeDelay: 30,
          exitPoints: ['checkout_payment', 'checkout_shipping']
        },
        actions: [
          {
            type: 'email',
            delay: 30,
            template: 'high_value_immediate',
            subject: 'Complete your order - Express shipping available',
            priority: 1
          },
          {
            type: 'discount',
            delay: 60,
            template: 'high_value_discount',
            subject: 'Exclusive 10% off your premium tiles',
            discount: {
              type: 'percentage',
              value: 10,
              code: 'SAVE10NOW',
              validHours: 24
            },
            priority: 2
          }
        ],
        priority: 1,
        active: true
      },
      {
        id: 'standard_sequence',
        name: 'Standard Recovery Sequence',
        trigger: {
          minValue: 5000, // £50+
          timeDelay: 60,
        },
        actions: [
          {
            type: 'email',
            delay: 60,
            template: 'gentle_reminder',
            subject: 'Don\'t forget your beautiful tiles',
            priority: 1
          },
          {
            type: 'email',
            delay: 1440, // 24 hours
            template: 'social_proof',
            subject: 'Others are loving these tiles - limited stock',
            priority: 2
          },
          {
            type: 'email',
            delay: 4320, // 72 hours
            template: 'final_chance',
            subject: 'Last chance - Free shipping on your order',
            discount: {
              type: 'fixed',
              value: 595, // Free shipping
              code: 'FREESHIP',
              validHours: 48
            },
            priority: 3
          }
        ],
        priority: 2,
        active: true
      },
      {
        id: 'browse_abandonment',
        name: 'Browse Abandonment Recovery',
        trigger: {
          minValue: 0,
          timeDelay: 1440, // 24 hours
          exitPoints: ['product_page', 'category_page']
        },
        actions: [
          {
            type: 'email',
            delay: 1440,
            template: 'browse_reminder',
            subject: 'Come back to your tile inspiration',
            priority: 1
          }
        ],
        priority: 3,
        active: true
      }
    ];
  }

  private setupEventListeners() {
    // Track cart abandonment
    window.addEventListener('cart_cart_updated', () => {
      this.resetAbandonmentTimer();
    });

    // Track exit points
    window.addEventListener('beforeunload', () => {
      this.handleAbandonmentEvent('browser_close');
    });

    // Track page navigation
    window.addEventListener('popstate', () => {
      this.trackPageView();
    });

    // Track specific exit points
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-exit-point]')) {
        const exitPoint = target.closest('[data-exit-point]')?.getAttribute('data-exit-point');
        this.currentExitPoint = exitPoint || 'unknown';
      }
    });

    // Visibility change (tab switching, minimizing)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.handleAbandonmentEvent('tab_hidden');
      }
    });

    // Idle detection
    let idleTimer: number;
    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        this.handleAbandonmentEvent('idle_timeout');
      }, 30 * 60 * 1000); // 30 minutes
    };

    ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(name => {
      document.addEventListener(name, resetIdleTimer, true);
    });

    resetIdleTimer();
  }

  private loadAbandonedCarts() {
    try {
      const saved = localStorage.getItem('abandoned_carts');
      if (saved) {
        const carts = JSON.parse(saved);
        Object.entries(carts).forEach(([id, cart]) => {
          this.abandonedCarts.set(id, cart as AbandonedCartData);
        });
      }
    } catch (error) {
      console.error('Failed to load abandoned carts:', error);
    }
  }

  private saveAbandonedCarts() {
    try {
      const cartsObject = Object.fromEntries(this.abandonedCarts);
      localStorage.setItem('abandoned_carts', JSON.stringify(cartsObject));
    } catch (error) {
      console.error('Failed to save abandoned carts:', error);
    }
  }

  private trackSession() {
    this.sessionStartTime = Date.now();
    this.pageViews = 1;
  }

  private trackPageView() {
    this.pageViews++;
  }

  private resetAbandonmentTimer() {
    if (this.abandonmentTimer) {
      clearTimeout(this.abandonmentTimer);
    }

    // Set abandonment timer for 10 minutes
    this.abandonmentTimer = window.setTimeout(() => {
      this.handleAbandonmentEvent('timeout');
    }, 10 * 60 * 1000);
  }

  private handleAbandonmentEvent(reason: string) {
    const items = cartManager.getItems();
    
    // Only track if cart has items
    if (items.length === 0) return;

    const cartSummary = cartManager.calculateSummary();
    const sessionId = this.generateSessionId();
    
    const abandonedCart: AbandonedCartData = {
      id: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      sessionId,
      items: [...items],
      cartSummary,
      abandonedAt: Date.now(),
      reminderCount: 0,
      totalValue: cartSummary.total,
      currency: 'GBP',
      source: this.determineSource(),
      deviceInfo: {
        userAgent: navigator.userAgent,
        screen: `${screen.width}x${screen.height}`,
        referrer: document.referrer
      },
      exitPoint: this.currentExitPoint,
      timeOnSite: Date.now() - this.sessionStartTime,
      pagesViewed: this.pageViews,
      metadata: {
        reason,
        url: window.location.href,
        timestamp: new Date().toISOString()
      }
    };

    this.abandonedCarts.set(abandonedCart.id, abandonedCart);
    this.saveAbandonedCarts();

    // Schedule recovery actions
    this.scheduleRecoveryActions(abandonedCart);

    // Track in analytics
    advancedAnalytics.trackAdvancedEvent({
      event: 'cart_abandoned',
      category: 'E-commerce',
      action: 'cart_abandonment',
      value: abandonedCart.totalValue,
      customParameters: {
        cartId: abandonedCart.id,
        items: abandonedCart.items.length,
        exitPoint: abandonedCart.exitPoint,
        reason,
        timeOnSite: abandonedCart.timeOnSite,
        pagesViewed: abandonedCart.pagesViewed
      }
    });
  }

  private determineSource(): 'checkout' | 'cart' | 'product_page' {
    const path = window.location.pathname;
    if (path.includes('/checkout')) return 'checkout';
    if (path.includes('/cart')) return 'cart';
    return 'product_page';
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private scheduleRecoveryActions(cart: AbandonedCartData) {
    // Find applicable recovery rules
    const applicableRules = this.recoveryRules
      .filter(rule => rule.active && this.isRuleApplicable(rule, cart))
      .sort((a, b) => a.priority - b.priority);

    if (applicableRules.length === 0) return;

    const rule = applicableRules[0];
    const emails: RecoveryEmail[] = [];

    rule.actions.forEach((action, index) => {
      if (action.type === 'email') {
        const email: RecoveryEmail = {
          id: `email_${cart.id}_${index}`,
          cartId: cart.id,
          type: this.getEmailType(index),
          scheduledFor: cart.abandonedAt + (action.delay * 60 * 1000),
          template: action.template,
          subject: action.subject || 'Complete your order',
          discount: action.discount ? {
            code: action.discount.code,
            value: action.discount.value,
            type: action.discount.type,
            expiresAt: Date.now() + (action.discount.validHours * 60 * 60 * 1000)
          } : undefined,
          status: 'scheduled'
        };

        emails.push(email);

        // Schedule email sending
        setTimeout(() => {
          this.sendRecoveryEmail(email);
        }, action.delay * 60 * 1000);
      }
    });

    this.recoveryEmails.set(cart.id, emails);
  }

  private isRuleApplicable(rule: RecoveryRule, cart: AbandonedCartData): boolean {
    // Check minimum value
    if (cart.totalValue < rule.trigger.minValue) return false;

    // Check exit points
    if (rule.trigger.exitPoints && !rule.trigger.exitPoints.includes(cart.exitPoint)) {
      return false;
    }

    // Additional checks for user segments, etc. would go here
    return true;
  }

  private getEmailType(index: number): 'reminder_1' | 'reminder_2' | 'final_notice' {
    switch (index) {
      case 0: return 'reminder_1';
      case 1: return 'reminder_2';
      default: return 'final_notice';
    }
  }

  private async sendRecoveryEmail(email: RecoveryEmail) {
    try {
      const cart = this.abandonedCarts.get(email.cartId);
      if (!cart) return;

      // Check if cart was already recovered
      if (cart.recoveredAt) return;

      // In production, integrate with email service (SendGrid, Mailchimp, etc.)
      const emailData = this.generateEmailContent(email, cart);
      
      // Simulate sending email
      await this.simulateEmailDelivery(emailData);

      // Update email status
      email.status = 'sent';
      email.sentAt = Date.now();

      // Track in analytics
      advancedAnalytics.trackAdvancedEvent({
        event: 'recovery_email_sent',
        category: 'E-commerce',
        action: 'cart_recovery',
        value: cart.totalValue,
        customParameters: {
          cartId: cart.id,
          emailId: email.id,
          type: email.type,
          hasDiscount: !!email.discount
        }
      });

      // Update cart reminder count
      cart.reminderCount++;
      cart.lastReminderSent = Date.now();

      this.saveAbandonedCarts();

    } catch (error) {
      console.error('Failed to send recovery email:', error);
      email.status = 'failed';
    }
  }

  private generateEmailContent(email: RecoveryEmail, cart: AbandonedCartData) {
    const recoveryUrl = `${window.location.origin}/cart/recover?token=${this.generateRecoveryToken(cart.id)}`;
    
    return {
      to: cart.userInfo?.email || 'customer@example.com', // In production, get from user data
      subject: email.subject,
      template: email.template,
      data: {
        customerName: cart.userInfo?.firstName || 'Valued Customer',
        items: cart.items.map(item => ({
          name: item.productId,
          variant: item.variantId,
          quantity: item.quantity,
          price: formatPrice(item.price * item.quantity),
          image: `/images/products/${item.productId}-thumb.jpg`
        })),
        subtotal: formatPrice(cart.cartSummary.subtotal),
        total: formatPrice(cart.cartSummary.total),
        recoveryUrl,
        discount: email.discount ? {
          code: email.discount.code,
          value: email.discount.type === 'percentage' 
            ? `${email.discount.value}%` 
            : formatPrice(email.discount.value),
          expiresAt: new Date(email.discount.expiresAt).toLocaleDateString()
        } : null,
        urgency: cart.reminderCount > 1,
        socialProof: this.getSocialProofData(),
        unsubscribeUrl: `${window.location.origin}/unsubscribe?token=${this.generateUnsubscribeToken()}`
      }
    };
  }

  private generateRecoveryToken(cartId: string): string {
    // In production, use proper JWT or secure token generation
    return btoa(`${cartId}:${Date.now()}`);
  }

  private generateUnsubscribeToken(): string {
    return btoa(`unsubscribe:${Date.now()}`);
  }

  private async getSocialProofData() {
    try {
      // Get real social proof data from API
      const response = await fetch('/api/social-proof');
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Failed to fetch social proof data:', error);
    }
    
    // Return empty data if API fails - no fake data
    return {
      recentPurchases: 0,
      averageRating: 0,
      totalReviews: 0,
      popularItems: []
    };
  }

  private async simulateEmailDelivery(emailData: any): Promise<void> {
    // Simulate email service API call
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const success = Math.random() > 0.05; // 95% success rate
        if (success) {
          resolve();
        } else {
          reject(new Error('Email delivery failed'));
        }
      }, 100);
    });
  }

  // Public API methods
  public trackCartRecovery(cartId: string, method: 'email' | 'sms' | 'push' | 'retargeting') {
    const cart = this.abandonedCarts.get(cartId);
    if (cart) {
      cart.recoveredAt = Date.now();
      cart.recoveryMethod = method;

      // Track conversion
      advancedAnalytics.trackAdvancedEvent({
        event: 'cart_recovered',
        category: 'E-commerce',
        action: 'conversion',
        value: cart.totalValue,
        customParameters: {
          cartId,
          method,
          timeToRecovery: cart.recoveredAt - cart.abandonedAt,
          reminderCount: cart.reminderCount
        }
      });

      this.saveAbandonedCarts();
    }
  }

  public recoverCart(recoveryToken: string): AbandonedCartData | null {
    try {
      const decoded = atob(recoveryToken);
      const [cartId] = decoded.split(':');
      
      const cart = this.abandonedCarts.get(cartId);
      if (cart && !cart.recoveredAt) {
        // Restore cart items
        cart.items.forEach(item => {
          cartManager.addItem(item.productId, item.variantId, item.quantity, item.originalPrice);
        });

        this.trackCartRecovery(cartId, 'email');
        return cart;
      }
    } catch (error) {
      console.error('Invalid recovery token:', error);
    }
    
    return null;
  }

  public getAbandonedCarts(): AbandonedCartData[] {
    return Array.from(this.abandonedCarts.values());
  }

  public getRecoveryStats() {
    const carts = this.getAbandonedCarts();
    const totalAbandoned = carts.length;
    const recovered = carts.filter(cart => cart.recoveredAt).length;
    const totalValue = carts.reduce((sum, cart) => sum + cart.totalValue, 0);
    const recoveredValue = carts
      .filter(cart => cart.recoveredAt)
      .reduce((sum, cart) => sum + cart.totalValue, 0);

    return {
      totalAbandoned,
      recovered,
      recoveryRate: totalAbandoned > 0 ? (recovered / totalAbandoned) * 100 : 0,
      totalValue,
      recoveredValue,
      lostValue: totalValue - recoveredValue,
      averageCartValue: totalAbandoned > 0 ? totalValue / totalAbandoned : 0,
      topExitPoints: this.getTopExitPoints(carts),
      recoveryByMethod: this.getRecoveryByMethod(carts)
    };
  }

  private getTopExitPoints(carts: AbandonedCartData[]) {
    const exitPoints: Record<string, number> = {};
    carts.forEach(cart => {
      exitPoints[cart.exitPoint] = (exitPoints[cart.exitPoint] || 0) + 1;
    });

    return Object.entries(exitPoints)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([point, count]) => ({ point, count }));
  }

  private getRecoveryByMethod(carts: AbandonedCartData[]) {
    const methods: Record<string, number> = {};
    carts
      .filter(cart => cart.recoveredAt && cart.recoveryMethod)
      .forEach(cart => {
        methods[cart.recoveryMethod!] = (methods[cart.recoveryMethod!] || 0) + 1;
      });

    return Object.entries(methods).map(([method, count]) => ({ method, count }));
  }

  public startSession() {
    this.trackSession();
    this.resetAbandonmentTimer();
  }

  public updateUserInfo(userInfo: AbandonedCartData['userInfo']) {
    // Update current session with user info for better recovery targeting
    const currentCartId = Array.from(this.abandonedCarts.keys()).pop();
    if (currentCartId) {
      const cart = this.abandonedCarts.get(currentCartId);
      if (cart) {
        cart.userInfo = userInfo;
        this.saveAbandonedCarts();
      }
    }
  }
}

// Export singleton instance
export const abandonedCartRecovery = new AbandonedCartRecovery();

// Recovery email templates
export const emailTemplates = {
  gentle_reminder: {
    subject: "Don't forget your beautiful tiles",
    content: `
      <h2>Hi {{customerName}},</h2>
      <p>You left some beautiful tiles in your cart. Don't let them get away!</p>
      {{#items}}
        <div style="border: 1px solid #ddd; padding: 10px; margin: 10px 0;">
          <img src="{{image}}" alt="{{name}}" style="width: 80px; height: 80px; float: left; margin-right: 15px;">
          <h3>{{name}}</h3>
          <p>{{variant}} - Quantity: {{quantity}}</p>
          <p><strong>{{price}}</strong></p>
        </div>
      {{/items}}
      <p><strong>Total: {{total}}</strong></p>
      <a href="{{recoveryUrl}}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">Complete Your Order</a>
    `
  },
  
  high_value_immediate: {
    subject: "Complete your order - Express shipping available",
    content: `
      <h2>Hi {{customerName}},</h2>
      <p>Your premium tile selection is waiting! As a valued customer, we're holding your items for 24 hours.</p>
      <p><strong>✓ Express shipping available</strong></p>
      <p><strong>✓ Price guarantee</strong></p>
      <p><strong>✓ Professional installation support</strong></p>
      <a href="{{recoveryUrl}}" style="background: #28a745; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; font-size: 18px;">Secure Your Order Now</a>
    `
  },
  
  final_chance: {
    subject: "Last chance - Free shipping on your order",
    content: `
      <h2>{{customerName}}, this is your final reminder</h2>
      <p>Your cart will expire soon, but we've added <strong>FREE SHIPPING</strong> to sweeten the deal!</p>
      {{#discount}}
        <div style="background: #f8f9fa; padding: 20px; border-left: 4px solid #28a745; margin: 20px 0;">
          <h3>🎉 Special Offer Just For You</h3>
          <p><strong>{{value}} off with code: {{code}}</strong></p>
          <p>Valid until: {{expiresAt}}</p>
        </div>
      {{/discount}}
      <a href="{{recoveryUrl}}" style="background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px;">Don't Miss Out - Order Now</a>
    `
  }
};