// Wishlist functionality with localStorage persistence
import type { TileProduct } from './types';

export interface WishlistItem {
  product: TileProduct;
  dateAdded: string;
}

const WISHLIST_STORAGE_KEY = 'tile-amore-wishlist';

/**
 * Get all wishlist items
 */
export function getWishlistItems(): WishlistItem[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading wishlist:', error);
    return [];
  }
}

/**
 * Add item to wishlist
 */
export function addToWishlist(product: TileProduct): void {
  if (typeof window === 'undefined') return;
  
  const wishlist = getWishlistItems();
  const existingIndex = wishlist.findIndex(item => item.product.id === product.id);
  
  if (existingIndex === -1) {
    const newItem: WishlistItem = {
      product,
      dateAdded: new Date().toISOString(),
    };
    
    wishlist.push(newItem);
    saveWishlist(wishlist);
    
    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('wishlist:add', {
      detail: { product, wishlistCount: wishlist.length }
    }));
  }
}

/**
 * Remove item from wishlist
 */
export function removeFromWishlist(productId: string): void {
  if (typeof window === 'undefined') return;
  
  const wishlist = getWishlistItems();
  const filteredWishlist = wishlist.filter(item => item.product.id !== productId);
  
  if (filteredWishlist.length !== wishlist.length) {
    saveWishlist(filteredWishlist);
    
    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('wishlist:remove', {
      detail: { productId, wishlistCount: filteredWishlist.length }
    }));
  }
}

/**
 * Toggle item in wishlist
 */
export function toggleWishlist(product: TileProduct): boolean {
  const isWishlisted = isInWishlist(product.id);
  
  if (isWishlisted) {
    removeFromWishlist(product.id);
    return false;
  } else {
    addToWishlist(product);
    return true;
  }
}

/**
 * Check if item is in wishlist
 */
export function isInWishlist(productId: string): boolean {
  const wishlist = getWishlistItems();
  return wishlist.some(item => item.product.id === productId);
}

/**
 * Get wishlist count
 */
export function getWishlistCount(): number {
  return getWishlistItems().length;
}

/**
 * Clear entire wishlist
 */
export function clearWishlist(): void {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem(WISHLIST_STORAGE_KEY);
  
  // Dispatch custom event
  window.dispatchEvent(new CustomEvent('wishlist:clear', {
    detail: { wishlistCount: 0 }
  }));
}

/**
 * Save wishlist to localStorage
 */
function saveWishlist(wishlist: WishlistItem[]): void {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  } catch (error) {
    console.error('Error saving wishlist:', error);
  }
}

/**
 * Get wishlist items by category
 */
export function getWishlistByCategory(): Record<string, WishlistItem[]> {
  const wishlist = getWishlistItems();
  const byCategory: Record<string, WishlistItem[]> = {};
  
  wishlist.forEach(item => {
    const category = item.product.style[0] || 'Other';
    if (!byCategory[category]) {
      byCategory[category] = [];
    }
    byCategory[category].push(item);
  });
  
  return byCategory;
}

/**
 * Export wishlist as shareable data
 */
export function exportWishlist(): {
  items: Array<{
    id: string;
    title: string;
    handle: string;
    price: number;
    dateAdded: string;
  }>;
  totalItems: number;
  totalValue: number;
} {
  const wishlist = getWishlistItems();
  
  const items = wishlist.map(item => ({
    id: item.product.id,
    title: item.product.title,
    handle: item.product.handle,
    price: item.product.pricePerM2GBP,
    dateAdded: item.dateAdded,
  }));
  
  const totalValue = items.reduce((sum, item) => sum + item.price, 0);
  
  return {
    items,
    totalItems: items.length,
    totalValue,
  };
}

/**
 * Generate shareable wishlist URL
 */
export function generateShareableUrl(): string {
  const wishlist = exportWishlist();
  if (wishlist.totalItems === 0) return '';
  
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const productIds = wishlist.items.map(item => item.id).join(',');
  
  return `${baseUrl}/wishlist/shared?products=${encodeURIComponent(productIds)}`;
}

/**
 * Create email share content
 */
export function createEmailShareContent(): {
  subject: string;
  body: string;
} {
  const wishlist = exportWishlist();
  
  const subject = `Check out my tile wishlist from Tile Amore (${wishlist.totalItems} tiles)`;
  
  const productList = wishlist.items
    .slice(0, 5) // Limit to first 5 items
    .map(item => `• ${item.title} - £${item.price.toFixed(2)}/m²`)
    .join('\n');
  
  const body = `Hi!

I've been browsing tiles on Tile Amore and thought you might like to see my wishlist.

${productList}${wishlist.totalItems > 5 ? `\n... and ${wishlist.totalItems - 5} more tiles` : ''}

Total items: ${wishlist.totalItems}
Estimated total value: £${wishlist.totalValue.toFixed(2)}

View the full wishlist here: ${generateShareableUrl()}

Happy tiling!
From Tile Amore - Premium Tiles for Your Space`;

  return { subject, body };
}

/**
 * Share via Web Share API or fallback
 */
export async function shareWishlist(method: 'native' | 'email' | 'link' = 'native'): Promise<boolean> {
  const wishlist = exportWishlist();
  
  if (wishlist.totalItems === 0) {
    throw new Error('Cannot share empty wishlist');
  }
  
  const shareUrl = generateShareableUrl();
  const title = `My Tile Wishlist - ${wishlist.totalItems} tiles from Tile Amore`;
  const text = `Check out my tile wishlist featuring ${wishlist.totalItems} beautiful tiles with a total value of £${wishlist.totalValue.toFixed(2)}`;
  
  switch (method) {
    case 'native':
      if (navigator.share) {
        try {
          await navigator.share({
            title,
            text,
            url: shareUrl,
          });
          return true;
        } catch (error) {
          // User cancelled or error occurred, try email fallback
          return shareWishlist('email');
        }
      } else {
        // No native sharing, try email
        return shareWishlist('email');
      }
      
    case 'email':
      const emailContent = createEmailShareContent();
      const mailtoUrl = `mailto:?subject=${encodeURIComponent(emailContent.subject)}&body=${encodeURIComponent(emailContent.body)}`;
      
      if (typeof window !== 'undefined') {
        window.location.href = mailtoUrl;
        return true;
      }
      return false;
      
    case 'link':
      if (typeof window !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(shareUrl);
          return true;
        } catch (error) {
          console.error('Failed to copy to clipboard:', error);
          return false;
        }
      }
      return false;
      
    default:
      return false;
  }
}

/**
 * Parse shared wishlist from URL parameters
 */
export function parseSharedWishlist(productIds: string): string[] {
  try {
    return productIds.split(',').filter(id => id.trim().length > 0);
  } catch (error) {
    console.error('Error parsing shared wishlist:', error);
    return [];
  }
}

/**
 * Create a named collection from current wishlist
 */
export function saveAsCollection(name: string): void {
  if (typeof window === 'undefined') return;
  
  const wishlist = getWishlistItems();
  if (wishlist.length === 0) return;
  
  const collections = getSavedCollections();
  const collection = {
    id: Date.now().toString(),
    name,
    items: wishlist,
    createdAt: new Date().toISOString(),
  };
  
  collections.push(collection);
  localStorage.setItem('tile-amore-collections', JSON.stringify(collections));
  
  // Dispatch event
  window.dispatchEvent(new CustomEvent('collection:save', {
    detail: { collection }
  }));
}

/**
 * Get saved collections
 */
export function getSavedCollections(): Array<{
  id: string;
  name: string;
  items: WishlistItem[];
  createdAt: string;
}> {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem('tile-amore-collections');
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading collections:', error);
    return [];
  }
}

/**
 * Load collection into current wishlist
 */
export function loadCollection(collectionId: string): void {
  const collections = getSavedCollections();
  const collection = collections.find(c => c.id === collectionId);
  
  if (collection) {
    // Clear current wishlist and load collection items
    clearWishlist();
    collection.items.forEach(item => {
      addToWishlist(item.product);
    });
    
    // Dispatch event
    window.dispatchEvent(new CustomEvent('collection:load', {
      detail: { collection }
    }));
  }
}

/**
 * Move wishlist items to cart
 */
export function moveWishlistToCart(productIds?: string[]): void {
  const wishlist = getWishlistItems();
  const itemsToMove = productIds 
    ? wishlist.filter(item => productIds.includes(item.product.id))
    : wishlist;
  
  // Dispatch event to add items to cart
  itemsToMove.forEach(item => {
    window.dispatchEvent(new CustomEvent('cart:add', {
      detail: {
        product: item.product,
        quantity: 1,
        source: 'wishlist'
      }
    }));
  });
  
  // Remove moved items from wishlist
  if (productIds) {
    productIds.forEach(id => removeFromWishlist(id));
  } else {
    clearWishlist();
  }
}