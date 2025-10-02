import React, { useState, useEffect } from 'react';
import { getWishlistItems, removeFromWishlist, clearWishlist } from '../../lib/wishlist';
import { trackEvent } from '../../lib/analytics';
import type { WishlistItem } from '../../lib/wishlist';

const WishlistManager: React.FC = () => {
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'dateAdded'>('dateAdded');
  const [isLoading, setIsLoading] = useState(true);

  // Load wishlist on mount
  useEffect(() => {
    loadWishlist();
  }, []);

  // Listen for wishlist updates
  useEffect(() => {
    const handleWishlistUpdate = () => {
      loadWishlist();
    };

    window.addEventListener('wishlist:add', handleWishlistUpdate);
    window.addEventListener('wishlist:remove', handleWishlistUpdate);
    window.addEventListener('wishlist:clear', handleWishlistUpdate);

    return () => {
      window.removeEventListener('wishlist:add', handleWishlistUpdate);
      window.removeEventListener('wishlist:remove', handleWishlistUpdate);
      window.removeEventListener('wishlist:clear', handleWishlistUpdate);
    };
  }, []);

  const loadWishlist = () => {
    setIsLoading(true);
    try {
      const items = getWishlistItems();
      // Filter by category if not 'all'
      if (selectedCategory !== 'all') {
        const filtered = items.filter(item => 
          item.product.style.includes(selectedCategory)
        );
        setWishlistItems(filtered);
      } else {
        setWishlistItems(items);
      }
    } catch (error) {
      console.error('Error loading wishlist:', error);
      setWishlistItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Update wishlist when category changes
  useEffect(() => {
    loadWishlist();
  }, [selectedCategory]);

  const handleRemoveItem = (productId: string) => {
    const item = wishlistItems.find(item => item.product.id === productId);
    if (item) {
      removeFromWishlist(productId);
      trackEvent({
        event: 'remove_from_wishlist',
        category: 'Engagement',
        action: 'remove_from_wishlist',
        label: item.product.title,
        customParameters: {
          product_id: productId,
          source: 'wishlist_page',
        },
      });
    }
  };

  const handleClearWishlist = () => {
    if (confirm('Are you sure you want to clear your entire wishlist?')) {
      clearWishlist();
      trackEvent({
        event: 'clear_wishlist',
        category: 'Engagement',
        action: 'clear',
        label: 'wishlist_clear_all',
      });
    }
  };

  const sortedItems = [...wishlistItems].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.product.title.localeCompare(b.product.title);
      case 'price':
        return a.product.pricePerM2GBP - b.product.pricePerM2GBP;
      case 'dateAdded':
      default:
        // For now, return 0 as we don't have addedAt property yet
        return 0;
    }
  });

  // Get unique categories
  const categories = ['all', ...new Set(wishlistItems.flatMap(item => item.product.style))];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading your wishlist...</span>
      </div>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Your wishlist is empty</h3>
        <p className="text-gray-600 mb-6">Start browsing our tiles and save your favorites here</p>
        <a 
          href="/tiles" 
          className="inline-flex items-center bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-12 px-6 py-3 rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Browse Tiles
        </a>
      </div>
    );
  }

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-4">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              id="category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label htmlFor="sort" className="block text-sm font-medium text-gray-700 mb-1">Sort by</label>
            <select
              id="sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'price' | 'dateAdded')}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="dateAdded">Date Added</option>
              <option value="name">Name</option>
              <option value="price">Price</option>
            </select>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-600">
            {wishlistItems.length} item{wishlistItems.length !== 1 ? 's' : ''}
          </span>
          <button
            onClick={handleClearWishlist}
            className="text-sm text-red-600 hover:text-red-700 font-medium"
            disabled={wishlistItems.length === 0}
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Wishlist Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {sortedItems.map((item) => (
          <div key={item.product.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
            <div className="aspect-square relative">
              <img
                src={item.product.images[0]?.url || '/placeholder-tile.jpg'}
                alt={item.product.title}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <button
                onClick={() => handleRemoveItem(item.product.id)}
                className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                aria-label={`Remove ${item.product.title} from wishlist`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-4">
              <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{item.product.title}</h3>
              <p className="text-sm text-gray-600 mb-2">
                {item.product.style.join(', ')}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-gray-900">
                  £{item.product.pricePerM2GBP.toFixed(2)}/m²
                </span>
                <a
                  href={`/tiles/${item.product.id}`}
                  className="bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-8 px-3 py-1 text-sm rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  View Details
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WishlistManager;