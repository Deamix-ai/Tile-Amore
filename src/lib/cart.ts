// Advanced cart management system with inventory tracking and pricing
import type { Product } from './types';

export interface CartItem {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  price: number;
  originalPrice: number;
  discount?: {
    type: 'percentage' | 'fixed';
    value: number;
    reason: string;
  };
  metadata?: {
    addedAt: number;
    lastModified: number;
    source?: 'direct' | 'recommendation' | 'bundle';
  };
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  itemCount: number;
  weight: number;
  estimatedDelivery?: string;
}

export interface ShippingOption {
  id: string;
  name: string;
  description: string;
  price: number;
  estimatedDays: number;
  carrier: string;
  trackingIncluded: boolean;
  insured: boolean;
}

export interface InventoryStatus {
  available: number;
  reserved: number;
  incoming: number;
  nextRestockDate?: string;
  lowStockThreshold: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export interface PriceRule {
  id: string;
  name: string;
  type: 'quantity_discount' | 'bulk_pricing' | 'seasonal' | 'clearance' | 'bundle';
  conditions: {
    minQuantity?: number;
    minValue?: number;
    products?: string[];
    categories?: string[];
    validFrom?: Date;
    validTo?: Date;
  };
  discount: {
    type: 'percentage' | 'fixed' | 'tiered';
    value: number;
    maxDiscount?: number;
  };
  priority: number;
}

class AdvancedCartManager {
  private cartKey = 'tile_amore_cart';
  private items: CartItem[] = [];
  private priceRules: PriceRule[] = [];
  private inventory: Map<string, InventoryStatus> = new Map();

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadCart();
      this.loadPriceRules();
      this.loadInventory();
      this.setupEventListeners();
    }
  }

  private loadCart() {
    try {
      const saved = localStorage.getItem(this.cartKey);
      if (saved) {
        this.items = JSON.parse(saved);
        this.validateCartItems();
      }
    } catch (error) {
      console.error('Failed to load cart:', error);
      this.items = [];
    }
  }

  private saveCart() {
    try {
      localStorage.setItem(this.cartKey, JSON.stringify(this.items));
      this.dispatchCartEvent('cart_updated');
    } catch (error) {
      console.error('Failed to save cart:', error);
    }
  }

  private validateCartItems() {
    // Remove invalid items and check inventory
    this.items = this.items.filter(item => {
      const inventory = this.inventory.get(item.variantId);
      if (!inventory || inventory.isOutOfStock) {
        this.dispatchCartEvent('item_unavailable', { item });
        return false;
      }
      return true;
    });
  }

  private loadPriceRules() {
    // In production, this would load from API
    this.priceRules = [
      {
        id: 'bulk_10_percent',
        name: '10% off 50+ m²',
        type: 'quantity_discount',
        conditions: { minQuantity: 50 },
        discount: { type: 'percentage', value: 10 },
        priority: 1
      },
      {
        id: 'bulk_15_percent',
        name: '15% off 100+ m²',
        type: 'quantity_discount',
        conditions: { minQuantity: 100 },
        discount: { type: 'percentage', value: 15 },
        priority: 2
      },
      {
        id: 'clearance_tiles',
        name: 'Clearance 30% off',
        type: 'clearance',
        conditions: { 
          categories: ['clearance'],
          validTo: new Date('2025-12-31')
        },
        discount: { type: 'percentage', value: 30 },
        priority: 3
      }
    ];
  }

  private async loadInventory() {
    try {
      // Load inventory from Shopify API or database
      const response = await fetch('/api/inventory');
      if (response.ok) {
        const inventoryData: Array<{
          variantId: string;
          available: number;
          reserved: number;
          incoming: number;
          lowStockThreshold: number;
          nextRestockDate?: string;
        }> = await response.json();

        inventoryData.forEach(item => {
          const status: InventoryStatus = {
            ...item,
            isLowStock: item.available <= item.lowStockThreshold && item.available > 0,
            isOutOfStock: item.available === 0
          };
          this.inventory.set(item.variantId, status);
        });
      } else {
        console.error('Failed to load inventory data');
      }
    } catch (error) {
      console.error('Error loading inventory:', error);
    }
  }

  private setupEventListeners() {
    // Listen for storage changes across tabs
    window.addEventListener('storage', (e) => {
      if (e.key === this.cartKey) {
        this.loadCart();
      }
    });

    // Periodic inventory sync
    setInterval(() => {
      this.syncInventory();
    }, 5 * 60 * 1000); // 5 minutes
  }

  private async syncInventory() {
    try {
      const response = await fetch('/api/inventory/sync', { method: 'POST' });
      if (response.ok) {
        const updatedInventory = await response.json();
        // Update local inventory cache
        updatedInventory.forEach((item: any) => {
          const status: InventoryStatus = {
            ...item,
            isLowStock: item.available <= item.lowStockThreshold && item.available > 0,
            isOutOfStock: item.available === 0
          };
          this.inventory.set(item.variantId, status);
        });
        this.dispatchCartEvent('inventory_updated');
      }
    } catch (error) {
      console.error('Failed to sync inventory:', error);
    }
  }

  private dispatchCartEvent(type: string, detail?: any) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(`cart_${type}`, { detail }));
    }
  }

  // Public API methods
  public addItem(productId: string, variantId: string, quantity: number = 1, price: number): boolean {
    const inventory = this.inventory.get(variantId);
    
    if (!inventory || inventory.isOutOfStock) {
      this.dispatchCartEvent('add_failed', { reason: 'out_of_stock', productId, variantId });
      return false;
    }

    const existingIndex = this.items.findIndex(item => 
      item.productId === productId && item.variantId === variantId
    );

    const totalQuantity = existingIndex >= 0 ? this.items[existingIndex].quantity + quantity : quantity;
    
    if (totalQuantity > inventory.available) {
      this.dispatchCartEvent('add_failed', { 
        reason: 'insufficient_stock', 
        available: inventory.available,
        requested: totalQuantity
      });
      return false;
    }

    const now = Date.now();
    const appliedPricing = this.calculatePricing(productId, quantity, price);

    if (existingIndex >= 0) {
      this.items[existingIndex].quantity = totalQuantity;
      this.items[existingIndex].metadata!.lastModified = now;
    } else {
      this.items.push({
        id: `${productId}_${variantId}_${now}`,
        productId,
        variantId,
        quantity,
        price: appliedPricing.finalPrice,
        originalPrice: price,
        discount: appliedPricing.discount,
        metadata: {
          addedAt: now,
          lastModified: now,
          source: 'direct'
        }
      });
    }

    this.saveCart();
    this.dispatchCartEvent('item_added', { productId, variantId, quantity });
    return true;
  }

  public removeItem(itemId: string): boolean {
    const index = this.items.findIndex(item => item.id === itemId);
    if (index >= 0) {
      const removedItem = this.items.splice(index, 1)[0];
      this.saveCart();
      this.dispatchCartEvent('item_removed', { item: removedItem });
      return true;
    }
    return false;
  }

  public updateQuantity(itemId: string, quantity: number): boolean {
    const index = this.items.findIndex(item => item.id === itemId);
    if (index >= 0) {
      const item = this.items[index];
      const inventory = this.inventory.get(item.variantId);
      
      if (!inventory || quantity > inventory.available) {
        this.dispatchCartEvent('update_failed', { 
          reason: 'insufficient_stock',
          available: inventory?.available || 0,
          requested: quantity
        });
        return false;
      }

      item.quantity = quantity;
      item.metadata!.lastModified = Date.now();
      
      // Recalculate pricing
      const appliedPricing = this.calculatePricing(item.productId, quantity, item.originalPrice);
      item.price = appliedPricing.finalPrice;
      item.discount = appliedPricing.discount;

      this.saveCart();
      this.dispatchCartEvent('quantity_updated', { itemId, quantity });
      return true;
    }
    return false;
  }

  public clearCart(): void {
    this.items = [];
    this.saveCart();
    this.dispatchCartEvent('cart_cleared');
  }

  public getItems(): CartItem[] {
    return [...this.items];
  }

  public getItemCount(): number {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  public calculateSummary(): CartSummary {
    const subtotal = this.items.reduce((total, item) => 
      total + (item.price * item.quantity), 0
    );

    const discount = this.items.reduce((total, item) => {
      if (item.discount) {
        const itemDiscount = item.discount.type === 'percentage' 
          ? (item.originalPrice * item.quantity * item.discount.value / 100)
          : (item.discount.value * item.quantity);
        return total + itemDiscount;
      }
      return total;
    }, 0);

    const weight = this.items.reduce((total, item) => 
      total + (item.quantity * 2.5), 0 // Assume 2.5kg per m²
    );

    const shipping = this.calculateShipping(subtotal, weight);
    const tax = this.calculateTax(subtotal - discount + shipping);
    const total = subtotal - discount + shipping + tax;

    return {
      subtotal,
      discount,
      shipping,
      tax,
      total,
      itemCount: this.getItemCount(),
      weight,
      estimatedDelivery: this.calculateDeliveryDate()
    };
  }

  private calculatePricing(productId: string, quantity: number, originalPrice: number) {
    let bestDiscount: { type: 'percentage' | 'fixed'; value: number; reason: string } | undefined;
    let finalPrice = originalPrice;

    // Apply best matching price rule
    const applicableRules = this.priceRules
      .filter(rule => this.isRuleApplicable(rule, productId, quantity))
      .sort((a, b) => b.priority - a.priority);

    if (applicableRules.length > 0) {
      const rule = applicableRules[0];
      if (rule.discount.type === 'percentage') {
        const discountAmount = originalPrice * rule.discount.value / 100;
        finalPrice = originalPrice - discountAmount;
        bestDiscount = {
          type: 'percentage',
          value: rule.discount.value,
          reason: rule.name
        };
      } else if (rule.discount.type === 'fixed') {
        finalPrice = Math.max(0, originalPrice - rule.discount.value);
        bestDiscount = {
          type: 'fixed',
          value: rule.discount.value,
          reason: rule.name
        };
      }
    }

    return { finalPrice, discount: bestDiscount };
  }

  private isRuleApplicable(rule: PriceRule, productId: string, quantity: number): boolean {
    const conditions = rule.conditions;
    
    if (conditions.minQuantity && quantity < conditions.minQuantity) {
      return false;
    }

    if (conditions.validFrom && new Date() < conditions.validFrom) {
      return false;
    }

    if (conditions.validTo && new Date() > conditions.validTo) {
      return false;
    }

    // Additional product/category checks would go here
    return true;
  }

  private calculateShipping(subtotal: number, weight: number): number {
    // Free shipping over £75
    if (subtotal >= 7500) return 0;
    
    // Standard shipping rates
    if (weight <= 25) return 595; // £5.95
    if (weight <= 50) return 995; // £9.95
    return 1495; // £14.95 for heavy orders
  }

  private calculateTax(taxableAmount: number): number {
    return Math.round(taxableAmount * 0.2); // 20% VAT
  }

  private calculateDeliveryDate(): string {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + 3); // 3 business days
    
    return deliveryDate.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });
  }

  public getShippingOptions(weight: number, value: number): ShippingOption[] {
    return [
      {
        id: 'standard',
        name: 'Standard Delivery',
        description: '3-5 business days',
        price: value >= 7500 ? 0 : 595,
        estimatedDays: 4,
        carrier: 'DPD',
        trackingIncluded: true,
        insured: true
      },
      {
        id: 'express',
        name: 'Express Delivery',
        description: '1-2 business days',
        price: weight <= 25 ? 1295 : 1995,
        estimatedDays: 1,
        carrier: 'DPD Express',
        trackingIncluded: true,
        insured: true
      },
      {
        id: 'saturday',
        name: 'Saturday Delivery',
        description: 'Next Saturday delivery',
        price: 1995,
        estimatedDays: 2,
        carrier: 'DPD Saturday',
        trackingIncluded: true,
        insured: true
      }
    ];
  }

  public getInventoryStatus(variantId: string): InventoryStatus | null {
    return this.inventory.get(variantId) || null;
  }

  public reserveInventory(items: CartItem[]): Promise<boolean> {
    // In production, this would make API calls to reserve inventory
    return new Promise((resolve) => {
      setTimeout(() => {
        items.forEach(item => {
          const inventory = this.inventory.get(item.variantId);
          if (inventory) {
            inventory.available -= item.quantity;
            inventory.reserved += item.quantity;
          }
        });
        resolve(true);
      }, 100);
    });
  }

  public abandonedCartTracking() {
    // Track cart abandonment for recovery campaigns
    const abandonedData = {
      items: this.items,
      timestamp: Date.now(),
      value: this.calculateSummary().total,
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    // In production, send to analytics
    localStorage.setItem('abandoned_cart', JSON.stringify(abandonedData));
    
    // Schedule abandonment email/notification
    setTimeout(() => {
      this.dispatchCartEvent('cart_abandoned', abandonedData);
    }, 30 * 60 * 1000); // 30 minutes
  }
}

// Export singleton instance
export const cartManager = new AdvancedCartManager();

// Utility functions
export const formatPrice = (priceInPence: number, currency: string = 'GBP'): string => {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(priceInPence / 100);
};

export const calculateSavings = (originalPrice: number, salePrice: number): number => {
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
};