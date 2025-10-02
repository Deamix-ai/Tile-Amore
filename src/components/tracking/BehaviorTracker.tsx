import { useEffect } from 'react';
import { BehaviorTracker } from '../../lib/recommendations';
import type { TileProduct } from '../../lib/types';

interface BehaviorTrackerProps {
  product?: TileProduct;
  category?: string;
  searchQuery?: string;
  page?: string;
}

export function BehaviorTrackerComponent({ 
  product, 
  category, 
  searchQuery, 
  page 
}: BehaviorTrackerProps) {
  useEffect(() => {
    // Track product view
    if (product) {
      BehaviorTracker.trackProductView(product.id);
    }

    // Track category view
    if (category) {
      BehaviorTracker.trackCategoryView(category);
    }

    // Track search query
    if (searchQuery) {
      BehaviorTracker.trackSearch(searchQuery);
    }

    // Update current page context
    if (page) {
      BehaviorTracker.updateUserBehavior({ currentPage: page });
    }
  }, [product?.id, category, searchQuery, page]);

  // This component doesn't render anything visible
  return null;
}

// Hook for manual behavior tracking
export function useBehaviorTracking() {
  return {
    trackProductView: BehaviorTracker.trackProductView,
    trackCategoryView: BehaviorTracker.trackCategoryView,
    trackSearch: BehaviorTracker.trackSearch,
    updateBehavior: BehaviorTracker.updateUserBehavior,
    getBehavior: BehaviorTracker.getUserBehavior
  };
}