import { useState, useEffect, useRef, type FC } from 'react';
import type { TileProduct, SearchFacets } from '../../lib/types';

interface SearchAutocompleteProps {
  products: TileProduct[];
  onSearch: (query: string, filters: SearchFacets) => void;
  onProductSelect: (product: TileProduct) => void;
}

interface SearchSuggestion {
  type: 'product' | 'category' | 'brand' | 'suggestion';
  title: string;
  subtitle?: string;
  data?: TileProduct | string;
  icon?: string;
}

export const SearchAutocomplete: FC<SearchAutocompleteProps> = ({
  products,
  onSearch,
  onProductSelect
}) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('tileamore_recent_searches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Generate suggestions based on query
  useEffect(() => {
    if (!query.trim()) {
      // Show recent searches and popular categories when empty
      const popularCategories = [
        { type: 'category' as const, title: 'Metro Tiles', icon: '🔲' },
        { type: 'category' as const, title: 'Natural Stone', icon: '🪨' },
        { type: 'category' as const, title: 'Wood Effect', icon: '🌳' },
        { type: 'category' as const, title: 'Hexagon', icon: '⬡' },
        { type: 'category' as const, title: 'Mosaic', icon: '🧩' }
      ];

      const recentSuggestions = recentSearches.slice(0, 3).map(search => ({
        type: 'suggestion' as const,
        title: search,
        icon: '🕒'
      }));

      setSuggestions([...recentSuggestions, ...popularCategories]);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const newSuggestions: SearchSuggestion[] = [];

    // Product matches
    const productMatches = products
      .filter(product => 
        product.title.toLowerCase().includes(lowerQuery) ||
        product.brand.toLowerCase().includes(lowerQuery) ||
        product.style.some(s => s.toLowerCase().includes(lowerQuery)) ||
        product.colour.some(c => c.toLowerCase().includes(lowerQuery)) ||
        product.material?.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 5)
      .map(product => ({
        type: 'product' as const,
        title: product.title,
        subtitle: `${product.brand} • ${product.style.join(', ')}`,
        data: product,
        icon: '🏠'
      }));

    // Brand matches
    const brands = [...new Set(products.map(p => p.brand))]
      .filter(brand => brand.toLowerCase().includes(lowerQuery))
      .slice(0, 3)
      .map(brand => ({
        type: 'brand' as const,
        title: brand,
        subtitle: 'Brand',
        data: brand,
        icon: '🏷️'
      }));

    // Category matches
    const categories = [...new Set(products.flatMap(p => p.style))]
      .filter(style => style.toLowerCase().includes(lowerQuery))
      .slice(0, 3)
      .map(style => ({
        type: 'category' as const,
        title: style,
        subtitle: 'Category',
        data: style,
        icon: '📂'
      }));

    // Search suggestions
    const searchSuggestions = [
      `${query} tiles`,
      `${query} bathroom`,
      `${query} kitchen`,
      `${query} flooring`
    ]
      .filter(suggestion => suggestion !== query)
      .slice(0, 2)
      .map(suggestion => ({
        type: 'suggestion' as const,
        title: suggestion,
        icon: '🔍'
      }));

    newSuggestions.push(...productMatches, ...brands, ...categories, ...searchSuggestions);
    setSuggestions(newSuggestions.slice(0, 10));
  }, [query, products, recentSearches]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setIsOpen(true);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (activeIndex >= 0) {
          handleSuggestionClick(suggestions[activeIndex]);
        } else {
          handleSearch();
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setActiveIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    switch (suggestion.type) {
      case 'product':
        if (suggestion.data && typeof suggestion.data === 'object') {
          onProductSelect(suggestion.data as TileProduct);
        }
        break;
      case 'brand':
        onSearch('', { brand: [suggestion.data as string] });
        addToRecentSearches(suggestion.title);
        break;
      case 'category':
        onSearch('', { style: [suggestion.data as string] });
        addToRecentSearches(suggestion.title);
        break;
      case 'suggestion':
        setQuery(suggestion.title);
        onSearch(suggestion.title, {});
        addToRecentSearches(suggestion.title);
        break;
    }
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query.trim(), {});
      addToRecentSearches(query.trim());
      setIsOpen(false);
    }
  };

  const addToRecentSearches = (search: string) => {
    const updated = [search, ...recentSearches.filter(s => s !== search)].slice(0, 10);
    setRecentSearches(updated);
    localStorage.setItem('tileamore_recent_searches', JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('tileamore_recent_searches');
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          ref={inputRef}
          type="text"
          className="block w-full pl-10 pr-12 py-4 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent text-lg"
          placeholder="Search tiles, brands, styles..."
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute inset-y-0 right-8 flex items-center text-gray-400 hover:text-gray-600"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        <button
          onClick={handleSearch}
          className="absolute inset-y-0 right-0 px-4 py-2 bg-accent text-white rounded-r-lg hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent"
        >
          Search
        </button>
      </div>

      {isOpen && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto"
        >
          {!query && recentSearches.length > 0 && (
            <div className="p-3 border-b border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Recent Searches</span>
                <button
                  onClick={clearRecentSearches}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
          
          {suggestions.map((suggestion, index) => (
            <button
              key={`${suggestion.type}-${suggestion.title}-${index}`}
              className={`w-full px-4 py-3 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none flex items-center space-x-3 ${
                activeIndex === index ? 'bg-gray-50' : ''
              }`}
              onClick={() => handleSuggestionClick(suggestion)}
            >
              <span className="text-lg">{suggestion.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">
                  {suggestion.title}
                </div>
                {suggestion.subtitle && (
                  <div className="text-xs text-gray-500 truncate">
                    {suggestion.subtitle}
                  </div>
                )}
              </div>
              {suggestion.type === 'product' && (
                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};