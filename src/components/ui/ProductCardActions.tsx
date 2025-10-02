import CompareButton from './CompareButton.tsx';
import type { TileProduct } from '../../lib/types.js';

interface ProductCardActionsProps {
  product: TileProduct;
}

export default function ProductCardActions({ product }: ProductCardActionsProps) {
  return (
    <div className="flex items-center gap-2">
      <CompareButton product={product} className="text-xs" />
      <button className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-all duration-200 bg-white text-gray-600 hover:bg-gray-50 border border-gray-200">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        <span className="hidden sm:inline">Wishlist</span>
      </button>
    </div>
  );
}