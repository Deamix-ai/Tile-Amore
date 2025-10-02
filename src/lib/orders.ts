// Order tracking and fulfillment management system
import type { CartItem, CartSummary } from './cart';
import type { PaymentResult } from './payments';
import { advancedAnalytics } from './analytics';

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  status: OrderStatus;
  items: OrderItem[];
  pricing: OrderPricing;
  shipping: ShippingInfo;
  billing: BillingInfo;
  payment: PaymentInfo;
  fulfillment: FulfillmentInfo;
  timeline: OrderEvent[];
  notes?: string;
  tags: string[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  source: 'website' | 'phone' | 'email' | 'showroom';
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, any>;
}

export type OrderStatus = 
  | 'pending_payment'
  | 'paid'
  | 'confirmed'
  | 'processing'
  | 'picking'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'returned'
  | 'exchange_requested'
  | 'on_hold';

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  discount?: {
    amount: number;
    type: 'percentage' | 'fixed';
    reason: string;
  };
  weight: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  image: string;
  category: string;
  brand?: string;
  specifications?: Record<string, any>;
  fulfillmentStatus: 'pending' | 'allocated' | 'picked' | 'packed' | 'shipped' | 'delivered';
  trackingNumbers?: string[];
  expectedDelivery?: number;
  actualDelivery?: number;
}

export interface OrderPricing {
  subtotal: number;
  discount: number;
  discountCodes?: string[];
  shipping: number;
  tax: number;
  total: number;
  currency: string;
  exchangeRate?: number;
}

export interface ShippingInfo {
  address: {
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
  };
  method: {
    id: string;
    name: string;
    carrier: string;
    service: string;
    speed: string;
    cost: number;
    estimatedDays: number;
  };
  instructions?: string;
  requiresSignature: boolean;
  insured: boolean;
  insuranceValue?: number;
  packaging?: string;
  weight: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
}

export interface BillingInfo {
  address: {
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
  };
  vatNumber?: string;
  invoiceEmail?: string;
  companyNumber?: string;
}

export interface PaymentInfo {
  transactionId: string;
  paymentIntentId?: string;
  method: string;
  provider: string;
  status: 'pending' | 'authorized' | 'captured' | 'failed' | 'refunded' | 'partially_refunded';
  amount: number;
  currency: string;
  fees: {
    processing: number;
    total: number;
  };
  capturedAt?: number;
  authorizedAt?: number;
  expiresAt?: number;
  paymentDetails?: {
    last4?: string;
    brand?: string;
    expiryMonth?: number;
    expiryYear?: number;
  };
  refunds?: PaymentRefund[];
}

export interface PaymentRefund {
  id: string;
  amount: number;
  reason: string;
  status: 'pending' | 'succeeded' | 'failed';
  processedAt: number;
  expectedAvailability?: number;
}

export interface FulfillmentInfo {
  warehouse: string;
  allocatedAt?: number;
  pickedAt?: number;
  packedAt?: number;
  shippedAt?: number;
  deliveredAt?: number;
  carrier?: string;
  trackingNumbers: string[];
  packages: FulfillmentPackage[];
  estimatedDelivery?: number;
  actualDelivery?: number;
  deliveryAttempts: DeliveryAttempt[];
  specialInstructions?: string;
}

export interface FulfillmentPackage {
  id: string;
  trackingNumber: string;
  carrier: string;
  service: string;
  weight: number;
  dimensions: {
    length: number;
    width: number;
    height: number;
  };
  items: Array<{
    itemId: string;
    quantity: number;
  }>;
  shippedAt?: number;
  estimatedDelivery?: number;
  actualDelivery?: number;
  status: 'pending' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'failed' | 'returned';
  trackingUrl?: string;
  signedBy?: string;
  deliveryPhoto?: string;
}

export interface DeliveryAttempt {
  id: string;
  attemptedAt: number;
  status: 'successful' | 'failed' | 'no_answer' | 'refused' | 'damaged';
  notes?: string;
  nextAttempt?: number;
  location?: string;
  signature?: {
    name: string;
    image?: string;
  };
  photo?: string;
}

export interface OrderEvent {
  id: string;
  type: 'status_change' | 'payment' | 'fulfillment' | 'communication' | 'system' | 'manual';
  timestamp: number;
  description: string;
  details?: Record<string, any>;
  userId?: string;
  userType?: 'customer' | 'staff' | 'system';
  internal?: boolean; // not visible to customer
}

export interface TrackingInfo {
  trackingNumber: string;
  carrier: string;
  service: string;
  status: string;
  statusDescription: string;
  estimatedDelivery?: number;
  actualDelivery?: number;
  currentLocation?: string;
  events: TrackingEvent[];
  deliveryAttempts: number;
  maxDeliveryAttempts: number;
  requiresSignature: boolean;
  isInsured: boolean;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
}

export interface TrackingEvent {
  timestamp: number;
  status: string;
  description: string;
  location: string;
  details?: string;
}

class OrderManager {
  private orders: Map<string, Order> = new Map();
  private orderCounter: number = 1000;

  constructor() {
    this.loadOrders();
  }

  private async loadOrders() {
    // Orders are now loaded from API when needed
    // No client-side persistence required
  }

  private async saveOrder(order: Order): Promise<boolean> {
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(order)
      });

      if (!response.ok) {
        throw new Error(`Failed to save order: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Failed to save order:', error);
      return false;
    }
  }

  private async updateOrderInDatabase(orderId: string, order: Order): Promise<boolean> {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(order)
      });

      if (!response.ok) {
        throw new Error(`Failed to update order: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Failed to update order:', error);
      return false;
    }
  }

  public async createOrder(
    cartItems: CartItem[],
    cartSummary: CartSummary,
    shippingInfo: ShippingInfo,
    billingInfo: BillingInfo,
    paymentResult: PaymentResult,
    customerId?: string
  ): Promise<Order> {
    const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const orderNumber = `TA-${this.orderCounter++}`;
    const now = Date.now();

    // Convert cart items to order items
    const orderItems: OrderItem[] = cartItems.map(cartItem => ({
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      productId: cartItem.productId,
      variantId: cartItem.variantId,
      productName: cartItem.productId, // In production, get from product data
      variantName: cartItem.variantId,
      sku: `${cartItem.productId}-${cartItem.variantId}`,
      quantity: cartItem.quantity,
      unitPrice: cartItem.price,
      totalPrice: cartItem.price * cartItem.quantity,
      discount: cartItem.discount ? {
        amount: cartItem.discount.type === 'percentage' 
          ? cartItem.originalPrice * cartItem.quantity * cartItem.discount.value / 100
          : cartItem.discount.value * cartItem.quantity,
        type: cartItem.discount.type,
        reason: cartItem.discount.reason
      } : undefined,
      weight: cartItem.quantity * 2.5, // Assume 2.5kg per m²
      image: `/images/products/${cartItem.productId}-thumb.jpg`,
      category: 'tiles', // In production, get from product data
      fulfillmentStatus: 'pending'
    }));

    const order: Order = {
      id: orderId,
      orderNumber,
      customerId,
      status: paymentResult.success ? 'paid' : 'pending_payment',
      items: orderItems,
      pricing: {
        subtotal: cartSummary.subtotal,
        discount: cartSummary.discount,
        shipping: cartSummary.shipping,
        tax: cartSummary.tax,
        total: cartSummary.total,
        currency: 'GBP'
      },
      shipping: shippingInfo,
      billing: billingInfo,
      payment: {
        transactionId: paymentResult.transactionId || '',
        paymentIntentId: paymentResult.paymentIntentId,
        method: paymentResult.paymentMethod?.type || 'card',
        provider: 'stripe', // In production, determine from payment result
        status: paymentResult.success ? 'captured' : 'failed',
        amount: paymentResult.amount,
        currency: paymentResult.currency,
        fees: paymentResult.fees || { processing: 0, total: 0 },
        capturedAt: paymentResult.success ? now : undefined,
        paymentDetails: paymentResult.paymentMethod
      },
      fulfillment: {
        warehouse: 'main', // Default warehouse
        trackingNumbers: [],
        packages: [],
        deliveryAttempts: []
      },
      timeline: [
        {
          id: `event_${now}`,
          type: 'system',
          timestamp: now,
          description: 'Order created',
          userType: 'system'
        }
      ],
      notes: '',
      tags: [],
      priority: this.calculateOrderPriority(cartSummary.total, customerId),
      source: 'website',
      createdAt: now,
      updatedAt: now
    };

    // Add payment event
    if (paymentResult.success) {
      order.timeline.push({
        id: `event_${now + 1}`,
        type: 'payment',
        timestamp: now,
        description: `Payment of ${this.formatPrice(paymentResult.amount)} captured successfully`,
        details: {
          transactionId: paymentResult.transactionId,
          method: paymentResult.paymentMethod?.type
        },
        userType: 'system'
      });
    } else {
      order.timeline.push({
        id: `event_${now + 1}`,
        type: 'payment',
        timestamp: now,
        description: `Payment failed: ${paymentResult.error?.message}`,
        details: {
          error: paymentResult.error
        },
        userType: 'system'
      });
    }

    // Save order to database via API
    const saved = await this.saveOrder(order);
    if (!saved) {
      throw new Error('Failed to save order to database');
    }
    
    this.orders.set(orderId, order);

    // Track order creation
    advancedAnalytics.trackAdvancedEvent({
      event: 'order_created',
      category: 'E-commerce',
      action: 'purchase',
      value: order.pricing.total,
      customParameters: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        itemCount: order.items.length,
        paymentMethod: order.payment.method,
        shippingMethod: order.shipping.method.id,
        customerId: order.customerId
      }
    });

    // Start fulfillment process if payment successful
    if (paymentResult.success) {
      setTimeout(() => {
        this.processOrderFulfillment(orderId);
      }, 1000);
    }

    return order;
  }

  private calculateOrderPriority(total: number, customerId?: string): 'low' | 'normal' | 'high' | 'urgent' {
    // High value orders get priority
    if (total >= 100000) return 'urgent'; // £1000+
    if (total >= 50000) return 'high';    // £500+
    
    // Returning customers get priority
    if (customerId) {
      const customerOrders = Array.from(this.orders.values())
        .filter(order => order.customerId === customerId);
      if (customerOrders.length > 2) return 'high';
    }
    
    return 'normal';
  }

  private async processOrderFulfillment(orderId: string) {
    const order = this.orders.get(orderId);
    if (!order || order.status !== 'paid') return;

    // Simulate fulfillment workflow
    const stages = [
      { status: 'confirmed' as OrderStatus, delay: 5000, description: 'Order confirmed and sent to warehouse' },
      { status: 'processing' as OrderStatus, delay: 30000, description: 'Order being processed' },
      { status: 'picking' as OrderStatus, delay: 60000, description: 'Items being picked from warehouse' },
      { status: 'packed' as OrderStatus, delay: 120000, description: 'Order packed and ready for shipment' },
      { status: 'shipped' as OrderStatus, delay: 180000, description: 'Order shipped' }
    ];

    for (const stage of stages) {
      setTimeout(() => {
        this.updateOrderStatus(orderId, stage.status, stage.description, 'system');
      }, stage.delay);
    }
  }

  public async updateOrderStatus(
    orderId: string, 
    status: OrderStatus, 
    description?: string,
    updatedBy: 'customer' | 'staff' | 'system' = 'system',
    internal: boolean = false
  ): Promise<boolean> {
    const order = this.orders.get(orderId);
    if (!order) return false;

    const previousStatus = order.status;
    order.status = status;
    order.updatedAt = Date.now();

    // Add timeline event
    const event: OrderEvent = {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      type: 'status_change',
      timestamp: Date.now(),
      description: description || `Order status changed to ${status}`,
      details: {
        previousStatus,
        newStatus: status
      },
      userType: updatedBy,
      internal
    };

    order.timeline.push(event);

    // Handle specific status changes
    this.handleStatusChange(order, status);

    // Update order in database
    await this.updateOrderInDatabase(orderId, order);

    // Track status change
    advancedAnalytics.trackAdvancedEvent({
      event: 'order_status_changed',
      category: 'E-commerce',
      action: 'fulfillment',
      label: status,
      customParameters: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        previousStatus,
        newStatus: status,
        orderValue: order.pricing.total
      }
    });

    return true;
  }

  private handleStatusChange(order: Order, status: OrderStatus) {
    const now = Date.now();

    switch (status) {
      case 'shipped':
        // Generate tracking number and create package
        const trackingNumber = this.generateTrackingNumber(order.shipping.method.carrier);
        const packageInfo: FulfillmentPackage = {
          id: `package_${now}`,
          trackingNumber,
          carrier: order.shipping.method.carrier,
          service: order.shipping.method.service,
          weight: order.items.reduce((total, item) => total + item.weight, 0),
          dimensions: {
            length: 60,
            width: 40,
            height: 20
          },
          items: order.items.map(item => ({
            itemId: item.id,
            quantity: item.quantity
          })),
          shippedAt: now,
          estimatedDelivery: now + (order.shipping.method.estimatedDays * 24 * 60 * 60 * 1000),
          status: 'in_transit',
          trackingUrl: this.generateTrackingUrl(order.shipping.method.carrier, trackingNumber)
        };

        order.fulfillment.packages.push(packageInfo);
        order.fulfillment.trackingNumbers.push(trackingNumber);
        order.fulfillment.shippedAt = now;
        order.fulfillment.estimatedDelivery = packageInfo.estimatedDelivery;

        // Update all items to shipped
        order.items.forEach(item => {
          item.fulfillmentStatus = 'shipped';
          item.trackingNumbers = [trackingNumber];
          item.expectedDelivery = packageInfo.estimatedDelivery;
        });

        // Start delivery simulation
        setTimeout(() => {
          this.simulateDelivery(order.id, packageInfo.id);
        }, 2 * 60 * 1000); // 2 minutes later
        break;

      case 'delivered':
        order.fulfillment.deliveredAt = now;
        order.fulfillment.actualDelivery = now;
        order.items.forEach(item => {
          item.fulfillmentStatus = 'delivered';
          item.actualDelivery = now;
        });
        break;

      case 'cancelled':
        // Handle cancellation logic
        order.items.forEach(item => {
          item.fulfillmentStatus = 'pending'; // Reset to pending for potential reorder
        });
        break;
    }
  }

  private generateTrackingNumber(carrier: string): string {
    const prefix = {
      'DPD': 'DPD',
      'Royal Mail': 'RM',
      'UPS': 'UPS',
      'DHL': 'DHL',
      'Hermes': 'HER'
    }[carrier] || 'TRK';

    return `${prefix}${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  }

  private generateTrackingUrl(carrier: string, trackingNumber: string): string {
    const baseUrls = {
      'DPD': 'https://www.dpd.co.uk/apps/tracking/?parcel_id=',
      'Royal Mail': 'https://www.royalmail.com/track-your-item#/summary/',
      'UPS': 'https://www.ups.com/track?trk=',
      'DHL': 'https://www.dhl.com/gb-en/home/tracking/tracking-express.html?submit=1&tracking-id=',
      'Hermes': 'https://www.myhermes.co.uk/tracking-results/'
    };

    const baseUrl = baseUrls[carrier as keyof typeof baseUrls] || '#';
    return `${baseUrl}${trackingNumber}`;
  }

  private async simulateDelivery(orderId: string, packageId: string) {
    const order = this.orders.get(orderId);
    if (!order) return;

    const packageInfo = order.fulfillment.packages.find(p => p.id === packageId);
    if (!packageInfo) return;

    // Simulate delivery progress
    const deliveryStages = [
      { status: 'in_transit', description: 'Package in transit', delay: 0 },
      { status: 'out_for_delivery', description: 'Out for delivery', delay: 24 * 60 * 60 * 1000 }, // 1 day
      { status: 'delivered', description: 'Package delivered', delay: 26 * 60 * 60 * 1000 } // 26 hours
    ];

    deliveryStages.forEach(stage => {
      setTimeout(() => {
        packageInfo.status = stage.status as any;
        
        if (stage.status === 'out_for_delivery') {
          this.updateOrderStatus(orderId, 'out_for_delivery', stage.description, 'system');
        } else if (stage.status === 'delivered') {
          packageInfo.actualDelivery = Date.now();
          packageInfo.signedBy = 'Customer';
          this.updateOrderStatus(orderId, 'delivered', stage.description, 'system');
          
          // Mark as completed after 1 hour
          setTimeout(() => {
            this.updateOrderStatus(orderId, 'completed', 'Order completed successfully', 'system');
          }, 60 * 60 * 1000);
        }
        
        // Order status updates are persisted automatically
      }, stage.delay);
    });
  }

  public getOrder(orderId: string): Order | null {
    return this.orders.get(orderId) || null;
  }

  public getOrderByNumber(orderNumber: string): Order | null {
    return Array.from(this.orders.values()).find(order => order.orderNumber === orderNumber) || null;
  }

  public getCustomerOrders(customerId: string): Order[] {
    return Array.from(this.orders.values())
      .filter(order => order.customerId === customerId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  public getAllOrders(): Order[] {
    return Array.from(this.orders.values())
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  public getOrdersByStatus(status: OrderStatus): Order[] {
    return Array.from(this.orders.values())
      .filter(order => order.status === status)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  public getTrackingInfo(trackingNumber: string): TrackingInfo | null {
    // Find order with this tracking number
    const order = Array.from(this.orders.values()).find(order =>
      order.fulfillment.trackingNumbers.includes(trackingNumber)
    );

    if (!order) return null;

    const packageInfo = order.fulfillment.packages.find(p => 
      p.trackingNumber === trackingNumber
    );

    if (!packageInfo) return null;

    // Generate tracking events from order timeline
    const trackingEvents: TrackingEvent[] = order.timeline
      .filter(event => event.type === 'status_change' || event.type === 'fulfillment')
      .map(event => ({
        timestamp: event.timestamp,
        status: event.details?.newStatus || 'unknown',
        description: event.description,
        location: 'UK', // In production, get actual location
        details: event.details?.description
      }));

    return {
      trackingNumber,
      carrier: packageInfo.carrier,
      service: packageInfo.service,
      status: packageInfo.status,
      statusDescription: this.getStatusDescription(packageInfo.status),
      estimatedDelivery: packageInfo.estimatedDelivery,
      actualDelivery: packageInfo.actualDelivery,
      currentLocation: 'In Transit',
      events: trackingEvents,
      deliveryAttempts: order.fulfillment.deliveryAttempts.length,
      maxDeliveryAttempts: 3,
      requiresSignature: order.shipping.requiresSignature,
      isInsured: order.shipping.insured,
      weight: packageInfo.weight,
      dimensions: packageInfo.dimensions
    };
  }

  private getStatusDescription(status: string): string {
    const descriptions = {
      'pending': 'Package is being prepared',
      'in_transit': 'Package is on its way',
      'out_for_delivery': 'Package is out for delivery today',
      'delivered': 'Package has been delivered',
      'failed': 'Delivery attempt failed',
      'returned': 'Package is being returned to sender'
    };

    return descriptions[status as keyof typeof descriptions] || 'Status unknown';
  }

  public getOrderStats() {
    const orders = Array.from(this.orders.values());
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const weekMs = 7 * dayMs;
    const monthMs = 30 * dayMs;

    const today = orders.filter(order => order.createdAt > now - dayMs);
    const thisWeek = orders.filter(order => order.createdAt > now - weekMs);
    const thisMonth = orders.filter(order => order.createdAt > now - monthMs);

    const statusCounts = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<OrderStatus, number>);

    const totalRevenue = orders
      .filter(order => ['paid', 'confirmed', 'processing', 'shipped', 'delivered', 'completed'].includes(order.status))
      .reduce((total, order) => total + order.pricing.total, 0);

    const averageOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

    return {
      total: orders.length,
      today: today.length,
      thisWeek: thisWeek.length,
      thisMonth: thisMonth.length,
      statusCounts,
      totalRevenue,
      averageOrderValue,
      conversionRate: orders.length > 0 ? 
        (orders.filter(o => ['delivered', 'completed'].includes(o.status)).length / orders.length) * 100 : 0
    };
  }

  private formatPrice(priceInPence: number): string {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2
    }).format(priceInPence / 100);
  }
}

// Export singleton instance
export const orderManager = new OrderManager();

// Utility functions
export const getStatusDisplayName = (status: OrderStatus): string => {
  const displayNames: Record<OrderStatus, string> = {
    'pending_payment': 'Pending Payment',
    'paid': 'Payment Received',
    'confirmed': 'Order Confirmed',
    'processing': 'Processing',
    'picking': 'Picking Items',
    'packed': 'Packed',
    'shipped': 'Shipped',
    'out_for_delivery': 'Out for Delivery',
    'delivered': 'Delivered',
    'completed': 'Completed',
    'cancelled': 'Cancelled',
    'refunded': 'Refunded',
    'returned': 'Returned',
    'exchange_requested': 'Exchange Requested',
    'on_hold': 'On Hold'
  };

  return displayNames[status] || status;
};

export const getStatusColor = (status: OrderStatus): string => {
  const colors: Record<OrderStatus, string> = {
    'pending_payment': 'orange',
    'paid': 'green',
    'confirmed': 'blue',
    'processing': 'blue',
    'picking': 'blue',
    'packed': 'blue',
    'shipped': 'purple',
    'out_for_delivery': 'purple',
    'delivered': 'green',
    'completed': 'green',
    'cancelled': 'red',
    'refunded': 'red',
    'returned': 'yellow',
    'exchange_requested': 'yellow',
    'on_hold': 'gray'
  };

  return colors[status] || 'gray';
};

export const isOrderActive = (status: OrderStatus): boolean => {
  const activeStatuses: OrderStatus[] = [
    'pending_payment', 'paid', 'confirmed', 'processing', 
    'picking', 'packed', 'shipped', 'out_for_delivery'
  ];
  return activeStatuses.includes(status);
};

export const canCancelOrder = (order: Order): boolean => {
  return ['pending_payment', 'paid', 'confirmed'].includes(order.status);
};

export const canRefundOrder = (order: Order): boolean => {
  return ['delivered', 'completed'].includes(order.status) && order.payment.status === 'captured';
};