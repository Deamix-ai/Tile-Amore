import React, { useState, useEffect } from 'react';
import type { TileProduct } from '../../lib/types';

interface QuickViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: TileProduct | null;
}

export default function QuickViewModal({ isOpen, onClose, product }: QuickViewModalProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const formatPrice = (price: number) => `£${price.toFixed(2)}`;
  const mainPrice = product.pricePerM2GBP > 0 ? formatPrice(product.pricePerM2GBP) : 'POA';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="grid md:grid-cols-2 h-full">
            {/* Product Images */}
            <div className="relative bg-gray-50 p-8">
              {/* Main Image */}
              <div className="aspect-square mb-4 overflow-hidden rounded-xl bg-white shadow-sm">
                <img
                  src={product.images[selectedImageIndex]?.url || product.images[0]?.url}
                  alt={product.images[selectedImageIndex]?.alt || product.title}
                  className="w-full h-full object-cover"
                />
              </div>
              
              {/* Image Thumbnails */}
              {product.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {product.images.slice(0, 4).map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImageIndex === index 
                          ? 'border-accent shadow-md' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <img
                        src={image.url}
                        alt={image.alt}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="p-8 flex flex-col">
              {/* Brand */}
              {product.brand && (
                <p className="text-sm font-medium text-accent mb-2 uppercase tracking-wide">
                  {product.brand}
                </p>
              )}

              {/* Title */}
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 leading-tight">
                {product.title}
              </h2>

              {/* Price */}
              <div className="mb-6">
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="text-3xl font-bold text-gray-900">{mainPrice}</span>
                  {product.pricePerM2GBP > 0 && (
                    <span className="text-lg text-gray-500">per m²</span>
                  )}
                </div>
                
                {product.pricePerBoxGBP && product.boxCoverageM2 && (
                  <p className="text-sm text-gray-600">
                    {formatPrice(product.pricePerBoxGBP)} per box • Covers {product.boxCoverageM2}m²
                  </p>
                )}
              </div>

              {/* Key Specifications */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Specifications</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Size:</span>
                    <span className="ml-2 font-medium">{product.size}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Finish:</span>
                    <span className="ml-2 font-medium">{product.finish}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Material:</span>
                    <span className="ml-2 font-medium">{product.material}</span>
                  </div>
                  {product.thicknessMm && (
                    <div>
                      <span className="text-gray-500">Thickness:</span>
                      <span className="ml-2 font-medium">{product.thicknessMm}mm</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Stock Status */}
              <div className="mb-6">
                <div className="flex items-center gap-2">
                  {product.stockStatus === 'in_stock' ? (
                    <>
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm font-medium text-green-700">In Stock</span>
                    </>
                  ) : (
                    <>
                      <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                      <span className="text-sm font-medium text-amber-700">Pre-order Available</span>
                    </>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-4 mt-auto">
                {/* Sample Button */}
                {product.samplePriceGBP && (
                  <button className="w-full bg-accent hover:bg-accent-hover text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-[1.02]">
                    Order Sample - {formatPrice(product.samplePriceGBP)}
                  </button>
                )}

                {/* View Full Details */}
                <a
                  href={`/tiles/${product.style[0]?.toLowerCase().replace(/\s+/g, '-') || 'tile'}/${product.handle}`}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl text-center inline-block"
                  onClick={onClose}
                >
                  View Full Details
                </a>

                {/* Secondary Actions */}
                <div className="flex gap-3">
                  <button className="flex-1 border-2 border-gray-200 hover:border-accent text-gray-700 hover:text-accent font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    Save
                  </button>
                  
                  <button className="flex-1 border-2 border-gray-200 hover:border-accent text-gray-700 hover:text-accent font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                    </svg>
                    Share
                  </button>
                </div>

                {/* Trust Indicators */}
                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span>Free delivery over £100</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span>Quality guarantee</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}