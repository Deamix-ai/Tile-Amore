import { useState, useEffect, type FC } from 'react';
import type { TileProduct, SearchFacets } from '../../lib/types';

interface FacetedNavigationProps {
  products: TileProduct[];
  activeFilters: SearchFacets;
  onFiltersChange: (filters: SearchFacets) => void;
  className?: string;
}

interface FacetOption {
  value: string;
  count: number;
  selected: boolean;
}

interface FacetGroup {
  key: keyof SearchFacets;
  label: string;
  icon: string;
  options: FacetOption[];
  expanded: boolean;
}

export const FacetedNavigation: FC<FacetedNavigationProps> = ({
  products,
  activeFilters,
  onFiltersChange,
  className = ''
}) => {
  const [facetGroups, setFacetGroups] = useState<FacetGroup[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [activePriceRange, setActivePriceRange] = useState<[number, number]>([0, 200]);

  // Initialize facet groups
  useEffect(() => {
    const filteredProducts = applyNonPriceFilters(products, activeFilters);
    
    // Calculate price range
    const prices = products.map(p => p.pricePerM2GBP);
    const minPrice = Math.floor(Math.min(...prices) / 10) * 10;
    const maxPrice = Math.ceil(Math.max(...prices) / 10) * 10;
    setPriceRange([minPrice, maxPrice]);
    
    if (activePriceRange[0] === 0 && activePriceRange[1] === 200) {
      setActivePriceRange([minPrice, maxPrice]);
    }

    const groups: FacetGroup[] = [
      {
        key: 'style',
        label: 'Style',
        icon: '🎨',
        expanded: true,
        options: calculateFacetOptions(filteredProducts, 'style', activeFilters.style)
      },
      {
        key: 'colour',
        label: 'Colour',
        icon: '🌈',
        expanded: false,
        options: calculateFacetOptions(filteredProducts, 'colour', activeFilters.colour)
      },
      {
        key: 'room',
        label: 'Room',
        icon: '🏠',
        expanded: false,
        options: calculateFacetOptions(filteredProducts, 'room', activeFilters.room)
      },
      {
        key: 'size',
        label: 'Size',
        icon: '📐', 
        expanded: false,
        options: calculateSizeOptions(filteredProducts, activeFilters.size)
      },
      {
        key: 'brand',
        label: 'Brand',
        icon: '🏷️',
        expanded: false,
        options: calculateBrandOptions(filteredProducts, activeFilters.brand)
      }
    ];

    setFacetGroups(groups);
  }, [products, activeFilters]);

  const applyNonPriceFilters = (products: TileProduct[], filters: SearchFacets): TileProduct[] => {
    return products.filter(product => {
      if (filters.style?.length && !filters.style.some(s => product.style.includes(s))) {
        return false;
      }
      if (filters.colour?.length && !filters.colour.some(c => product.colour.includes(c))) {
        return false;
      }
      if (filters.room?.length && !filters.room.some(r => product.room.includes(r))) {
        return false;
      }
      if (filters.size?.length && !filters.size.includes(product.size)) {
        return false;
      }
      if (filters.brand?.length && !filters.brand.includes(product.brand)) {
        return false;
      }
      return true;
    });
  };

  const calculateFacetOptions = (
    products: TileProduct[], 
    facetKey: 'style' | 'colour' | 'room', 
    selected?: string[]
  ): FacetOption[] => {
    const counts = new Map<string, number>();
    
    products.forEach(product => {
      const values = product[facetKey];
      values.forEach(value => {
        counts.set(value, (counts.get(value) || 0) + 1);
      });
    });

    return Array.from(counts.entries())
      .map(([value, count]) => ({
        value,
        count,
        selected: selected?.includes(value) || false
      }))
      .sort((a, b) => {
        if (a.selected && !b.selected) return -1;
        if (!a.selected && b.selected) return 1;
        return b.count - a.count;
      });
  };

  const calculateSizeOptions = (products: TileProduct[], selected?: string[]): FacetOption[] => {
    const counts = new Map<string, number>();
    
    products.forEach(product => {
      counts.set(product.size, (counts.get(product.size) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([value, count]) => ({
        value,
        count,
        selected: selected?.includes(value) || false
      }))
      .sort((a, b) => {
        if (a.selected && !b.selected) return -1;
        if (!a.selected && b.selected) return 1;
        return b.count - a.count;
      });
  };

  const calculateBrandOptions = (products: TileProduct[], selected?: string[]): FacetOption[] => {
    const counts = new Map<string, number>();
    
    products.forEach(product => {
      counts.set(product.brand, (counts.get(product.brand) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([value, count]) => ({
        value,
        count,
        selected: selected?.includes(value) || false
      }))
      .sort((a, b) => {
        if (a.selected && !b.selected) return -1;
        if (!a.selected && b.selected) return 1;
        return b.count - a.count;
      });
  };

  const toggleFacet = (facetKey: keyof SearchFacets, value: string) => {
    const currentValues = activeFilters[facetKey] || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];

    onFiltersChange({
      ...activeFilters,
      [facetKey]: newValues.length > 0 ? newValues : undefined
    });
  };

  const toggleGroupExpanded = (groupKey: keyof SearchFacets) => {
    setFacetGroups(groups =>
      groups.map(group =>
        group.key === groupKey
          ? { ...group, expanded: !group.expanded }
          : group
      )
    );
  };

  const clearAllFilters = () => {
    onFiltersChange({});
    setActivePriceRange(priceRange);
  };

  const clearFacetGroup = (facetKey: keyof SearchFacets) => {
    onFiltersChange({
      ...activeFilters,
      [facetKey]: undefined
    });
  };

  const getActiveFilterCount = () => {
    return Object.values(activeFilters).reduce(
      (count, values) => count + (values?.length || 0),
      0
    );
  };

  const handlePriceRangeChange = (newRange: [number, number]) => {
    setActivePriceRange(newRange);
    // Apply price filter to products here if needed
  };

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">
          Filter Results
          {getActiveFilterCount() > 0 && (
            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent text-white">
              {getActiveFilterCount()}
            </span>
          )}
        </h3>
        {getActiveFilterCount() > 0 && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-accent hover:text-accent-hover font-medium"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Price Range */}
      <div className="mb-8 pb-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-medium text-gray-900 flex items-center">
            <span className="mr-2">💰</span>
            Price per m²
          </h4>
        </div>
        <div className="space-y-4">
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Min Price</label>
              <input
                type="number"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent"
                value={activePriceRange[0]}
                onChange={(e) => handlePriceRangeChange([parseInt(e.target.value) || 0, activePriceRange[1]])}
                min={priceRange[0]}
                max={priceRange[1]}
              />
            </div>
            <div className="text-gray-400">-</div>
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Max Price</label>
              <input
                type="number"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent"
                value={activePriceRange[1]}
                onChange={(e) => handlePriceRangeChange([activePriceRange[0], parseInt(e.target.value) || priceRange[1]])}
                min={priceRange[0]}
                max={priceRange[1]}
              />
            </div>
          </div>
          <div className="text-xs text-gray-500">
            Range: £{priceRange[0]} - £{priceRange[1]} per m²
          </div>
        </div>
      </div>

      {/* Facet Groups */}
      <div className="space-y-6">
        {facetGroups.map(group => (
          <div key={group.key} className="border-b border-gray-200 pb-6 last:border-b-0 last:pb-0">
            <button
              onClick={() => toggleGroupExpanded(group.key)}
              className="flex items-center justify-between w-full text-left"
            >
              <h4 className="font-medium text-gray-900 flex items-center">
                <span className="mr-2">{group.icon}</span>
                {group.label}
                {(activeFilters[group.key]?.length || 0) > 0 && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-accent text-white">
                    {activeFilters[group.key]?.length}
                  </span>
                )}
              </h4>
              <div className="flex items-center space-x-2">
                {(activeFilters[group.key]?.length || 0) > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      clearFacetGroup(group.key);
                    }}
                    className="text-xs text-accent hover:text-accent-hover"
                  >
                    Clear
                  </button>
                )}
                <svg
                  className={`h-5 w-5 text-gray-400 transition-transform ${
                    group.expanded ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            {group.expanded && (
              <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
                {group.options.length === 0 ? (
                  <p className="text-sm text-gray-500 py-2">No options available</p>
                ) : (
                  group.options.map(option => (
                    <label
                      key={option.value}
                      className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded"
                    >
                      <input
                        type="checkbox"
                        checked={option.selected}
                        onChange={() => toggleFacet(group.key, option.value)}
                        className="h-4 w-4 text-accent focus:ring-accent border-gray-300 rounded"
                      />
                      <span className="flex-1 text-sm text-gray-700">
                        {option.value}
                      </span>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                        {option.count}
                      </span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Active Filters Summary */}
      {getActiveFilterCount() > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h5 className="text-sm font-medium text-gray-900 mb-3">Active Filters</h5>
          <div className="flex flex-wrap gap-2">
            {Object.entries(activeFilters).map(([key, values]) =>
              values?.map(value => (
                <span
                  key={`${key}-${value}`}
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-accent text-white"
                >
                  {value}
                  <button
                    onClick={() => toggleFacet(key as keyof SearchFacets, value)}
                    className="flex-shrink-0 ml-1.5 h-4 w-4 rounded-full inline-flex items-center justify-center text-accent-hover hover:bg-accent-hover hover:text-white focus:outline-none focus:bg-accent-hover focus:text-white"
                  >
                    <svg className="h-2 w-2" stroke="currentColor" fill="none" viewBox="0 0 8 8">
                      <path strokeLinecap="round" strokeWidth="1.5" d="m1 1 6 6m0-6L1 7" />
                    </svg>
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};