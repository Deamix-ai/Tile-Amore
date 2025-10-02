// Delivery calculation utilities
import { config } from './config';

export interface DeliveryInfo {
  cost: number;
  freeThreshold: number;
  currency: string;
  note?: string;
  isFree: boolean;
  amountToFreeDelivery?: number;
}

export interface CartItem {
  brand?: string;
  pricePerM2GBP: number;
  quantity: number;
  totalPrice: number;
}

export interface DeliveryCalculation {
  totalDeliveryCost: number;
  deliveryByBrand: Record<string, DeliveryInfo>;
  overallFreeThreshold?: number;
  amountToFreeDelivery?: number;
  hasMultipleBrands: boolean;
}

/**
 * Get delivery rules for a specific brand
 */
export function getDeliveryRulesForBrand(brand?: string): DeliveryInfo {
  if (!brand) {
    const defaultRules = config.delivery.default;
    return {
      ...defaultRules,
      isFree: false,
    };
  }

  // Check if brand has specific delivery rules
  const brandRules = (config.delivery.brands as Record<string, any>)[brand];
  if (brandRules) {
    return {
      ...brandRules,
      isFree: false,
    };
  }

  // Fall back to default rules
  const defaultRules = config.delivery.default;
  return {
    ...defaultRules,
    isFree: false,
  };
}

/**
 * Calculate delivery cost for a single item
 */
export function calculateItemDelivery(item: CartItem): DeliveryInfo {
  const rules = getDeliveryRulesForBrand(item.brand);
  const isFree = item.totalPrice >= rules.freeThreshold;
  
  return {
    ...rules,
    isFree,
    cost: isFree ? 0 : rules.cost,
    amountToFreeDelivery: isFree ? 0 : Math.max(0, rules.freeThreshold - item.totalPrice),
  };
}

/**
 * Calculate delivery costs for an entire cart
 * Groups items by brand and calculates delivery per brand
 */
export function calculateCartDelivery(items: CartItem[]): DeliveryCalculation {
  if (items.length === 0) {
    return {
      totalDeliveryCost: 0,
      deliveryByBrand: {},
      hasMultipleBrands: false,
    };
  }

  // Group items by brand
  const itemsByBrand: Record<string, CartItem[]> = {};
  
  items.forEach(item => {
    const brand = item.brand || 'default';
    if (!itemsByBrand[brand]) {
      itemsByBrand[brand] = [];
    }
    itemsByBrand[brand].push(item);
  });

  const deliveryByBrand: Record<string, DeliveryInfo> = {};
  let totalDeliveryCost = 0;

  // Calculate delivery for each brand
  Object.entries(itemsByBrand).forEach(([brand, brandItems]) => {
    const brandTotal = brandItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const rules = getDeliveryRulesForBrand(brand === 'default' ? undefined : brand);
    
    const isFree = brandTotal >= rules.freeThreshold;
    const deliveryCost = isFree ? 0 : rules.cost;
    
    deliveryByBrand[brand] = {
      ...rules,
      isFree,
      cost: deliveryCost,
      amountToFreeDelivery: isFree ? 0 : Math.max(0, rules.freeThreshold - brandTotal),
    };
    
    totalDeliveryCost += deliveryCost;
  });

  const hasMultipleBrands = Object.keys(itemsByBrand).length > 1;

  return {
    totalDeliveryCost,
    deliveryByBrand,
    hasMultipleBrands,
  };
}

/**
 * Format delivery cost for display
 */
export function formatDeliveryCost(cost: number, currency: string = 'GBP'): string {
  if (cost === 0) return 'Free';
  
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: currency,
  }).format(cost);
}

/**
 * Get delivery message for display
 */
export function getDeliveryMessage(deliveryInfo: DeliveryInfo): string {
  if (deliveryInfo.isFree) {
    return 'Free delivery';
  }
  
  const costFormatted = formatDeliveryCost(deliveryInfo.cost, deliveryInfo.currency);
  const thresholdFormatted = formatDeliveryCost(deliveryInfo.freeThreshold, deliveryInfo.currency);
  
  if (deliveryInfo.amountToFreeDelivery && deliveryInfo.amountToFreeDelivery > 0) {
    const amountNeededFormatted = formatDeliveryCost(deliveryInfo.amountToFreeDelivery, deliveryInfo.currency);
    return `${costFormatted} delivery (Free over ${thresholdFormatted} - Add ${amountNeededFormatted} more)`;
  }
  
  return `${costFormatted} delivery (Free over ${thresholdFormatted})`;
}

/**
 * Check if a brand has premium delivery costs
 */
export function isPremiumDeliveryBrand(brand?: string): boolean {
  if (!brand) return false;
  
  const rules = getDeliveryRulesForBrand(brand);
  return rules.cost > config.delivery.default.cost;
}

/**
 * Get all brand delivery rules for comparison
 */
export function getAllBrandDeliveryRules(): Record<string, DeliveryInfo> {
  const allRules: Record<string, DeliveryInfo> = {
    'Default': {
      ...config.delivery.default,
      isFree: false,
    }
  };
  
  Object.entries(config.delivery.brands).forEach(([brand, rules]) => {
    allRules[brand] = {
      ...rules,
      isFree: false,
    };
  });
  
  return allRules;
}