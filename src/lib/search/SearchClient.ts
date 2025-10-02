import type { TileProduct, SearchFacets, SearchResult } from '../types';

export interface SearchClient {
  /**
   * Search products with text query and facet filters
   */
  searchProducts(
    query: string,
    facets?: SearchFacets,
    page?: number,
    pageSize?: number
  ): Promise<SearchResult>;

  /**
   * Initialize/update the search index
   */
  indexProducts(products: TileProduct[]): Promise<void>;

  /**
   * Get search suggestions for autocomplete
   */
  getSuggestions(query: string, limit?: number): Promise<string[]>;

  /**
   * Get facet options and counts for current search
   */
  getFacetCounts(
    query?: string,
    facets?: SearchFacets
  ): Promise<{ [key: string]: Array<{ value: string; count: number }> }>;
}