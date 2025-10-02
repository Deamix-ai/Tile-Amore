import React, { useState, useEffect } from 'react';
import { recommendationService } from '../../lib/recommendations';
import { trackEvent } from '../../lib/analytics';
import type { TileProduct } from '../../lib/types';

interface ProductRecommendationsProps {
  currentProduct: TileProduct;
  allProducts: TileProduct[];
  type?: 'similar' | 'complementary' | 'price' | 'room' | 'mixed';
  title?: string;
  limit?: number;
  className?: string;
}

const ProductRecommendations: React.FC<ProductRecommendationsProps> = ({
  currentProduct,
  allProducts,
  type = 'similar',
  title,
  limit = 6,
  className = ''
}) => {
  const [recommendations, setRecommendations] = useState<TileProduct[]>([]);
  const [mixedRecommendations, setMixedRecommendations] = useState<{
    similar: TileProduct[];
    complementary: TileProduct[];
    sameRoom: TileProduct[];
    similarPrice: TileProduct[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    
    try {
      if (type === 'mixed') {
        const mixed = recommendationService.getMixedRecommendations(
          currentProduct,
          allProducts,
          limit
        );
        setMixedRecommendations(mixed);
      } else {
        const recs = recommendationService.getRecommendations(
          type,
          currentProduct,
          allProducts,
          limit
        );
        setRecommendations(recs);
      }

      // Track recommendation view
      trackEvent({
        event: 'view_recommendations',
        category: 'Product Discovery',
        action: 'view_recommendations',
        label: type,
        customParameters: {
          product_id: currentProduct.id,
          recommendation_type: type,
          recommendations_count: type === 'mixed' ? limit : recommendations.length,
        },
      });
    } catch (error) {
      console.error('Error generating recommendations:', error);
    } finally {
      setIsLoading(false);
    }
  }, [currentProduct, allProducts, type, limit]);

  const handleProductClick = (recommendedProduct: TileProduct, recommendationType: string) => {
    trackEvent({
      event: 'click_recommendation',
      category: 'Product Discovery',
      action: 'click_recommendation',
      label: recommendedProduct.title,
      customParameters: {
        source_product_id: currentProduct.id,
        recommended_product_id: recommendedProduct.id,
        recommendation_type: recommendationType,
      },
    });
  };

  const getDefaultTitle = (type: string): string => {
    const titles = {
      similar: 'Similar Styles',
      complementary: 'Complementary Styles',
      price: 'Similar Price Range',
      room: 'For the Same Room',
      mixed: 'Recommended for You'
    };
    return titles[type as keyof typeof titles] || 'Recommendations';
  };

  const renderProductCard = (product: TileProduct, recType: string) => (
    <div key={product.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      <div className="aspect-square relative">
        <img
          src={product.images[0]?.url || '/placeholder-tile.jpg'}
          alt={product.title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {product.stockStatus !== 'in_stock' && (
          <div className="absolute top-2 left-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
            {product.stockStatus === 'backorder' ? 'Backorder' : 'Discontinued'}
          </div>
        )}
      </div>
      
      <div className="p-4">
        <h4 className="font-semibold text-gray-900 mb-1 line-clamp-2 text-sm">
          {product.title}
        </h4>
        <p className="text-xs text-gray-600 mb-2">
          {product.style.slice(0, 2).join(', ')}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-gray-900">
            £{product.pricePerM2GBP.toFixed(2)}/m²
          </span>
          <a
            href={`/tiles/${product.id}`}
            onClick={() => handleProductClick(product, recType)}
            className="bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-8 px-3 py-1 text-xs rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            View
          </a>
        </div>
      </div>
    </div>
  );

  const renderMixedRecommendations = () => {
    if (!mixedRecommendations) return null;

    const sections = [
      { key: 'similar', title: 'Similar Styles', products: mixedRecommendations.similar },
      { key: 'complementary', title: 'Complementary Styles', products: mixedRecommendations.complementary },
      { key: 'sameRoom', title: 'For the Same Room', products: mixedRecommendations.sameRoom },
      { key: 'similarPrice', title: 'Similar Price Range', products: mixedRecommendations.similarPrice }
    ].filter(section => section.products.length > 0);

    return (
      <div className="space-y-8">
        {sections.map(section => (
          <div key={section.key}>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{section.title}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {section.products.map(product => renderProductCard(product, section.key))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: limit }).map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-lg h-64"></div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'mixed') {
    return (
      <div className={className}>
        <h2 className="text-xl font-bold text-gray-900 mb-6">
          {title || getDefaultTitle(type)}
        </h2>
        {renderMixedRecommendations()}
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      <h2 className="text-xl font-bold text-gray-900 mb-6">
        {title || getDefaultTitle(type)}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {recommendations.map(product => renderProductCard(product, type))}
      </div>
    </div>
  );
};

export default ProductRecommendations;