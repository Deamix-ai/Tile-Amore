import { MeiliSearch } from 'meilisearch';
import type { SearchClient } from './SearchClient';
import type { TileProduct, SearchFacets, SearchResult } from '../types';

// MeiliSearch configuration with validation
const MEILI_HOST = import.meta.env.MEILISEARCH_HOST || import.meta.env.PUBLIC_MEILI_HOST || 'http://localhost:7700';
const MEILI_API_KEY = import.meta.env.MEILISEARCH_API_KEY || import.meta.env.PUBLIC_MEILI_API_KEY;
const INDEX_NAME = 'tiles';

// Validate MeiliSearch configuration
const isLocalDevelopment = MEILI_HOST === 'http://localhost:7700';

if (!MEILI_API_KEY && !isLocalDevelopment) {
  console.error('❌ Missing MeiliSearch API key for production host');
  if (import.meta.env.NODE_ENV === 'production') {
    throw new Error('Production MeiliSearch requires MEILISEARCH_API_KEY');
  }
}

if (!MEILI_HOST) {
  console.error('❌ Missing MeiliSearch host configuration');
}

// Export configuration for validation
export const meiliConfig = {
  host: MEILI_HOST,
  apiKey: MEILI_API_KEY,
  indexName: INDEX_NAME,
  isConfigured: !!(MEILI_HOST && (MEILI_API_KEY || isLocalDevelopment))
};

export class MeiliSearchClient implements SearchClient {
  private client: MeiliSearch;
  private index: any;

  constructor() {
    this.client = new MeiliSearch({
      host: MEILI_HOST,
      apiKey: MEILI_API_KEY,
    });
    this.index = this.client.index(INDEX_NAME);
  }

  async searchProducts(
    query: string,
    facets: SearchFacets = {},
    page: number = 1,
    pageSize: number = 20
  ): Promise<SearchResult> {
    try {
      // Build filter conditions
      const filters: string[] = [];
      
      if (facets.style?.length) {
        filters.push(`style IN [${facets.style.map(s => `"${s}"`).join(', ')}]`);
      }
      
      if (facets.colour?.length) {
        filters.push(`colour IN [${facets.colour.map(c => `"${c}"`).join(', ')}]`);
      }
      
      if (facets.room?.length) {
        filters.push(`room IN [${facets.room.map(r => `"${r}"`).join(', ')}]`);
      }
      
      if (facets.size?.length) {
        filters.push(`size IN [${facets.size.map(s => `"${s}"`).join(', ')}]`);
      }
      
      if (facets.brand?.length) {
        filters.push(`brand IN [${facets.brand.map(b => `"${b}"`).join(', ')}]`);
      }

      const searchResponse = await this.index.search(query, {
        filter: filters.length > 0 ? filters : undefined,
        offset: (page - 1) * pageSize,
        limit: pageSize,
        facets: ['style', 'colour', 'room', 'size', 'brand'],
      });

      // Transform facets to our format
      const facetResults: { [key: string]: Array<{ value: string; count: number }> } = {};
      
      if (searchResponse.facetDistribution) {
        Object.keys(searchResponse.facetDistribution).forEach(facetName => {
          const facetData = searchResponse.facetDistribution![facetName];
          facetResults[facetName] = Object.entries(facetData)
            .map(([value, count]) => ({ value, count: count as number }))
            .sort((a, b) => b.count - a.count);
        });
      }

      return {
        products: searchResponse.hits as TileProduct[],
        facets: facetResults,
        totalCount: searchResponse.estimatedTotalHits || searchResponse.hits.length,
        page,
        pageSize,
      };
    } catch (error) {
      console.error('Meilisearch error:', error);
      return {
        products: [],
        facets: {},
        totalCount: 0,
        page,
        pageSize,
      };
    }
  }

  async indexProducts(products: TileProduct[]): Promise<void> {
    try {
      // Configure index settings
      await this.index.updateSettings({
        searchableAttributes: [
          'title',
          'brand', 
          'style',
          'colour',
          'room',
          'finish',
          'material',
          'seo.description',
        ],
        filterableAttributes: [
          'style',
          'colour', 
          'room',
          'size',
          'brand',
          'stockStatus',
          'pricePerM2GBP',
        ],
        sortableAttributes: [
          'pricePerM2GBP',
          'title',
        ],
      });

      // Index products with handle as primary key
      const documents = products.map(product => ({
        ...product,
        id: product.handle, // Override the id field with handle for MeiliSearch
      }));

      const task = await this.index.addDocuments(documents, {
        primaryKey: 'id',
      });

      console.log(`✅ Indexed ${documents.length} products in Meilisearch (Task: ${task.taskUid})`);
    } catch (error) {
      console.error('Meilisearch indexing error:', error);
      throw error;
    }
  }

  async getSuggestions(query: string, limit: number = 10): Promise<string[]> {
    try {
      const searchResponse = await this.index.search(query, {
        limit,
        attributesToRetrieve: ['title'],
      });

      return searchResponse.hits.map((hit: any) => hit.title);
    } catch (error) {
      console.error('Meilisearch suggestions error:', error);
      return [];
    }
  }

  async getFacetCounts(
    query: string = '',
    facets: SearchFacets = {}
  ): Promise<{ [key: string]: Array<{ value: string; count: number }> }> {
    try {
      const searchResponse = await this.index.search(query, {
        limit: 0,
        facets: ['style', 'colour', 'room', 'size', 'brand'],
      });

      const facetResults: { [key: string]: Array<{ value: string; count: number }> } = {};
      
      if (searchResponse.facetDistribution) {
        Object.keys(searchResponse.facetDistribution).forEach(facetName => {
          const facetData = searchResponse.facetDistribution![facetName];
          facetResults[facetName] = Object.entries(facetData)
            .map(([value, count]) => ({ value, count: count as number }))
            .sort((a, b) => b.count - a.count);
        });
      }

      return facetResults;
    } catch (error) {
      console.error('Meilisearch facet counts error:', error);
      return {};
    }
  }
}