import { useState, useEffect } from 'react';
import { comparisonStore } from '../../stores/comparison.js';
import type { TileProduct } from '../../lib/types.js';

export default function ComparisonBar() {
  const [items, setItems] = useState<TileProduct[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Initial state
    const state = comparisonStore.getState();
    setItems(state.items);
    setIsOpen(state.isOpen);

    // Subscribe to changes
    const unsubscribe = comparisonStore.subscribe(() => {
      const state = comparisonStore.getState();
      setItems(state.items);
      setIsOpen(state.isOpen);
    });

    return unsubscribe;
  }, []);

  const handleRemove = (productId: string) => {
    comparisonStore.removeFromComparison(productId);
  };

  const handleClear = () => {
    comparisonStore.clearComparison();
  };

  const handleCompare = () => {
    // Navigate to comparison page
    window.location.href = '/compare';
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span className="font-medium text-gray-900">
                Compare ({items.length}/4)
              </span>
            </div>
            
            <div className="flex items-center gap-2 overflow-x-auto max-w-md">
              {items.map((item, index) => (
                <div key={item.id} className="flex items-center gap-1 bg-gray-100 rounded-md px-2 py-1 text-sm whitespace-nowrap">
                  <img 
                    src={item.images[0]?.url} 
                    alt={item.images[0]?.alt || item.title}
                    className="w-6 h-6 object-cover rounded"
                  />
                  <span className="truncate max-w-24">{item.title}</span>
                  <button
                    onClick={() => handleRemove(item.id)}
                    className="ml-1 text-gray-500 hover:text-red-500 transition-colors"
                    title="Remove from comparison"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClear}
              className="text-sm text-gray-500 hover:text-red-500 transition-colors"
            >
              Clear All
            </button>
            <button
              onClick={handleCompare}
              disabled={items.length < 2}
              className={`
                px-4 py-2 rounded-md font-medium text-sm transition-all duration-200
                ${items.length >= 2
                  ? 'bg-accent text-white hover:bg-accent-hover'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }
              `}
            >
              Compare Products
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}