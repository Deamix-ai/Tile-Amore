import React, { useState, useEffect } from 'react';
import { toggleWishlist, isInWishlist } from '../../lib/wishlist';
import { trackEvent } from '../../lib/analytics';
import type { TileProduct } from '../../lib/types';

interface WishlistButtonProps {
  product: TileProduct;
  className?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const WishlistButton: React.FC<WishlistButtonProps> = ({
  product,
  className = '',
  showLabel = false,
  size = 'md'
}) => {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  // Check initial wishlist state
  useEffect(() => {
    setIsWishlisted(isInWishlist(product.id));
  }, [product.id]);

  // Listen for wishlist updates
  useEffect(() => {
    const handleWishlistUpdate = (event: CustomEvent) => {
      const { product: updatedProduct } = event.detail;
      if (updatedProduct?.id === product.id) {
        setIsWishlisted(event.type === 'wishlist:add');
      }
    };

    window.addEventListener('wishlist:add', handleWishlistUpdate as EventListener);
    window.addEventListener('wishlist:remove', handleWishlistUpdate as EventListener);

    return () => {
      window.removeEventListener('wishlist:add', handleWishlistUpdate as EventListener);
      window.removeEventListener('wishlist:remove', handleWishlistUpdate as EventListener);
    };
  }, [product.id]);

  const handleToggle = () => {
    setIsAnimating(true);
    const newWishlistState = toggleWishlist(product);
    setIsWishlisted(newWishlistState);

    // Track analytics
    trackEvent({
      event: newWishlistState ? 'add_to_wishlist' : 'remove_from_wishlist',
      category: 'Engagement',
      action: newWishlistState ? 'add_to_wishlist' : 'remove_from_wishlist',
      label: product.title,
      customParameters: {
        product_id: product.id,
        product_category: product.style[0],
        product_price: product.pricePerM2GBP,
      },
    });

    // Reset animation state
    setTimeout(() => setIsAnimating(false), 300);
  };

  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <button
      onClick={handleToggle}
      className={`
        ${sizeClasses[size]}
        inline-flex items-center justify-center
        rounded-full transition-all duration-200
        ${isWishlisted 
          ? 'bg-red-50 text-red-600 hover:bg-red-100' 
          : 'bg-white text-gray-400 hover:text-red-500 hover:bg-red-50'
        }
        border border-gray-200 hover:border-red-200
        focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2
        ${isAnimating ? 'scale-110' : 'scale-100'}
        ${className}
      `}
      aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
      title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      {isWishlisted ? (
        // Filled heart icon
        <svg 
          className={`${iconSizes[size]} transition-transform duration-200 ${isAnimating ? 'scale-125' : ''}`}
          fill="currentColor" 
          viewBox="0 0 24 24"
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      ) : (
        // Outline heart icon
        <svg 
          className={`${iconSizes[size]} transition-transform duration-200 ${isAnimating ? 'scale-125' : ''}`}
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" 
          />
        </svg>
      )}
      
      {showLabel && (
        <span className="ml-2 text-sm font-medium">
          {isWishlisted ? 'Saved' : 'Save'}
        </span>
      )}
    </button>
  );
};

export default WishlistButton;