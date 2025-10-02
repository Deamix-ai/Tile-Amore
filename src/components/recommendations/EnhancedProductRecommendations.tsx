import React, { useState, useEffect } from 'react';
// Import icons - replace with your preferred icon library
const Star = ({ className }: { className?: string }) => <span className={className}>⭐</span>;
const Eye = ({ className }: { className?: string }) => <span className={className}>👁️</span>;
const Users = ({ className }: { className?: string }) => <span className={className}>👥</span>;
const TrendingUp = ({ className }: { className?: string }) => <span className={className}>📈</span>;

// Simple price formatter
const formatPrice = (price: number, currency: string) => {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2
  }).format(price);
};
import { recommendationService, getRecommendationContext } from '../../lib/recommendations';
import type { TileProduct } from '../../lib/types';

interface EnhancedProductRecommendationsProps {
  currentProduct: TileProduct;
  allProducts: TileProduct[];
  className?: string;
}

type RecommendationType = 'mixed' | 'ai-style' | 'behavioral' | 'customers-bought' | 'complete-look';

interface RecommendationSection {
  id: RecommendationType;
  title: string;
  description: string;
  icon: React.ReactNode;
  products: TileProduct[];
}

export function EnhancedProductRecommendations({ 
  currentProduct, 
  allProducts,
  className = '' 
}: EnhancedProductRecommendationsProps) {
  const [activeSection, setActiveSection] = useState<RecommendationType>('mixed');
  const [recommendations, setRecommendations] = useState<RecommendationSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadRecommendations = async () => {
      setIsLoading(true);
      const context = getRecommendationContext();

      const sections: RecommendationSection[] = [
        {
          id: 'mixed',
          title: 'Recommended For You',
          description: 'AI-powered suggestions based on your preferences',
          icon: <Star className="w-4 h-4" />,
          products: recommendationService.getMixedRecommendations(
            currentProduct, 
            allProducts, 
            context, 
            8
          )
        },
        {
          id: 'ai-style',
          title: 'Similar Style',
          description: 'Tiles that match your aesthetic preferences',
          icon: <Eye className="w-4 h-4" />,
          products: recommendationService.getRecommendations(
            'ai-style',
            currentProduct,
            allProducts,
            context,
            6
          )
        },
        {
          id: 'customers-bought',
          title: 'Customers Also Bought',
          description: 'Popular combinations with this tile',
          icon: <Users className="w-4 h-4" />,
          products: recommendationService.getRecommendations(
            'customers-bought',
            currentProduct,
            allProducts,
            context,
            6
          )
        },
        {
          id: 'complete-look',
          title: 'Complete the Look',
          description: 'Perfect pairings and coordinating sizes',
          icon: <TrendingUp className="w-4 h-4" />,
          products: recommendationService.getCompleteTheLook(
            currentProduct,
            allProducts,
            context
          )
        }
      ];

      // Add behavioral recommendations if user has viewing history
      if (context.userBehavior && Object.keys(context.userBehavior.productViews).length > 0) {
        const behavioralProducts = recommendationService.getRecommendations(
          'behavioral',
          currentProduct,
          allProducts,
          context,
          6
        );

        if (behavioralProducts.length > 0) {
          sections.splice(1, 0, {
            id: 'behavioral',
            title: 'Based on Your Browsing',
            description: 'Suggested from your recent viewing history',
            icon: <Eye className="w-4 h-4" />,
            products: behavioralProducts
          });
        }
      }

      setRecommendations(sections.filter(section => section.products.length > 0));
      setIsLoading(false);
    };

    loadRecommendations();
  }, [currentProduct.id, allProducts]);

  const activeRecommendations = recommendations.find(r => r.id === activeSection)?.products || [];

  if (isLoading) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${className}`}>
      {/* Section Navigation */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex flex-wrap gap-2">
          {recommendations.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeSection === section.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {section.icon}
              {section.title}
              <span className="text-xs opacity-75">({section.products.length})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Active Section Content */}
      <div className="p-6">
        {(() => {
          const currentSection = recommendations.find(r => r.id === activeSection);
          return currentSection ? (
            <>
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {currentSection.title}
                </h3>
                <p className="text-gray-600 text-sm">
                  {currentSection.description}
                </p>
              </div>

              <ProductGrid products={activeRecommendations} />
            </>
          ) : null;
        })()}
      </div>
    </div>
  );
}

interface ProductGridProps {
  products: TileProduct[];
}

function ProductGrid({ products }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No recommendations available at this time.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

interface ProductCardProps {
  product: TileProduct;
}

function ProductCard({ product }: ProductCardProps) {
  const mainImage = product.images[0];
  const priceDisplay = formatPrice(product.pricePerM2GBP, 'GBP');

  return (
    <a
      href={`/tiles/${product.handle}`}
      className="group block bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-square bg-gray-50 overflow-hidden">
        {mainImage && (
          <img
            src={mainImage.url}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        )}
      </div>
      
      <div className="p-3">
        <h4 className="font-medium text-gray-900 text-sm mb-1 line-clamp-2">
          {product.title}
        </h4>
        
        <div className="flex items-center justify-between">
          <div className="text-sm">
            <span className="font-semibold text-gray-900">{priceDisplay}</span>
            <span className="text-gray-500 ml-1">per m²</span>
          </div>
          
          <div className="text-xs text-gray-500">
            {product.size}
          </div>
        </div>

        {product.stockStatus !== 'in_stock' && (
          <div className="mt-2">
            <span className={`inline-block px-2 py-1 text-xs rounded-full ${
              product.stockStatus === 'backorder'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-red-100 text-red-800'
            }`}>
              {product.stockStatus === 'backorder' ? 'Backorder' : 'Discontinued'}
            </span>
          </div>
        )}
      </div>
    </a>
  );
}

// Frequently Bought Together Component
interface FrequentlyBoughtTogetherProps {
  currentProduct: TileProduct;
  allProducts: TileProduct[];
  className?: string;
}

export function FrequentlyBoughtTogether({ 
  currentProduct, 
  allProducts,
  className = '' 
}: FrequentlyBoughtTogetherProps) {
  const [recommendations, setRecommendations] = useState<TileProduct[]>([]);

  useEffect(() => {
    const context = getRecommendationContext();
    const products = recommendationService.getFrequentlyBoughtTogether(
      currentProduct, 
      allProducts, 
      context
    );
    setRecommendations(products);
  }, [currentProduct.id, allProducts]);

  if (recommendations.length === 0) {
    return null;
  }

  const totalPrice = currentProduct.pricePerM2GBP + 
    recommendations.reduce((sum, product) => sum + product.pricePerM2GBP, 0);

  return (
    <div className={`bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100 ${className}`}>
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">
          Frequently Bought Together
        </h3>
      </div>

      <div className="flex items-center gap-4 mb-4">
        {/* Current Product */}
        <div className="flex-shrink-0">
          <ProductMiniCard product={currentProduct} />
        </div>

        <div className="text-2xl text-gray-400">+</div>

        {/* Recommended Products */}
        {recommendations.map((product, index) => (
          <React.Fragment key={product.id}>
            <div className="flex-shrink-0">
              <ProductMiniCard product={product} />
            </div>
            {index < recommendations.length - 1 && (
              <div className="text-2xl text-gray-400">+</div>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-blue-200">
        <div className="text-sm text-gray-600">
          Bundle Price: <span className="font-semibold text-lg text-gray-900">
            {formatPrice(totalPrice, 'GBP')} per m²
          </span>
        </div>
        
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
          Add Bundle to Cart
        </button>
      </div>
    </div>
  );
}

interface ProductMiniCardProps {
  product: TileProduct;
}

function ProductMiniCard({ product }: ProductMiniCardProps) {
  const mainImage = product.images[0];

  return (
    <div className="w-24 text-center">
      <div className="w-20 h-20 rounded-lg bg-white border border-gray-200 overflow-hidden mx-auto mb-2">
        {mainImage && (
          <img
            src={mainImage.url}
            alt={product.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}
      </div>
      <div className="text-xs text-gray-600 line-clamp-2">
        {product.title}
      </div>
      <div className="text-xs font-medium text-gray-900 mt-1">
        {formatPrice(product.pricePerM2GBP, 'GBP')}
      </div>
    </div>
  );
}