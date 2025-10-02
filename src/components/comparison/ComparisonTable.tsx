import { useState, useEffect } from 'react';
import { comparisonStore } from '../../stores/comparison.js';
import type { TileProduct } from '../../lib/types.js';

export default function ComparisonTable() {
  const [items, setItems] = useState<TileProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial state
    const state = comparisonStore.getState();
    setItems(state.items);
    setLoading(false);

    // Subscribe to changes
    const unsubscribe = comparisonStore.subscribe(() => {
      const state = comparisonStore.getState();
      setItems(state.items);
    });

    return unsubscribe;
  }, []);

  const handleRemove = (productId: string) => {
    comparisonStore.removeFromComparison(productId);
  };

  const handleClear = () => {
    comparisonStore.clearComparison();
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP'
    }).format(price);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <h3 className="mt-2 text-lg font-medium text-gray-900">No products to compare</h3>
        <p className="mt-1 text-gray-500">Add products to your comparison from the product pages.</p>
        <div className="mt-6">
          <a
            href="/tiles"
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-accent hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent"
          >
            Browse Tiles
          </a>
        </div>
      </div>
    );
  }

  if (items.length === 1) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 className="mt-2 text-lg font-medium text-gray-900">Add more products to compare</h3>
        <p className="mt-1 text-gray-500">You need at least 2 products to start comparing. You currently have 1 product selected.</p>
        <div className="mt-6 flex justify-center gap-4">
          <a
            href="/tiles"
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-accent hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent"
          >
            Browse More Tiles
          </a>
          <button
            onClick={handleClear}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent"
          >
            Clear Selection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Header with clear all button */}
      <div className="border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900">
          Comparing {items.length} Products
        </h2>
        <button
          onClick={handleClear}
          className="text-sm text-gray-500 hover:text-red-500 transition-colors"
        >
          Clear All
        </button>
      </div>

      {/* Comparison table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <td className="px-6 py-4 text-sm font-medium text-gray-900 w-48">Product</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center min-w-64">
                  <div className="space-y-3">
                    <div className="relative">
                      <img
                        src={item.images[0]?.url}
                        alt={item.images[0]?.alt || item.title}
                        className="w-32 h-32 object-cover rounded-lg mx-auto"
                      />
                      <button
                        onClick={() => handleRemove(item.id)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                        title="Remove from comparison"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 text-sm">{item.title}</h3>
                      <p className="text-xs text-gray-500 mt-1">{item.brand}</p>
                    </div>
                  </div>
                </td>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {/* Price per m² */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Price per m²</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center">
                  <span className="text-lg font-semibold text-accent">
                    {formatPrice(item.pricePerM2GBP)}
                  </span>
                </td>
              ))}
            </tr>

            {/* Price per box */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Price per Box</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center">
                  <span className="text-sm text-gray-900">
                    {formatPrice(item.pricePerBoxGBP)}
                  </span>
                </td>
              ))}
            </tr>

            {/* Size */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Size</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.size}
                </td>
              ))}
            </tr>

            {/* Material */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Material</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.material || 'N/A'}
                </td>
              ))}
            </tr>

            {/* Finish */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Finish</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.finish}
                </td>
              ))}
            </tr>

            {/* Colors */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Colors</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  <div className="flex flex-wrap gap-1 justify-center">
                    {item.colour.map((color, index) => (
                      <span key={index} className="px-2 py-1 bg-gray-100 rounded text-xs">
                        {color}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
            </tr>

            {/* Style */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Style</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  <div className="flex flex-wrap gap-1 justify-center">
                    {item.style.map((style, index) => (
                      <span key={index} className="px-2 py-1 bg-gray-100 rounded text-xs">
                        {style}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
            </tr>

            {/* Suitable Rooms */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Suitable Rooms</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  <div className="flex flex-wrap gap-1 justify-center">
                    {item.room.map((room, index) => (
                      <span key={index} className="px-2 py-1 bg-gray-100 rounded text-xs">
                        {room}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
            </tr>

            {/* Thickness */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Thickness</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.thicknessMm ? `${item.thicknessMm}mm` : 'N/A'}
                </td>
              ))}
            </tr>

            {/* Coverage per Box */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Coverage per Box</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.boxCoverageM2 ? `${item.boxCoverageM2}m²` : 'N/A'}
                </td>
              ))}
            </tr>

            {/* Tiles per Box */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Tiles per Box</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.tilesPerBox || 'N/A'}
                </td>
              ))}
            </tr>

            {/* Rectified */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Rectified</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.rectified ? (
                    <span className="text-green-600 font-medium">Yes</span>
                  ) : (
                    <span className="text-gray-500">No</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Slip Rating */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Slip Rating</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.slip || 'N/A'}
                </td>
              ))}
            </tr>

            {/* R Rating */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">R Rating</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm text-gray-900">
                  {item.rRating || 'N/A'}
                </td>
              ))}
            </tr>

            {/* Stock Status */}
            <tr>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Stock Status</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    item.stockStatus === 'in_stock' 
                      ? 'bg-green-100 text-green-800'
                      : item.stockStatus === 'backorder'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {item.stockStatus === 'in_stock' ? 'In Stock' :
                     item.stockStatus === 'backorder' ? 'Backorder' : 'Discontinued'}
                  </span>
                </td>
              ))}
            </tr>

            {/* Action buttons */}
            <tr className="bg-gray-50">
              <td className="px-6 py-4 text-sm font-medium text-gray-900">Actions</td>
              {items.map((item) => (
                <td key={item.id} className="px-4 py-4 text-center">
                  <div className="space-y-2">
                    <a
                      href={`/tiles/${item.handle}`}
                      className="block w-full px-3 py-2 text-sm font-medium text-accent border border-accent rounded-md hover:bg-accent hover:text-white transition-colors"
                    >
                      View Details
                    </a>
                    {item.stockStatus !== 'discontinued' && (
                      <button className="block w-full px-3 py-2 text-sm font-medium text-white bg-accent rounded-md hover:bg-accent-hover transition-colors">
                        Add to Cart
                      </button>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}