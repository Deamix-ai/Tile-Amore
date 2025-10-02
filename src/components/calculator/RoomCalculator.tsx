import React, { useState, useEffect } from 'react';
import type { TileProduct, RoomCalculation } from '../../lib/types';
import { calculateRoomRequirements } from '../../lib/shopify';

interface RoomCalculatorProps {
  product: TileProduct;
  onAddToCart?: (calculation: RoomCalculation) => void;
  className?: string;
}

const RoomCalculator: React.FC<RoomCalculatorProps> = ({
  product,
  onAddToCart,
  className = '',
}) => {
  const [length, setLength] = useState<string>('');
  const [width, setWidth] = useState<string>('');
  const [wastage, setWastage] = useState<number>(10);
  const [calculation, setCalculation] = useState<RoomCalculation | null>(null);
  const [unit, setUnit] = useState<'meters' | 'feet'>('meters');
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Convert feet to meters
  const convertToMeters = (value: number, fromUnit: string): number => {
    return fromUnit === 'feet' ? value * 0.3048 : value;
  };

  // Format area display
  const formatArea = (areaM2: number): string => {
    if (unit === 'feet') {
      const areaSqFt = areaM2 * 10.764;
      return `${areaSqFt.toFixed(1)} sq ft (${areaM2.toFixed(1)} m²)`;
    }
    return `${areaM2.toFixed(1)} m²`;
  };

  // Calculate room requirements when inputs change
  useEffect(() => {
    const lengthNum = parseFloat(length);
    const widthNum = parseFloat(width);
    
    if (lengthNum > 0 && widthNum > 0 && product.boxCoverageM2) {
      // Convert to meters if needed
      const lengthM = convertToMeters(lengthNum, unit);
      const widthM = convertToMeters(widthNum, unit);
      
      const { area, boxes } = calculateRoomRequirements(
        lengthM,
        widthM,
        wastage,
        product.boxCoverageM2
      );
      
      const totalCost = boxes * product.pricePerBoxGBP;
      
      setCalculation({
        length: lengthM,
        width: widthM,
        wastage,
        area,
        boxes,
        totalCost,
      });
    } else {
      setCalculation(null);
    }
  }, [length, width, wastage, unit, product]);

  // Handle add to cart
  const handleAddToCart = () => {
    if (calculation && onAddToCart) {
      onAddToCart(calculation);
      
      // Show success message
      const event = new CustomEvent('calculator:add-to-cart', {
        detail: {
          product,
          calculation,
        }
      });
      window.dispatchEvent(event);
    }
  };

  // Reset calculator
  const reset = () => {
    setLength('');
    setWidth('');
    setWastage(10);
    setCalculation(null);
  };

  if (!product.boxCoverageM2 || !product.pricePerBoxGBP) {
    return (
      <div className={`bg-gray-50 border border-gray-200 rounded-lg p-4 ${className}`}>
        <p className="text-sm text-gray-600">
          Room calculator not available for this product. Please contact us for assistance.
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      {/* Header */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="w-full p-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Room Calculator
          </h3>
          <p className="text-sm text-gray-600">
            Calculate tiles needed for your space
          </p>
        </div>
        
        <svg 
          className={`w-5 h-5 text-gray-500 transition-transform ${
            isCollapsed ? 'rotate-0' : 'rotate-180'
          }`}
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M19 9l-7 7-7-7" 
          />
        </svg>
      </button>
      
      {!isCollapsed && (
        <div className="p-4 border-t border-gray-200 space-y-4">
          {/* Unit Toggle */}
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700">Units:</span>
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setUnit('meters')}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  unit === 'meters'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Meters
              </button>
              <button
                onClick={() => setUnit('feet')}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  unit === 'feet'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Feet
              </button>
            </div>
          </div>
          
          {/* Room Dimensions */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="length" className="block text-sm font-medium text-gray-700 mb-1">
                Length ({unit === 'meters' ? 'm' : 'ft'})
              </label>
              <input
                type="number"
                id="length"
                value={length}
                onChange={(e) => setLength(e.target.value)}
                step="0.1"
                min="0"
                placeholder="0.0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label htmlFor="width" className="block text-sm font-medium text-gray-700 mb-1">
                Width ({unit === 'meters' ? 'm' : 'ft'})
              </label>
              <input
                type="number"
                id="width"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                step="0.1"
                min="0"
                placeholder="0.0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          {/* Wastage */}
          <div>
            <label htmlFor="wastage" className="block text-sm font-medium text-gray-700 mb-1">
              Wastage: {wastage}%
            </label>
            <input
              type="range"
              id="wastage"
              value={wastage}
              onChange={(e) => setWastage(parseInt(e.target.value))}
              min="5"
              max="20"
              step="1"
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>5%</span>
              <span className="text-blue-600 font-medium">{wastage}%</span>
              <span>20%</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              Recommended: 10% for standard rooms, 15-20% for complex layouts
            </p>
          </div>
          
          {/* Results */}
          {calculation && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
              <h4 className="font-semibold text-blue-900">Calculation Results</h4>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-700">Room Area:</span>
                  <p className="font-semibold text-blue-900">
                    {formatArea(calculation.length * calculation.width)}
                  </p>
                </div>
                
                <div>
                  <span className="text-blue-700">Area + Wastage:</span>
                  <p className="font-semibold text-blue-900">
                    {formatArea(calculation.area)}
                  </p>
                </div>
                
                <div>
                  <span className="text-blue-700">Boxes Needed:</span>
                  <p className="font-semibold text-blue-900">
                    {calculation.boxes} boxes
                  </p>
                </div>
                
                <div>
                  <span className="text-blue-700">Total Cost:</span>
                  <p className="font-bold text-blue-900 text-lg">
                    £{calculation.totalCost.toFixed(2)}
                  </p>
                </div>
              </div>
              
              <div className="text-xs text-blue-700 bg-blue-100 p-2 rounded">
                <p className="font-medium mb-1">Coverage Details:</p>
                <p>Each box covers {product.boxCoverageM2}m² and costs £{product.pricePerBoxGBP.toFixed(2)}</p>
                {product.tilesPerBox && (
                  <p>{product.tilesPerBox} tiles per box</p>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                {onAddToCart && (
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-10 px-4 py-2 rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    Add {calculation.boxes} Boxes to Cart
                  </button>
                )}
                
                <button
                  onClick={reset}
                  className="bg-surface border border-border text-text hover:bg-surface-secondary hover:border-accent font-semibold h-10 px-4 py-2 rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
          
          {/* Helper Text */}
          <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
            <p className="font-medium mb-1">💡 Tips:</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Measure your room carefully for accurate results</li>
              <li>Add extra wastage for diagonal layouts or complex cuts</li>
              <li>Consider ordering 5-10% extra for future repairs</li>
              <li>Professional installation recommended for best results</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomCalculator;