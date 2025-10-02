import { useState, useEffect } from 'react';
import { comparisonStore } from '../../stores/comparison.js';
import AdvancedFilters from '../filters/AdvancedFilters.tsx';
import CompareButton from '../ui/CompareButton.tsx';
import type { TileProduct, SearchFacets } from '../../lib/types.js';

interface ProductGridWithFiltersProps {
  products: TileProduct[];
  className?: string;
}

export default function ProductGridWithFilters({ products, className = '' }: ProductGridWithFiltersProps) {
  const [filteredProducts, setFilteredProducts] = useState<TileProduct[]>(products);
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage] = useState(12);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilters, setActiveFilters] = useState<SearchFacets>({});

  // Reset to first page when products change
  useEffect(() => {
    setCurrentPage(1);
  }, [filteredProducts]);

  // Handle filter changes
  const handleFiltersChange = (filtered: TileProduct[], filters: SearchFacets) => {
    setIsLoading(true);
    // Simulate brief loading to show the user something is happening
    setTimeout(() => {
      setFilteredProducts(filtered);
      setActiveFilters(filters);
      setIsLoading(false);
    }, 100);
  };

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const endIndex = startIndex + productsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  // Format price
  const formatPrice = (price: number) => `£${price.toFixed(2)}`;

  // Product card component
  const ProductCard = ({ product }: { product: TileProduct }) => (
    <div className="group bg-white rounded-lg border border-gray-200 hover:border-accent hover:shadow-lg transition-all duration-200">
      <div className="relative overflow-hidden rounded-t-lg">
        <a href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}>
          <img
            src={product.images[0]?.url}
            alt={product.images[0]?.alt || product.title}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-200"
          />
        </a>
        {product.stockStatus === 'backorder' && (
          <div className="absolute top-2 left-2 bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">
            Backorder
          </div>
        )}
        {product.stockStatus === 'discontinued' && (
          <div className="absolute top-2 left-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
            Discontinued
          </div>
        )}
      </div>
      
      <div className="p-4">
        <div className="mb-2">
          <a 
            href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}
            className="group-hover:text-accent transition-colors"
          >
            <h3 className="font-semibold text-gray-900 line-clamp-2">{product.title}</h3>
          </a>
          <p className="text-sm text-gray-500 mt-1">{product.brand}</p>
        </div>

        <div className="space-y-2 mb-3">
          <div className="flex items-center text-sm text-gray-600">
            <span className="font-medium">{product.size}</span>
            <span className="mx-2">•</span>
            <span>{product.finish}</span>
          </div>
          
          <div className="flex flex-wrap gap-1">
            {product.colour.slice(0, 3).map((color, index) => (
              <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                {color}
              </span>
            ))}
            {product.colour.length > 3 && (
              <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                +{product.colour.length - 3} more
              </span>
            )}
          </div>
        </div>

        <div className="flex items-baseline justify-between mb-3">
          <div>
            <span className="text-xl font-bold text-accent">
              {formatPrice(product.pricePerM2GBP)}
            </span>
            <span className="text-sm text-gray-500 ml-1">per m²</span>
          </div>
          {product.boxCoverageM2 && (
            <div className="text-sm text-gray-500">
              {formatPrice(product.pricePerBoxGBP)} per box
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}
            className="flex-1 text-center px-3 py-2 bg-accent text-white rounded-md hover:bg-accent-hover transition-colors text-sm font-medium"
          >
            View Details
          </a>
          <CompareButton product={product} className="text-xs" />
        </div>
      </div>
    </div>
  );

  // List view component
  const ProductListItem = ({ product }: { product: TileProduct }) => (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:border-accent hover:shadow-md transition-all duration-200">
      <div className="flex gap-4">
        <div className="relative flex-shrink-0">
          <a href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}>
            <img
              src={product.images[0]?.url}
              alt={product.images[0]?.alt || product.title}
              className="w-24 h-24 object-cover rounded-lg"
            />
          </a>
          {product.stockStatus !== 'in_stock' && (
            <div className={`absolute -top-1 -right-1 text-xs px-1 py-0.5 rounded text-white ${
              product.stockStatus === 'backorder' ? 'bg-yellow-500' : 'bg-red-500'
            }`}>
              {product.stockStatus === 'backorder' ? 'BO' : 'DC'}
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-2">
            <div>
              <a 
                href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}
                className="hover:text-accent transition-colors"
              >
                <h3 className="font-semibold text-gray-900">{product.title}</h3>
              </a>
              <p className="text-sm text-gray-500">{product.brand}</p>
            </div>
            <div className="text-right">
              <div className="text-xl font-bold text-accent">
                {formatPrice(product.pricePerM2GBP)}
                <span className="text-sm font-normal text-gray-500 ml-1">per m²</span>
              </div>
              {product.boxCoverageM2 && (
                <div className="text-sm text-gray-500">
                  {formatPrice(product.pricePerBoxGBP)} per box
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
            <span>{product.size}</span>
            <span>{product.finish}</span>
            {product.material && <span>{product.material}</span>}
          </div>

          <div className="flex flex-wrap gap-1 mb-3">
            {product.style.map((style, index) => (
              <span key={index} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                {style}
              </span>
            ))}
            {product.room.slice(0, 2).map((room, index) => (
              <span key={index} className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                {room}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-1">
              {product.colour.slice(0, 4).map((color, index) => (
                <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                  {color}
                </span>
              ))}
            </div>
            
            <div className="flex items-center gap-2">
              <CompareButton product={product} className="text-xs" />
              <a
                href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}
                className="px-4 py-2 bg-accent text-white rounded-md hover:bg-accent-hover transition-colors text-sm font-medium"
              >
                View Details
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`${className}`}>
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar with Filters */}
        <aside className="lg:w-1/4">
          <div className="sticky top-4">
            <AdvancedFilters
              products={products}
              onFiltersChange={handleFiltersChange}
              className="w-full"
            />
          </div>
        </aside>

        {/* Main Content */}
        <main className="lg:w-3/4">
          {/* Results Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <p className="text-gray-600">
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin w-4 h-4 border-2 border-accent border-t-transparent rounded-full"></div>
                    Filtering...
                  </span>
                ) : (
                  <span>
                    <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> tiles
                  </span>
                )}
              </p>
              
              {/* Active Filters */}
              {Object.keys(activeFilters).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {Object.entries(activeFilters).map(([key, values]) => 
                    values?.map((value, index) => (
                      <span
                        key={`${key}-${index}`}
                        className="px-2 py-1 bg-accent text-white text-xs rounded-full"
                      >
                        {value}
                      </span>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'grid' 
                    ? 'bg-accent text-white' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title="Grid view"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list' 
                    ? 'bg-accent text-white' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                title="List view"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>

          {/* Products Grid/List */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 animate-pulse">
                  <div className="h-48 bg-gray-200 rounded-lg mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded mb-4 w-2/3"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : currentProducts.length > 0 ? (
            <>
              <div className={
                viewMode === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
                  : 'space-y-4'
              }>
                {currentProducts.map((product) => 
                  viewMode === 'grid' ? (
                    <ProductCard key={product.id} product={product} />
                  ) : (
                    <ProductListItem key={product.id} product={product} />
                  )
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-12">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  <div className="flex items-center gap-1">
                    {[...Array(totalPages)].map((_, index) => {
                      const page = index + 1;
                      const isVisible = 
                        page === 1 || 
                        page === totalPages || 
                        (page >= currentPage - 1 && page <= currentPage + 1);
                      
                      if (!isVisible) {
                        if (page === currentPage - 2 || page === currentPage + 2) {
                          return <span key={page} className="px-2">...</span>;
                        }
                        return null;
                      }
                      
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`px-3 py-2 text-sm rounded-md transition-colors ${
                            currentPage === page
                              ? 'bg-accent text-white'
                              : 'border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-1.009-5.824-2.562M15 6.75A3.75 3.75 0 0011.25 3a3.75 3.75 0 00-3.75 3.75 1.5 1.5 0 00.094.522A3.734 3.734 0 018.25 6.75c0-.203.016-.404.047-.602A3.75 3.75 0 0112 2.25c2.071 0 3.75 1.679 3.75 3.75z" />
              </svg>
              <h3 className="mt-2 text-lg font-medium text-gray-900">No tiles found</h3>
              <p className="mt-1 text-gray-500">Try adjusting your filters to see more results.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}