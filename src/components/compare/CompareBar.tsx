import React, { useState, useEffect } from 'react';
import type { TileProduct } from '../../lib/types';

interface CompareBarProps {
  className?: string;
  maxItems?: number;
}

const CompareBar: React.FC<CompareBarProps> = ({ 
  className = '', 
  maxItems = 4 
}) => {
  const [compareItems, setCompareItems] = useState<TileProduct[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  // Load compare items from localStorage
  useEffect(() => {
    const savedItems = localStorage.getItem('tile-amore-compare');
    if (savedItems) {
      try {
        const items = JSON.parse(savedItems);
        setCompareItems(items);
        setIsVisible(items.length > 0);
      } catch (error) {
        console.error('Error loading compare items:', error);
        localStorage.removeItem('tile-amore-compare');
      }
    }
  }, []);

  // Save compare items to localStorage
  useEffect(() => {
    localStorage.setItem('tile-amore-compare', JSON.stringify(compareItems));
    setIsVisible(compareItems.length > 0);
  }, [compareItems]);

  // Listen for compare toggle events
  useEffect(() => {
    const handleCompareToggle = (event: CustomEvent) => {
      const { product, action } = event.detail;
      
      if (action === 'add') {
        addToCompare(product);
      } else if (action === 'remove') {
        removeFromCompare(product.handle);
      }
    };

    window.addEventListener('compare:toggle', handleCompareToggle as EventListener);
    
    return () => {
      window.removeEventListener('compare:toggle', handleCompareToggle as EventListener);
    };
  }, []);

  // Add product to compare
  const addToCompare = (product: TileProduct) => {
    setCompareItems(prev => {
      // Check if already in compare
      if (prev.find(item => item.handle === product.handle)) {
        return prev;
      }
      
      // Check max items limit
      if (prev.length >= maxItems) {
        // Show notification about limit
        const event = new CustomEvent('notification:show', {
          detail: {
            type: 'warning',
            message: `You can only compare up to ${maxItems} items at once. Remove an item to add another.`,
          }
        });
        window.dispatchEvent(event);
        return prev;
      }
      
      return [...prev, product];
    });
  };

  // Remove product from compare
  const removeFromCompare = (handle: string) => {
    setCompareItems(prev => prev.filter(item => item.handle !== handle));
  };

  // Clear all compare items
  const clearAll = () => {
    setCompareItems([]);
  };

  // Navigate to compare page
  const goToCompare = () => {
    if (compareItems.length < 2) {
      const event = new CustomEvent('notification:show', {
        detail: {
          type: 'info',
          message: 'Add at least 2 items to compare.',
        }
      });
      window.dispatchEvent(event);
      return;
    }
    
    // Create URL with compare items
    const handles = compareItems.map(item => item.handle).join(',');
    window.location.href = `/compare?items=${encodeURIComponent(handles)}`;
  };

  // Format price
  const formatPrice = (price: number) => `£${price.toFixed(2)}`;

  if (!isVisible) {
    return null;
  }

  return (
    <>
      {/* Backdrop for mobile */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-25 z-40 lg:hidden"
        onClick={() => setIsVisible(false)}
      />
      
      {/* Compare Bar */}
      <div className={`fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg transform transition-transform duration-300 ${
        isVisible ? 'translate-y-0' : 'translate-y-full'
      } ${className}`}>
        <div className="max-w-7xl mx-auto px-4 py-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Compare Items ({compareItems.length}/{maxItems})
            </h3>
            
            <div className="flex items-center space-x-2">
              {compareItems.length >= 2 && (
                <button
                  onClick={goToCompare}
                  className="bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-10 px-4 py-2 rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  Compare Now
                </button>
              )}
              
              <button
                onClick={clearAll}
                className="text-gray-500 hover:text-gray-700 font-medium py-2 px-3 rounded transition-colors duration-200"
              >
                Clear All
              </button>
              
              <button
                onClick={() => setIsVisible(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                aria-label="Close compare bar"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          
          {/* Compare Items */}
          <div className="flex space-x-4 overflow-x-auto pb-2">
            {compareItems.map((item, index) => (
              <div 
                key={item.handle}
                className="flex-shrink-0 w-48 bg-gray-50 rounded-lg p-3 border border-gray-200"
              >
                {/* Product Image */}
                <div className="relative mb-3">
                  <img
                    src={item.images[0]?.url || '/placeholder.jpg'}
                    alt={item.title}
                    className="w-full h-32 object-cover rounded"
                  />
                  
                  {/* Remove Button */}
                  <button
                    onClick={() => removeFromCompare(item.handle)}
                    className="absolute top-1 right-1 p-1 bg-white bg-opacity-90 hover:bg-opacity-100 rounded-full shadow-sm"
                    aria-label={`Remove ${item.title} from compare`}
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* Product Info */}
                <div>
                  <h4 className="font-semibold text-sm text-gray-900 mb-1 truncate" title={item.title}>
                    {item.title}
                  </h4>
                  
                  <p className="text-xs text-gray-600 mb-2">
                    {item.brand}
                  </p>
                  
                  {/* Quick Specs */}
                  <div className="space-y-1 text-xs text-gray-600 mb-3">
                    <div className="flex justify-between">
                      <span>Size:</span>
                      <span className="font-medium">{item.size}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span>Finish:</span>
                      <span className="font-medium truncate ml-1" title={item.finish}>
                        {item.finish}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span>Price:</span>
                      <span className="font-bold text-blue-600">
                        {formatPrice(item.pricePerM2GBP)}/m²
                      </span>
                    </div>
                  </div>
                  
                  {/* View Product Link */}
                  <a
                    href={`/tiles/${item.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${item.handle}`}
                    className="text-xs text-blue-600 hover:text-blue-500 font-medium"
                  >
                    View Details →
                  </a>
                </div>
              </div>
            ))}
            
            {/* Empty Slots */}
            {Array.from({ length: maxItems - compareItems.length }, (_, index) => (
              <div 
                key={`empty-${index}`}
                className="flex-shrink-0 w-48 h-48 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center"
              >
                <div className="text-center text-gray-500">
                  <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v16m8-8H4" />
                  </svg>
                  <p className="text-xs font-medium">Add to Compare</p>
                </div>
              </div>
            ))}
          </div>
          
          {/* Help Text */}
          <div className="mt-3 text-xs text-gray-500 text-center">
            {compareItems.length === 0 && (
              "Start adding tiles to compare their specifications and prices"
            )}
            {compareItems.length === 1 && (
              "Add at least one more item to start comparing"
            )}
            {compareItems.length >= 2 && (
              `Comparing ${compareItems.length} items. Click "Compare Now" to see detailed comparison.`
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default CompareBar;