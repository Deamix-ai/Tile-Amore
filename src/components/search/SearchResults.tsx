import { useState, useEffect, type FC } from 'react';
import type { TileProduct, SearchFacets } from '../../lib/types';

interface SearchResultsProps {
  products: TileProduct[];
  query: string;
  filters: SearchFacets;
  totalResults: number;
  loading?: boolean;
  onProductClick: (product: TileProduct) => void;
  className?: string;
}

type SortOption = 'relevance' | 'price_asc' | 'price_desc' | 'name_asc' | 'name_desc' | 'newest';
type ViewMode = 'grid' | 'list';

interface SortConfig {
  value: SortOption;
  label: string;
  icon: string;
}

const sortOptions: SortConfig[] = [
  { value: 'relevance', label: 'Most Relevant', icon: '🎯' },
  { value: 'price_asc', label: 'Price: Low to High', icon: '💰' },
  { value: 'price_desc', label: 'Price: High to Low', icon: '💎' },
  { value: 'name_asc', label: 'Name: A to Z', icon: '🔤' },
  { value: 'name_desc', label: 'Name: Z to A', icon: '🔠' },
  { value: 'newest', label: 'Newest First', icon: '🆕' }
];

export const SearchResults: FC<SearchResultsProps> = ({
  products,
  query,
  filters,
  totalResults,
  loading = false,
  onProductClick,
  className = ''
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortedProducts, setSortedProducts] = useState<TileProduct[]>(products);

  // Sort products when sort option changes
  useEffect(() => {
    const sorted = [...products].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.pricePerM2GBP - b.pricePerM2GBP;
        case 'price_desc':
          return b.pricePerM2GBP - a.pricePerM2GBP;
        case 'name_asc':
          return a.title.localeCompare(b.title);
        case 'name_desc':
          return b.title.localeCompare(a.title);
        case 'newest':
          return b.id.localeCompare(a.id); // Assuming newer products have later IDs
        case 'relevance':
        default:
          // Simple relevance scoring based on query matches
          if (!query) return 0;
          const scoreA = calculateRelevanceScore(a, query);
          const scoreB = calculateRelevanceScore(b, query);
          return scoreB - scoreA;
      }
    });
    setSortedProducts(sorted);
  }, [products, sortBy, query]);

  const calculateRelevanceScore = (product: TileProduct, query: string): number => {
    const lowerQuery = query.toLowerCase();
    let score = 0;

    // Title matches (highest weight)
    if (product.title.toLowerCase().includes(lowerQuery)) {
      score += 10;
      if (product.title.toLowerCase().startsWith(lowerQuery)) {
        score += 5;
      }
    }

    // Brand matches
    if (product.brand.toLowerCase().includes(lowerQuery)) {
      score += 7;
    }

    // Style matches
    product.style.forEach(style => {
      if (style.toLowerCase().includes(lowerQuery)) {
        score += 5;
      }
    });

    // Colour matches
    product.colour.forEach(colour => {
      if (colour.toLowerCase().includes(lowerQuery)) {
        score += 3;
      }
    });

    // Material matches
    if (product.material?.toLowerCase().includes(lowerQuery)) {
      score += 3;
    }

    return score;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  };

  const getActiveFiltersText = (): string => {
    const filterTexts = [];
    if (filters.style?.length) filterTexts.push(`Style: ${filters.style.join(', ')}`);
    if (filters.colour?.length) filterTexts.push(`Colour: ${filters.colour.join(', ')}`);
    if (filters.room?.length) filterTexts.push(`Room: ${filters.room.join(', ')}`);
    if (filters.size?.length) filterTexts.push(`Size: ${filters.size.join(', ')}`);
    if (filters.brand?.length) filterTexts.push(`Brand: ${filters.brand.join(', ')}`);
    return filterTexts.join(' • ');
  };

  if (loading) {
    return (
      <div className={`${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
          <span className="ml-3 text-gray-600">Searching...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Results Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            {query ? `Results for "${query}"` : 'All Products'}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {totalResults} {totalResults === 1 ? 'product' : 'products'} found
            {getActiveFiltersText() && (
              <span className="ml-2 text-accent">
                • {getActiveFiltersText()}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center space-x-4">
          {/* Sort Dropdown */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="appearance-none bg-white border border-gray-300 rounded-md px-4 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent"
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
              <svg className="fill-current h-4 w-4" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center border border-gray-300 rounded-md">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 text-sm ${
                viewMode === 'grid'
                  ? 'bg-accent text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              title="Grid view"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 text-sm ${
                viewMode === 'list'
                  ? 'bg-accent text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              title="List view"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* No Results */}
      {sortedProducts.length === 0 && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-1.264-5.354-3.146A7.98 7.98 0 015 9.5c0-4.418 3.582-8 8-8s8 3.582 8 8a7.98 7.98 0 01-1.646 2.354z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No products found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try adjusting your search or filter criteria
          </p>
        </div>
      )}

      {/* Results Grid/List */}
      {sortedProducts.length > 0 && (
        <div className={viewMode === 'grid' 
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
          : 'space-y-6'
        }>
          {sortedProducts.map(product => (
            <div
              key={product.id}
              className={`group cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow'
                  : 'bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow flex items-center space-x-6'
              }`}
              onClick={() => onProductClick(product)}
            >
              {/* Product Image */}
              <div className={viewMode === 'grid' ? 'aspect-w-3 aspect-h-2' : 'flex-shrink-0'}>
                <img
                  src={product.images[0]?.url || '/images/placeholder-tile.jpg'}
                  alt={product.images[0]?.alt || product.title}
                  className={viewMode === 'grid'
                    ? 'w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300'
                    : 'w-24 h-24 object-cover rounded-lg'
                  }
                />
              </div>

              {/* Product Info */}
              <div className={`${viewMode === 'grid' ? 'p-4' : 'flex-1 min-w-0'}`}>
                <h3 className={`font-medium text-gray-900 group-hover:text-accent ${
                  viewMode === 'grid' ? 'text-lg mb-2' : 'text-base mb-1'
                }`}>
                  {product.title}
                </h3>
                
                <p className="text-sm text-gray-600 mb-2">
                  {product.brand} • {product.style.slice(0, 2).join(', ')}
                </p>

                {viewMode === 'list' && (
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                    {product.size} • {product.finish} • {product.material}
                  </p>
                )}

                <div className={`flex items-center justify-between ${
                  viewMode === 'grid' ? 'mt-4' : 'mt-2'
                }`}>
                  <div>
                    <div className="text-lg font-semibold text-gray-900">
                      {formatPrice(product.pricePerM2GBP)}/m²
                    </div>
                    {product.pricePerBoxGBP && (
                      <div className="text-sm text-gray-500">
                        {formatPrice(product.pricePerBoxGBP)}/box
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Stock Status */}
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      product.stockStatus === 'in_stock'
                        ? 'bg-green-100 text-green-800'
                        : product.stockStatus === 'backorder'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {product.stockStatus === 'in_stock' ? 'In Stock' : 
                       product.stockStatus === 'backorder' ? 'Backorder' : 'Discontinued'}
                    </span>

                    {viewMode === 'list' && (
                      <svg className="h-5 w-5 text-gray-400 group-hover:text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </div>
                </div>

                {/* Room Tags */}
                {viewMode === 'grid' && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {product.room.slice(0, 3).map(room => (
                      <span
                        key={room}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        {room}
                      </span>
                    ))}
                    {product.room.length > 3 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        +{product.room.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};