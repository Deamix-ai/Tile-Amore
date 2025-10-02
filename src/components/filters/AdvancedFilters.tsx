import React, { useState, useEffect, useMemo } from 'react';
import { trackEvent } from '../../lib/analytics';
import type { TileProduct, SearchFacets } from '../../lib/types';

interface FilterState {
  priceRange: [number, number];
  colors: string[];
  styles: string[];
  brands: string[];
  inStockOnly: boolean;
  materials: string[];
  sizes: string[];
  rooms: string[];
  finishes: string[];
  searchTerm: string;
  sortBy: string;
}

interface AdvancedFiltersProps {
  products: TileProduct[];
  onFiltersChange: (filteredProducts: TileProduct[], activeFilters: SearchFacets) => void;
  className?: string;
}

const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({
  products,
  onFiltersChange,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    priceRange: [0, 200],
    colors: [],
    styles: [],
    brands: [],
    inStockOnly: false,
    materials: [],
    sizes: [],
    rooms: [],
    finishes: [],
    searchTerm: '',
    sortBy: 'relevance'
  });

  // Extract unique values for filter options
  const filterOptions = React.useMemo(() => {
    const colors = new Set<string>();
    const styles = new Set<string>();
    const brands = new Set<string>();
    const materials = new Set<string>();
    const sizes = new Set<string>();
    const rooms = new Set<string>();
    const finishes = new Set<string>();
    let maxPrice = 0;

    products.forEach(product => {
      maxPrice = Math.max(maxPrice, product.pricePerM2GBP);
      brands.add(product.brand);
      
      if (product.style) {
        product.style.forEach(style => styles.add(style));
      }
      
      if (product.colour) {
        product.colour.forEach(color => colors.add(color));
      }
      
      if (product.material) {
        materials.add(product.material);
      }
      
      if (product.size) {
        sizes.add(product.size);
      }
      
      if (product.room) {
        product.room.forEach(room => rooms.add(room));
      }
      
      if (product.finish) {
        finishes.add(product.finish);
      }
    });

    return {
      colors: Array.from(colors).sort(),
      styles: Array.from(styles).sort(),
      brands: Array.from(brands).sort(),
      materials: Array.from(materials).sort(),
      sizes: Array.from(sizes).sort(),
      rooms: Array.from(rooms).sort(),
      finishes: Array.from(finishes).sort(),
      maxPrice: Math.ceil(maxPrice / 10) * 10 // Round up to nearest 10
    };
  }, [products]);

  // Initialize price range based on products
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      priceRange: [0, filterOptions.maxPrice]
    }));
  }, [filterOptions.maxPrice]);

  // Apply filters whenever filters change
  useEffect(() => {
    let filteredProducts = products.filter(product => {
      // Search term filter
      if (filters.searchTerm.trim()) {
        const searchTerm = filters.searchTerm.toLowerCase();
        const searchableText = [
          product.title,
          product.brand,
          ...product.style,
          ...product.colour,
          product.material || '',
          product.finish || '',
          ...product.room
        ].join(' ').toLowerCase();
        
        if (!searchableText.includes(searchTerm)) {
          return false;
        }
      }

      // Price filter
      if (product.pricePerM2GBP < filters.priceRange[0] || product.pricePerM2GBP > filters.priceRange[1]) {
        return false;
      }

      // Brand filter
      if (filters.brands.length > 0 && !filters.brands.includes(product.brand)) {
        return false;
      }

      // Style filter
      if (filters.styles.length > 0 && !product.style.some(style => filters.styles.includes(style))) {
        return false;
      }

      // Color filter
      if (filters.colors.length > 0 && !product.colour.some(color => filters.colors.includes(color))) {
        return false;
      }

      // Material filter
      if (filters.materials.length > 0 && product.material && !filters.materials.includes(product.material)) {
        return false;
      }

      // Size filter
      if (filters.sizes.length > 0 && !filters.sizes.includes(product.size)) {
        return false;
      }

      // Room filter
      if (filters.rooms.length > 0 && !product.room.some(room => filters.rooms.includes(room))) {
        return false;
      }

      // Finish filter
      if (filters.finishes.length > 0 && product.finish && !filters.finishes.includes(product.finish)) {
        return false;
      }

      // Stock filter
      if (filters.inStockOnly && product.stockStatus !== 'in_stock') {
        return false;
      }

      return true;
    });

    // Apply sorting
    switch (filters.sortBy) {
      case 'price-asc':
        filteredProducts.sort((a, b) => a.pricePerM2GBP - b.pricePerM2GBP);
        break;
      case 'price-desc':
        filteredProducts.sort((a, b) => b.pricePerM2GBP - a.pricePerM2GBP);
        break;
      case 'name':
        filteredProducts.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'brand':
        filteredProducts.sort((a, b) => a.brand.localeCompare(b.brand));
        break;
      default:
        // Keep original order for relevance
        break;
    }

    // Create active filters object
    const activeFilters: SearchFacets = {};
    if (filters.styles.length > 0) activeFilters.style = filters.styles;
    if (filters.colors.length > 0) activeFilters.colour = filters.colors;
    if (filters.brands.length > 0) activeFilters.brand = filters.brands;
    if (filters.rooms.length > 0) activeFilters.room = filters.rooms;
    if (filters.sizes.length > 0) activeFilters.size = filters.sizes;

    onFiltersChange(filteredProducts, activeFilters);

    // Track filter usage
    trackEvent({
      event: 'use_advanced_filters',
      category: 'Product Discovery',
      action: 'filter_products',
      label: 'advanced_filters',
      customParameters: {
        filters_applied: Object.entries(filters).filter(([key, value]) => {
          if (Array.isArray(value)) return value.length > 0;
          if (key === 'inStockOnly') return value;
          if (key === 'priceRange') return value[0] > 0 || value[1] < filterOptions.maxPrice;
          return false;
        }).map(([key]) => key).join(','),
        results_count: filteredProducts.length,
      },
    });
  }, [filters, products, onFiltersChange, filterOptions.maxPrice]);

  const handleCheckboxChange = (filterType: 'colors' | 'styles' | 'brands' | 'materials' | 'sizes' | 'rooms' | 'finishes', value: string) => {
    setFilters(prev => {
      const currentArray = prev[filterType] as string[];
      return {
        ...prev,
        [filterType]: currentArray.includes(value)
          ? currentArray.filter(item => item !== value)
          : [...currentArray, value]
      };
    });
  };

  const handlePriceRangeChange = (minOrMax: 'min' | 'max', value: number) => {
    setFilters(prev => ({
      ...prev,
      priceRange: minOrMax === 'min' 
        ? [value, prev.priceRange[1]] 
        : [prev.priceRange[0], value]
    }));
  };

  const clearFilters = () => {
    setFilters({
      priceRange: [0, filterOptions.maxPrice],
      colors: [],
      styles: [],
      brands: [],
      inStockOnly: false,
      materials: [],
      sizes: [],
      rooms: [],
      finishes: [],
      searchTerm: '',
      sortBy: 'relevance'
    });

    trackEvent({
      event: 'clear_filters',
      category: 'Product Discovery',
      action: 'clear_filters',
      label: 'advanced_filters',
    });
  };

  const activeFiltersCount = [
    ...filters.colors,
    ...filters.styles,
    ...filters.brands,
    ...filters.materials,
    ...filters.sizes,
    ...filters.rooms,
    ...filters.finishes
  ].length + 
  (filters.inStockOnly ? 1 : 0) + 
  (filters.searchTerm.trim() ? 1 : 0) +
  (filters.priceRange[0] > 0 || filters.priceRange[1] < filterOptions.maxPrice ? 1 : 0);

  return (
    <div className={`relative ${className}`}>
      {/* Filter Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.707A1 1 0 013 7V4z" />
        </svg>
        Advanced Filters
        {activeFiltersCount > 0 && (
          <span className="ml-2 bg-blue-100 text-blue-800 text-xs font-medium px-2 py-0.5 rounded-full">
            {activeFiltersCount}
          </span>
        )}
      </button>

      {/* Filter Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-6 space-y-6 max-h-96 overflow-y-auto">
          {/* Search Input */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Search</h3>
            <div className="relative">
              <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search tiles..."
                value={filters.searchTerm}
                onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Sort By */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Sort By</h3>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="relevance">Relevance</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
              <option value="brand">Brand: A to Z</option>
            </select>
          </div>

          {/* Price Range */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Price Range (£/m²)</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="number"
                  min="0"
                  max={filterOptions.maxPrice}
                  value={filters.priceRange[0]}
                  onChange={(e) => handlePriceRangeChange('min', Number(e.target.value))}
                  className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="number"
                  min="0"
                  max={filterOptions.maxPrice}
                  value={filters.priceRange[1]}
                  onChange={(e) => handlePriceRangeChange('max', Number(e.target.value))}
                  className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <input
                type="range"
                min="0"
                max={filterOptions.maxPrice}
                value={filters.priceRange[1]}
                onChange={(e) => handlePriceRangeChange('max', Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Brands */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Brands</h3>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {filterOptions.brands.map(brand => (
                <label key={brand} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.brands.includes(brand)}
                    onChange={() => handleCheckboxChange('brands', brand)}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{brand}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Styles */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Styles</h3>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {filterOptions.styles.map(style => (
                <label key={style} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.styles.includes(style)}
                    onChange={() => handleCheckboxChange('styles', style)}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700 capitalize">{style}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 mb-3">Colors</h3>
            <div className="grid grid-cols-3 gap-2">
              {filterOptions.colors.map(color => (
                <label key={color} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filters.colors.includes(color)}
                    onChange={() => handleCheckboxChange('colors', color)}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700 capitalize truncate">{color}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Materials */}
          {filterOptions.materials.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Materials</h3>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {filterOptions.materials.map(material => (
                  <label key={material} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.materials.includes(material)}
                      onChange={() => handleCheckboxChange('materials', material)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700 capitalize">{material}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Room Types */}
          {filterOptions.rooms.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Suitable Rooms</h3>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {filterOptions.rooms.map(room => (
                  <label key={room} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.rooms.includes(room)}
                      onChange={() => handleCheckboxChange('rooms', room)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700 capitalize">{room}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Finishes */}
          {filterOptions.finishes.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Finishes</h3>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {filterOptions.finishes.map(finish => (
                  <label key={finish} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.finishes.includes(finish)}
                      onChange={() => handleCheckboxChange('finishes', finish)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700 capitalize">{finish}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Stock Filter */}
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={filters.inStockOnly}
                onChange={(e) => setFilters(prev => ({ ...prev, inStockOnly: e.target.checked }))}
                className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">In stock only</span>
            </label>
          </div>

          {/* Clear Filters */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={clearFilters}
              className="w-full bg-surface border border-border text-text hover:bg-surface-secondary hover:border-accent font-semibold h-10 px-4 py-2 text-sm rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              disabled={activeFiltersCount === 0}
            >
              Clear All Filters
            </button>
          </div>
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default AdvancedFilters;