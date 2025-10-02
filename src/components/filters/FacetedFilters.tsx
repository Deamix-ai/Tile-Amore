import React, { useState, useEffect, useMemo } from 'react';
import type { SearchFacets } from '../../lib/types';

interface FacetOption {
  value: string;
  count: number;
  selected: boolean;
}

interface FacetGroup {
  key: string;
  label: string;
  options: FacetOption[];
  isOpen: boolean;
}

interface FacetedFiltersProps {
  facets: { [key: string]: Array<{ value: string; count: number }> };
  selectedFacets: SearchFacets;
  onFacetChange: (facets: SearchFacets) => void;
  className?: string;
}

const FacetedFilters: React.FC<FacetedFiltersProps> = ({
  facets,
  selectedFacets,
  onFacetChange,
  className = '',
}) => {
  const [facetGroups, setFacetGroups] = useState<FacetGroup[]>([]);
  const [searchTerms, setSearchTerms] = useState<{ [key: string]: string }>({});

  // Facet configuration
  const facetConfig = {
    style: { label: 'Style', priority: 1 },
    colour: { label: 'Colour', priority: 2 },
    room: { label: 'Room', priority: 3 },
    size: { label: 'Size', priority: 4 },
    brand: { label: 'Brand', priority: 5 },
  };

  // Initialize facet groups
  useEffect(() => {
    const groups: FacetGroup[] = Object.entries(facets)
      .filter(([key]) => facetConfig[key as keyof typeof facetConfig])
      .map(([key, options]) => {
        const config = facetConfig[key as keyof typeof facetConfig];
        const selectedValues = selectedFacets[key as keyof SearchFacets] || [];
        
        return {
          key,
          label: config.label,
          isOpen: key === 'style' || selectedValues.length > 0, // Keep style open by default
          options: options.map(option => ({
            ...option,
            selected: selectedValues.includes(option.value),
          })),
        };
      })
      .sort((a, b) => {
        const aConfig = facetConfig[a.key as keyof typeof facetConfig];
        const bConfig = facetConfig[b.key as keyof typeof facetConfig];
        return aConfig.priority - bConfig.priority;
      });

    setFacetGroups(groups);
  }, [facets, selectedFacets]);

  // Filter options based on search term
  const getFilteredOptions = (group: FacetGroup): FacetOption[] => {
    const searchTerm = searchTerms[group.key] || '';
    if (!searchTerm) return group.options;
    
    return group.options.filter(option => 
      option.value.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Toggle facet group open/closed
  const toggleGroup = (key: string) => {
    setFacetGroups(prev => prev.map(group => 
      group.key === key 
        ? { ...group, isOpen: !group.isOpen }
        : group
    ));
  };

  // Handle facet selection
  const handleFacetToggle = (facetKey: string, value: string, selected: boolean) => {
    const newSelectedFacets = { ...selectedFacets };
    const currentValues = newSelectedFacets[facetKey as keyof SearchFacets] || [];
    
    if (selected) {
      // Add value if not already present
      if (!currentValues.includes(value)) {
        newSelectedFacets[facetKey as keyof SearchFacets] = [...currentValues, value];
      }
    } else {
      // Remove value
      newSelectedFacets[facetKey as keyof SearchFacets] = currentValues.filter(v => v !== value);
      
      // Remove empty arrays
      if (newSelectedFacets[facetKey as keyof SearchFacets]?.length === 0) {
        delete newSelectedFacets[facetKey as keyof SearchFacets];
      }
    }
    
    onFacetChange(newSelectedFacets);
  };

  // Clear all filters
  const clearAllFilters = () => {
    onFacetChange({});
  };

  // Clear specific facet group
  const clearFacetGroup = (facetKey: string) => {
    const newSelectedFacets = { ...selectedFacets };
    delete newSelectedFacets[facetKey as keyof SearchFacets];
    onFacetChange(newSelectedFacets);
  };

  // Count active filters
  const activeFilterCount = Object.values(selectedFacets).reduce(
    (count, values) => count + (values?.length || 0), 
    0
  );

  return (
    <div className={`bg-white rounded-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-2 text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </h3>
          
          {activeFilterCount > 0 && (
            <button
              onClick={clearAllFilters}
              className="text-sm text-blue-600 hover:text-blue-500 font-medium"
            >
              Clear All
            </button>
          )}
        </div>
      </div>
      
      {/* Facet Groups */}
      <div className="divide-y divide-gray-200">
        {facetGroups.map(group => {
          const filteredOptions = getFilteredOptions(group);
          const hasSelectedOptions = group.options.some(opt => opt.selected);
          
          return (
            <div key={group.key} className="">
              {/* Group Header */}
              <button
                onClick={() => toggleGroup(group.key)}
                className="w-full p-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center">
                  <span className="font-medium text-gray-900">
                    {group.label}
                  </span>
                  {hasSelectedOptions && (
                    <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                      {group.options.filter(opt => opt.selected).length}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  {hasSelectedOptions && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        clearFacetGroup(group.key);
                      }}
                      className="text-xs text-gray-500 hover:text-gray-700 px-1"
                    >
                      Clear
                    </button>
                  )}
                  
                  <svg 
                    className={`w-4 h-4 text-gray-500 transition-transform ${
                      group.isOpen ? 'rotate-180' : ''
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
                </div>
              </button>
              
              {/* Group Content */}
              {group.isOpen && (
                <div className="px-4 pb-4">
                  {/* Search Box for groups with many options */}
                  {group.options.length > 8 && (
                    <div className="mb-3">
                      <input
                        type="text"
                        placeholder={`Search ${group.label.toLowerCase()}...`}
                        value={searchTerms[group.key] || ''}
                        onChange={(e) => setSearchTerms(prev => ({ 
                          ...prev, 
                          [group.key]: e.target.value 
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  )}
                  
                  {/* Options */}
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {filteredOptions.length > 0 ? (
                      filteredOptions.map(option => (
                        <label 
                          key={option.value} 
                          className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-1 rounded"
                        >
                          <input
                            type="checkbox"
                            checked={option.selected}
                            onChange={(e) => handleFacetToggle(group.key, option.value, e.target.checked)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          
                          <span className="flex-1 text-sm text-gray-700">
                            {option.value}
                          </span>
                          
                          <span className="text-xs text-gray-500">
                            ({option.count})
                          </span>
                        </label>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 italic">
                        No options match your search
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FacetedFilters;