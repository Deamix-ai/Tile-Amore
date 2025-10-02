import { useState, useEffect } from 'react';
import { comparisonStore } from '../../stores/comparison.js';
import type { TileProduct } from '../../lib/types.js';

interface CompareButtonProps {
  product: TileProduct;
  className?: string;
}

export default function CompareButton({ product, className = '' }: CompareButtonProps) {
  const [isInComparison, setIsInComparison] = useState(false);
  const [comparisonCount, setComparisonCount] = useState(0);
  const [isFull, setIsFull] = useState(false);

  useEffect(() => {
    // Initial state
    setIsInComparison(comparisonStore.isInComparison(product.id));
    setComparisonCount(comparisonStore.getCount());
    setIsFull(comparisonStore.isFull());

    // Subscribe to changes
    const unsubscribe = comparisonStore.subscribe(() => {
      setIsInComparison(comparisonStore.isInComparison(product.id));
      setComparisonCount(comparisonStore.getCount());
      setIsFull(comparisonStore.isFull());
    });

    return unsubscribe;
  }, [product.id]);

  const handleToggle = () => {
    if (isInComparison) {
      comparisonStore.removeFromComparison(product.id);
    } else {
      const added = comparisonStore.addToComparison(product);
      if (!added && !isInComparison) {
        // Show feedback that comparison is full
        alert(`Maximum ${comparisonStore.getState().maxItems} products can be compared at once. Remove some products first.`);
      }
    }
  };

  const buttonText = isInComparison ? 'Remove from Compare' : 'Add to Compare';
  const isDisabled = !isInComparison && isFull;

  return (
    <button
      onClick={handleToggle}
      disabled={isDisabled}
      className={`
        inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200
        ${isInComparison 
          ? 'bg-accent text-white hover:bg-accent-hover border border-accent' 
          : isDisabled
          ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
          : 'bg-white text-accent hover:bg-accent hover:text-white border border-accent'
        }
        ${className}
      `}
      title={isDisabled ? 'Comparison limit reached' : buttonText}
    >
      <svg 
        className="w-4 h-4" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" 
        />
      </svg>
      <span className="hidden sm:inline">{buttonText}</span>
      <span className="sm:hidden">{isInComparison ? 'Remove' : 'Compare'}</span>
    </button>
  );
}