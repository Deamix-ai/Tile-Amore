import { useState, useEffect } from 'react';
import { parseSharedWishlist, addToWishlist, isInWishlist } from '../../lib/wishlist.js';
import CompareButton from '../ui/CompareButton.tsx';
import type { TileProduct } from '../../lib/types.js';

interface SharedWishlistViewerProps {
  productIds: string;
}

export default function SharedWishlistViewer({ productIds }: SharedWishlistViewerProps) {
  const [products, setProducts] = useState<TileProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedToWishlist, setAddedToWishlist] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadSharedProducts();
  }, [productIds]);

  const loadSharedProducts = async () => {
    if (!productIds) {
      setError('No products specified in the shared link');
      setLoading(false);
      return;
    }

    try {
      const ids = parseSharedWishlist(productIds);
      if (ids.length === 0) {
        setError('Invalid shared wishlist link');
        setLoading(false);
        return;
      }

      // In a real app, you'd fetch the products from your API
      // For now, we'll simulate loading from sample data
      const response = await fetch('/data/sample-products.json');
      const allProducts = await response.json();
      
      const sharedProducts = allProducts.filter((product: TileProduct) => 
        ids.includes(product.id)
      );

      if (sharedProducts.length === 0) {
        setError('No products found for this shared wishlist');
      } else {
        setProducts(sharedProducts);
        
        // Check which products are already in user's wishlist
        const inWishlist = new Set<string>();
        sharedProducts.forEach((product: TileProduct) => {
          if (isInWishlist(product.id)) {
            inWishlist.add(product.id);
          }
        });
        setAddedToWishlist(inWishlist);
      }
    } catch (err) {
      console.error('Error loading shared products:', err);
      setError('Failed to load shared wishlist');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToWishlist = (product: TileProduct) => {
    if (isInWishlist(product.id)) return;

    addToWishlist(product);
    setAddedToWishlist(prev => new Set([...prev, product.id]));
  };

  const handleAddAllToWishlist = () => {
    products.forEach(product => {
      if (!isInWishlist(product.id)) {
        addToWishlist(product);
      }
    });
    
    const allIds = new Set(products.map(p => p.id));
    setAddedToWishlist(allIds);
  };

  const formatPrice = (price: number) => `£${price.toFixed(2)}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading shared wishlist...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        <h3 className="mt-2 text-lg font-medium text-gray-900">Unable to Load Wishlist</h3>
        <p className="mt-1 text-gray-500">{error}</p>
        <div className="mt-6">
          <a
            href="/tiles"
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-accent hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent"
          >
            Browse Our Tiles
          </a>
        </div>
      </div>
    );
  }

  const totalValue = products.reduce((sum, product) => sum + product.pricePerM2GBP, 0);
  const notInWishlist = products.filter(product => !addedToWishlist.has(product.id));

  return (
    <div className="max-w-6xl mx-auto">
      {/* Wishlist Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Shared Wishlist ({products.length} tiles)
            </h2>
            <p className="text-gray-600">
              Total estimated value: <span className="font-semibold text-accent">{formatPrice(totalValue)}</span>
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {notInWishlist.length > 0 && (
              <button
                onClick={handleAddAllToWishlist}
                className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                Add All to My Wishlist ({notInWishlist.length})
              </button>
            )}
            
            <a
              href="/wishlist"
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              View My Wishlist
            </a>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => {
          const inWishlist = addedToWishlist.has(product.id);
          
          return (
            <div key={product.id} className="group bg-white rounded-lg border border-gray-200 hover:border-accent hover:shadow-lg transition-all duration-200">
              <div className="relative overflow-hidden rounded-t-lg">
                <a href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}>
                  <img
                    src={product.images[0]?.url}
                    alt={product.images[0]?.alt || product.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </a>
                
                {inWishlist && (
                  <div className="absolute top-2 left-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    In Wishlist
                  </div>
                )}
                
                {product.stockStatus === 'backorder' && (
                  <div className="absolute top-2 right-2 bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">
                    Backorder
                  </div>
                )}
                {product.stockStatus === 'discontinued' && (
                  <div className="absolute top-2 right-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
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

                <div className="flex items-baseline justify-between mb-4">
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
                  
                  <div className="flex items-center gap-1">
                    <CompareButton product={product} className="text-xs" />
                    
                    {!inWishlist ? (
                      <button
                        onClick={() => handleAddToWishlist(product)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md transition-all duration-200 bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                        title="Add to wishlist"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        <span className="hidden sm:inline">Add</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md bg-green-100 text-green-800">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span className="hidden sm:inline">Added</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Call to Action */}
      <div className="mt-12 bg-accent/5 rounded-lg p-8 text-center">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Create Your Own Wishlist</h3>
        <p className="text-gray-600 mb-4">
          Browse our collection and save your favorite tiles to share with others.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href="/tiles"
            className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-accent hover:bg-accent-hover transition-colors"
          >
            Browse All Tiles
          </a>
          <a
            href="/wishlist"
            className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            View My Wishlist
          </a>
        </div>
      </div>
    </div>
  );
}