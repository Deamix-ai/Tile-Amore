// Comparison store for managing product comparisons
import type { TileProduct } from '../lib/types.js';

export interface ComparisonState {
  items: TileProduct[];
  isOpen: boolean;
  maxItems: number;
}

class ComparisonStore {
  private state: ComparisonState = {
    items: [],
    isOpen: false,
    maxItems: 4 // Maximum products to compare
  };

  private listeners: Set<() => void> = new Set();
  private storageKey = 'tile-amore-comparison';

  constructor() {
    // Load from localStorage on initialization
    if (typeof window !== 'undefined') {
      this.loadFromStorage();
    }
  }

  // Subscribe to state changes
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Get current state
  getState(): ComparisonState {
    return { ...this.state };
  }

  // Add product to comparison
  addToComparison(product: TileProduct): boolean {
    if (this.state.items.length >= this.state.maxItems) {
      return false; // Cannot add more items
    }

    if (this.state.items.some(item => item.id === product.id)) {
      return false; // Already in comparison
    }

    this.state.items.push(product);
    this.saveToStorage();
    this.notifyListeners();
    return true;
  }

  // Remove product from comparison
  removeFromComparison(productId: string): void {
    this.state.items = this.state.items.filter(item => item.id !== productId);
    this.saveToStorage();
    this.notifyListeners();
  }

  // Clear all comparisons
  clearComparison(): void {
    this.state.items = [];
    this.saveToStorage();
    this.notifyListeners();
  }

  // Check if product is in comparison
  isInComparison(productId: string): boolean {
    return this.state.items.some(item => item.id === productId);
  }

  // Toggle comparison panel visibility
  togglePanel(): void {
    this.state.isOpen = !this.state.isOpen;
    this.notifyListeners();
  }

  // Open comparison panel
  openPanel(): void {
    this.state.isOpen = true;
    this.notifyListeners();
  }

  // Close comparison panel
  closePanel(): void {
    this.state.isOpen = false;
    this.notifyListeners();
  }

  // Get comparison count
  getCount(): number {
    return this.state.items.length;
  }

  // Check if comparison is full
  isFull(): boolean {
    return this.state.items.length >= this.state.maxItems;
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }

  private saveToStorage(): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.state.items));
      } catch (error) {
        console.warn('Failed to save comparison to localStorage:', error);
      }
    }
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const items = JSON.parse(stored);
        if (Array.isArray(items)) {
          this.state.items = items.slice(0, this.state.maxItems); // Ensure we don't exceed max
        }
      }
    } catch (error) {
      console.warn('Failed to load comparison from localStorage:', error);
    }
  }
}

// Export singleton instance
export const comparisonStore = new ComparisonStore();