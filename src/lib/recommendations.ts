import type { TileProduct } from './types';

// User behavior tracking interfaces
export interface UserBehavior {
  productViews: Record<string, number>;
  categoryViews: Record<string, number>;
  searchQueries: string[];
  wishlistItems: string[];
  purchaseHistory: string[];
  sessionStartTime: number;
  lastActivity: number;
  currentPage?: string;
}

export interface RecommendationContext {
  userBehavior?: UserBehavior;
  currentPage?: string;
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  season?: 'spring' | 'summer' | 'autumn' | 'winter';
  device?: 'mobile' | 'tablet' | 'desktop';
}

// Enhanced recommendation algorithms and utilities
export interface RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit?: number
  ): TileProduct[];
}

// User behavior tracking utilities
export class BehaviorTracker {
  private static STORAGE_KEY = 'tile-amore-user-behavior';
  private static SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

  static getUserBehavior(): UserBehavior {
    if (typeof window === 'undefined') {
      return this.getDefaultBehavior();
    }

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const behavior = JSON.parse(stored);
        // Check if session is still valid
        if (Date.now() - behavior.lastActivity < this.SESSION_TIMEOUT) {
          return behavior;
        }
      }
    } catch (error) {
      console.error('Error loading user behavior:', error);
    }

    return this.getDefaultBehavior();
  }

  static updateUserBehavior(updates: Partial<UserBehavior>): void {
    if (typeof window === 'undefined') return;

    const current = this.getUserBehavior();
    const updated = {
      ...current,
      ...updates,
      lastActivity: Date.now()
    };

    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('Error saving user behavior:', error);
    }
  }

  static trackProductView(productId: string): void {
    const behavior = this.getUserBehavior();
    behavior.productViews[productId] = (behavior.productViews[productId] || 0) + 1;
    this.updateUserBehavior(behavior);
  }

  static trackCategoryView(category: string): void {
    const behavior = this.getUserBehavior();
    behavior.categoryViews[category] = (behavior.categoryViews[category] || 0) + 1;
    this.updateUserBehavior(behavior);
  }

  static trackSearch(query: string): void {
    const behavior = this.getUserBehavior();
    behavior.searchQueries.unshift(query);
    behavior.searchQueries = behavior.searchQueries.slice(0, 20); // Keep last 20
    this.updateUserBehavior(behavior);
  }

  private static getDefaultBehavior(): UserBehavior {
    return {
      productViews: {},
      categoryViews: {},
      searchQueries: [],
      wishlistItems: [],
      purchaseHistory: [],
      sessionStartTime: Date.now(),
      lastActivity: Date.now()
    };
  }
}

// Enhanced AI-powered recommendation engines
export class AIStyleBasedRecommendations implements RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 4
  ): TileProduct[] {
    return allProducts
      .filter(product => product.id !== currentProduct.id)
      .map(product => ({
        product,
        score: this.calculateStyleSimilarity(currentProduct, product, context)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.product);
  }

  private calculateStyleSimilarity(
    current: TileProduct, 
    candidate: TileProduct,
    context?: RecommendationContext
  ): number {
    let score = 0;
    
    // Base style similarity
    if (current.style === candidate.style) score += 40;
    if (current.colour.some(c => candidate.colour.includes(c))) score += 20;
    if (current.room.some(r => candidate.room.includes(r))) score += 25;
    if (current.material === candidate.material) score += 15;
    
    // AI enhancements with user behavior
    if (context?.userBehavior) {
      const behavior = context.userBehavior;
      
      // Boost based on viewing history
      const viewCount = behavior.productViews[candidate.id] || 0;
      score += Math.min(viewCount * 5, 20);
      
      // Boost based on category preferences
      const categoryViews = candidate.room.reduce((total, room) => total + (behavior.categoryViews[room] || 0), 0);
      score += Math.min(categoryViews * 2, 10);
      
      // Boost if in wishlist (simple ID check)
      if (behavior.wishlistItems.includes(candidate.id)) {
        score += 15;
      }
    }

    // Time-based adjustments
    if (context?.timeOfDay) {
      if (context.timeOfDay === 'evening' && candidate.colour.some(c => c.toLowerCase().includes('dark'))) score += 5;
      if (context.timeOfDay === 'morning' && candidate.colour.some(c => c.toLowerCase().includes('light'))) score += 5;
    }

    // Seasonal adjustments
    if (context?.season) {
      if (context.season === 'winter' && candidate.colour.some(c => c.toLowerCase().includes('warm'))) score += 5;
      if (context.season === 'summer' && candidate.colour.some(c => c.toLowerCase().includes('cool'))) score += 5;
    }

    // Price similarity bonus
    const priceDiff = Math.abs(current.pricePerM2GBP - candidate.pricePerM2GBP);
    const priceRatio = priceDiff / current.pricePerM2GBP;
    if (priceRatio < 0.3) score += 10;
    else if (priceRatio < 0.5) score += 5;

    return score;
  }
}

export class BehavioralRecommendations implements RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 4
  ): TileProduct[] {
    if (!context?.userBehavior) {
      return [];
    }

    const behavior = context.userBehavior;
    const recommendations = new Map<string, number>();

    // Score based on viewing patterns
    for (const [productId, views] of Object.entries(behavior.productViews)) {
      if (productId === currentProduct.id) continue;
      
      const product = allProducts.find(p => p.id === productId);
      if (!product) continue;

      let score = views * 10;

      // Boost if viewed multiple times in recent session
      if (views > 2) score += 20;
      
      // Boost if same category as current product
      if (product.room.some(r => currentProduct.room.includes(r))) score += 15;
      if (product.style.some(s => currentProduct.style.includes(s))) score += 10;

      recommendations.set(productId, score);
    }

    // Add products from preferred categories
    for (const [category, views] of Object.entries(behavior.categoryViews)) {
      const categoryProducts = allProducts.filter(p => 
        p.room.includes(category) && 
        p.id !== currentProduct.id &&
        !recommendations.has(p.id)
      );

      categoryProducts.forEach(product => {
        const score = views * 5;
        recommendations.set(product.id, score);
      });
    }

    // Convert to sorted array
    return Array.from(recommendations.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => allProducts.find(p => p.id === id)!)
      .filter(Boolean);
  }
}

export class CustomersBoughtTogetherRecommendations implements RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 4
  ): TileProduct[] {
    // Simulate "customers who bought this also bought" data
    const associations = this.getProductAssociations(currentProduct, allProducts);
    
    return associations
      .filter(product => product.id !== currentProduct.id)
      .slice(0, limit);
  }

  private getProductAssociations(current: TileProduct, allProducts: TileProduct[]): TileProduct[] {
    // Simulate purchase associations based on complementary patterns
    const complementaryProducts = allProducts.filter(product => {
      if (product.id === current.id) return false;

      // Same room but different style for variety
      if (product.room.some(r => current.room.includes(r)) && !product.style.some(s => current.style.includes(s))) return true;
      
      // Complementary rooms (e.g., kitchen + dining)
      const roomPairs = [
        ['kitchen', 'dining-room'],
        ['bathroom', 'powder-room'],
        ['living-room', 'entryway']
      ];
      
      const isComplementaryRoom = roomPairs.some(([room1, room2]) =>
        (current.room.includes(room1) && product.room.includes(room2)) ||
        (current.room.includes(room2) && product.room.includes(room1))
      );
      
      if (isComplementaryRoom) return true;

      // Similar price range for coordinated purchases
      const priceDiff = Math.abs(current.pricePerM2GBP - product.pricePerM2GBP);
      const priceRatio = priceDiff / current.pricePerM2GBP;
      if (priceRatio < 0.4 && product.material === current.material) return true;

      return false;
    });

    // Sort by relevance score
    return complementaryProducts
      .map(product => ({
        product,
        score: this.calculateAssociationScore(current, product)
      }))
      .sort((a, b) => b.score - a.score)
      .map(item => item.product);
  }

  private calculateAssociationScore(current: TileProduct, candidate: TileProduct): number {
    let score = 0;

    // Room compatibility
    if (candidate.room.some(r => current.room.includes(r))) score += 30;
    
    // Material compatibility
    if (candidate.material === current.material) score += 25;
    
    // Price range compatibility
    const priceDiff = Math.abs(current.pricePerM2GBP - candidate.pricePerM2GBP);
    const priceRatio = priceDiff / current.pricePerM2GBP;
    if (priceRatio < 0.2) score += 20;
    else if (priceRatio < 0.4) score += 10;

    // Style contrast for variety (opposite of similarity)
    if (!candidate.style.some(s => current.style.includes(s))) score += 15;

    // Add some randomness to simulate real purchase data
    score += Math.random() * 10;

    return score;
  }
}

// Legacy recommendation engines (updated for compatibility)
export class PriceBasedRecommendations implements RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 4
  ): TileProduct[] {
    const priceRange = currentProduct.pricePerM2GBP * 0.3;
    const minPrice = currentProduct.pricePerM2GBP - priceRange;
    const maxPrice = currentProduct.pricePerM2GBP + priceRange;

    return allProducts
      .filter(product => 
        product.id !== currentProduct.id &&
        product.pricePerM2GBP >= minPrice &&
        product.pricePerM2GBP <= maxPrice
      )
      .sort((a, b) => {
        const aDiff = Math.abs(a.pricePerM2GBP - currentProduct.pricePerM2GBP);
        const bDiff = Math.abs(b.pricePerM2GBP - currentProduct.pricePerM2GBP);
        return aDiff - bDiff;
      })
      .slice(0, limit);
  }
}

export class ComplementaryRecommendations implements RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 4
  ): TileProduct[] {
    const complementaryStyles = currentProduct.style.flatMap(style => this.getComplementaryStyles(style));
    
    return allProducts
      .filter(product => 
        product.id !== currentProduct.id &&
        product.style.some(s => complementaryStyles.includes(s))
      )
      .slice(0, limit);
  }

  private getComplementaryStyles(currentStyle: string): string[] {
    const styleMap: Record<string, string[]> = {
      'modern': ['minimalist', 'contemporary', 'industrial'],
      'traditional': ['classic', 'vintage', 'rustic'],
      'minimalist': ['modern', 'contemporary', 'Scandinavian'],
      'rustic': ['farmhouse', 'traditional', 'vintage'],
      'contemporary': ['modern', 'minimalist', 'transitional']
    };

    return styleMap[currentStyle] || [];
  }
}

export class RoomBasedRecommendations implements RecommendationEngine {
  getRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 4
  ): TileProduct[] {
    return allProducts
      .filter(product => 
        product.id !== currentProduct.id &&
        product.room.some(r => currentProduct.room.includes(r))
      )
      .slice(0, limit);
  }
}

// Enhanced recommendation service with AI capabilities
export class RecommendationService {
  private engines: Map<string, RecommendationEngine>;

  constructor() {
    this.engines = new Map();
    this.engines.set('ai-style', new AIStyleBasedRecommendations());
    this.engines.set('behavioral', new BehavioralRecommendations());
    this.engines.set('customers-bought', new CustomersBoughtTogetherRecommendations());
    this.engines.set('price', new PriceBasedRecommendations());
    this.engines.set('complementary', new ComplementaryRecommendations());
    this.engines.set('room', new RoomBasedRecommendations());
  }

  getRecommendations(
    type: string,
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit?: number
  ): TileProduct[] {
    const engine = this.engines.get(type);
    if (!engine) {
      console.warn(`Unknown recommendation type: ${type}`);
      return [];
    }

    return engine.getRecommendations(currentProduct, allProducts, context, limit);
  }

  getMixedRecommendations(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext,
    limit: number = 8
  ): TileProduct[] {
    const recommendations = new Set<TileProduct>();
    const targetPerType = Math.ceil(limit / 4);

    // Get AI-powered style recommendations (priority)
    const aiStyleRecs = this.getRecommendations('ai-style', currentProduct, allProducts, context, targetPerType);
    aiStyleRecs.forEach(rec => recommendations.add(rec));

    // Get behavioral recommendations if user data available
    if (context?.userBehavior) {
      const behavioralRecs = this.getRecommendations('behavioral', currentProduct, allProducts, context, targetPerType);
      behavioralRecs.forEach(rec => recommendations.add(rec));
    }

    // Get "customers also bought" recommendations
    const customerRecs = this.getRecommendations('customers-bought', currentProduct, allProducts, context, targetPerType);
    customerRecs.forEach(rec => recommendations.add(rec));

    // Fill remaining with price-based if needed
    if (recommendations.size < limit) {
      const priceRecs = this.getRecommendations('price', currentProduct, allProducts, context, limit - recommendations.size);
      priceRecs.forEach(rec => recommendations.add(rec));
    }

    return Array.from(recommendations).slice(0, limit);
  }

  getFrequentlyBoughtTogether(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext
  ): TileProduct[] {
    return this.getRecommendations('customers-bought', currentProduct, allProducts, context, 3);
  }

  getCompleteTheLook(
    currentProduct: TileProduct,
    allProducts: TileProduct[],
    context?: RecommendationContext
  ): TileProduct[] {
    const lookProducts: TileProduct[] = [];
    
    // Get different sizes of the same product
    const sameSeries = allProducts.filter(p => 
      p.id !== currentProduct.id &&
      p.style.some(s => currentProduct.style.includes(s)) &&
      p.material === currentProduct.material &&
      p.colour.some(c => currentProduct.colour.includes(c)) &&
      p.size !== currentProduct.size
    );
    
    lookProducts.push(...sameSeries.slice(0, 2));
    
    // Get complementary products from the same room
    const complementaryInRoom = allProducts.filter(p =>
      p.id !== currentProduct.id &&
      p.room.some(r => currentProduct.room.includes(r)) &&
      p.style.some(s => currentProduct.style.includes(s)) &&
      (p.material !== currentProduct.material || !p.colour.some(c => currentProduct.colour.includes(c)))
    );
    
    lookProducts.push(...complementaryInRoom.slice(0, 2));
    
    return lookProducts.slice(0, 4);
  }
}

// Export singleton instance
export const recommendationService = new RecommendationService();

// Utility functions for recommendation tracking
export function getRecommendationContext(): RecommendationContext {
  const userBehavior = BehaviorTracker.getUserBehavior();
  const hour = new Date().getHours();
  const month = new Date().getMonth();
  
  let timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  if (hour < 6) timeOfDay = 'night';
  else if (hour < 12) timeOfDay = 'morning';
  else if (hour < 18) timeOfDay = 'afternoon';
  else timeOfDay = 'evening';
  
  let season: 'spring' | 'summer' | 'autumn' | 'winter';
  if (month >= 2 && month <= 4) season = 'spring';
  else if (month >= 5 && month <= 7) season = 'summer';
  else if (month >= 8 && month <= 10) season = 'autumn';
  else season = 'winter';

  const device = typeof window !== 'undefined' ? 
    (window.innerWidth < 768 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop') : 
    'desktop';

  return {
    userBehavior,
    timeOfDay,
    season,
    device
  };
}