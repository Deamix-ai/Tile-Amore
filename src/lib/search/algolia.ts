import { algoliasearch } from 'algoliasearch';
import type { SearchClient as AlgoliaSearchClient } from 'algoliasearch';
import type { SearchClient } from './SearchClient';
import type { TileProduct, SearchFacets, SearchResult } from '../types';

// Algolia configuration with validation
const APP_ID = import.meta.env.ALGOLIA_APP_ID;
const ADMIN_API_KEY = import.meta.env.ALGOLIA_ADMIN_KEY;
const SEARCH_API_KEY = import.meta.env.PUBLIC_ALGOLIA_SEARCH_KEY;
const INDEX_NAME = import.meta.env.ALGOLIA_INDEX_NAME || 'tiles';

// Validate Algolia configuration
if (!APP_ID) {
  console.error('❌ Missing ALGOLIA_APP_ID environment variable');
  if (import.meta.env.NODE_ENV === 'production') {
    throw new Error('Production deployment requires ALGOLIA_APP_ID');
  }
}

if (!SEARCH_API_KEY) {
  console.error('❌ Missing PUBLIC_ALGOLIA_SEARCH_KEY environment variable');
  if (import.meta.env.NODE_ENV === 'production') {
    throw new Error('Production deployment requires PUBLIC_ALGOLIA_SEARCH_KEY');
  }
}

if (!ADMIN_API_KEY) {
  console.warn('⚠️ Missing ALGOLIA_ADMIN_KEY - indexing operations will be limited');
  if (import.meta.env.NODE_ENV === 'production') {
    console.warn('⚠️ Production indexing requires ALGOLIA_ADMIN_KEY');
  }
}

// Export configuration for validation
export const algoliaConfig = {
  appId: APP_ID,
  searchKey: SEARCH_API_KEY,
  adminKey: ADMIN_API_KEY,
  indexName: INDEX_NAME,
  isConfigured: !!(APP_ID && SEARCH_API_KEY),
  canIndex: !!(APP_ID && ADMIN_API_KEY)
};

export class AlgoliaSearchClient implements SearchClient {
  private client: any = null;
  private index: any = null;

  constructor() {
    if (APP_ID && SEARCH_API_KEY) {
      this.client = algoliasearch(APP_ID, SEARCH_API_KEY);
      this.index = this.client.initIndex(INDEX_NAME);
    }
  }

  async searchProducts(
    query: string,
    facets: SearchFacets = {},
    page: number = 1,
    pageSize: number = 20
  ): Promise<SearchResult> {
    if (!this.index) {
      console.warn('Algolia not configured, returning empty results');
      return {
        products: [],
        facets: {},
        totalCount: 0,
        page,
        pageSize,
      };
    }

    try {
      // Build filter strings for facets
      const filters: string[] = [];
      
      if (facets.style?.length) {
        filters.push(`(${facets.style.map(s => `style:"${s}"`).join(' OR ')})`);
      }
      
      if (facets.colour?.length) {
        filters.push(`(${facets.colour.map(c => `colour:"${c}"`).join(' OR ')})`);
      }
      
      if (facets.room?.length) {
        filters.push(`(${facets.room.map(r => `room:"${r}"`).join(' OR ')})`);
      }
      
      if (facets.size?.length) {
        filters.push(`(${facets.size.map(s => `size:"${s}"`).join(' OR ')})`);
      }
      
      if (facets.brand?.length) {
        filters.push(`(${facets.brand.map(b => `brand:"${b}"`).join(' OR ')})`);
      }
      
      // Tile-specific facets
      if (facets.material?.length) {
        filters.push(`(${facets.material.map(m => `material:"${m}"`).join(' OR ')})`);
      }
      
      if (facets.finish?.length) {
        filters.push(`(${facets.finish.map(f => `finish:"${f}"`).join(' OR ')})`);
      }
      
      if (facets.rRating?.length) {
        filters.push(`(${facets.rRating.map(r => `rRating:"${r}"`).join(' OR ')})`);
      }
      
      if (facets.slipResistance?.length) {
        filters.push(`(${facets.slipResistance.map(s => `slipResistance:"${s}"`).join(' OR ')})`);
      }
      
      // Boolean filters
      if (facets.rectified !== undefined) {
        filters.push(`rectified:${facets.rectified}`);
      }
      
      if (facets.ukca_compliant !== undefined) {
        filters.push(`ukca_compliant:${facets.ukca_compliant}`);
      }

      const searchResponse = await this.index.search(query, {
        filters: filters.join(' AND '),
        page: page - 1, // Algolia is 0-indexed
        hitsPerPage: pageSize,
        facets: [
          'style', 'colour', 'room', 'size', 'brand',
          'material', 'finish', 'rRating', 'slipResistance',
          'rectified', 'ukca_compliant'
        ],
        maxValuesPerFacet: 100,
        attributesToRetrieve: [
          'objectID', 'handle', 'title', 'brand', 'vendor',
          'style', 'colour', 'room', 'size', 'finish', 'material',
          'rRating', 'slipResistance', 'rectified', 'ukca_compliant',
          'pricePerM2GBP', 'pricePerBoxGBP', 'samplePriceGBP',
          'images', 'seo', 'stockStatus', 'availableForSale'
        ],
        attributesToHighlight: ['title', 'material', 'finish', 'style'],
        attributesToSnippet: ['seo.description:20'],
      });

      // Transform facets to our format
      const facetResults: { [key: string]: Array<{ value: string; count: number }> } = {};
      
      if (searchResponse.facets) {
        Object.keys(searchResponse.facets).forEach(facetName => {
          facetResults[facetName] = Object.entries(searchResponse.facets![facetName])
            .map(([value, count]) => ({ value, count: count as number }))
            .sort((a, b) => b.count - a.count);
        });
      }

      return {
        products: searchResponse.hits as TileProduct[],
        facets: facetResults,
        totalCount: searchResponse.nbHits,
        page,
        pageSize,
      };
    } catch (error) {
      console.error('Algolia search error:', error);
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
    if (!this.index || !ADMIN_API_KEY) {
      console.warn('Algolia not configured for indexing (missing admin key), skipping indexing');
      return;
    }

    try {
      // Configure index settings for tile-specific search
      // Note: Using existing index instance since we're in the same class

      // Configure index settings for tile-specific search
      await this.index.setSettings({
        // Searchable attributes (ordered by importance)
        searchableAttributes: [
          'title',
          'brand,vendor',
          'material',
          'finish',
          'style',
          'colour,colourVariants',
          'room,roomSuitability',
          'seo.title',
          'seo.description'
        ],
        // Attributes for faceting
        attributesForFaceting: [
          'style',
          'colour',
          'room',
          'size',
          'brand',
          'vendor',
          'material',
          'finish',
          'rRating',
          'slipResistance',
          'rectified',
          'ukca_compliant',
          'stockStatus',
          'availableForSale'
        ],
        // Custom ranking (business metrics)
        customRanking: [
          'desc(availableForSale)',
          'asc(pricePerM2GBP)',
          'desc(ukca_compliant)'
        ],
        // Ranking formula adjustments
        ranking: [
          'typo',
          'geo',
          'words',
          'filters',
          'proximity',
          'attribute',
          'exact',
          'custom'
        ],
        // Highlighting and snippeting
        attributesToHighlight: ['title', 'material', 'finish', 'style'],
        attributesToSnippet: ['seo.description:20'],
        highlightPreTag: '<mark>',
        highlightPostTag: '</mark>',
        // Performance settings
        hitsPerPage: 20,
        maxValuesPerFacet: 100,
        // Typo tolerance
        minWordSizefor1Typo: 4,
        minWordSizefor2Typos: 8,
        typoTolerance: true,
        allowTyposOnNumericTokens: false,
        // Query rules and personalization
        enableRules: true,
        enablePersonalization: false
      });

      console.log('✅ Algolia index settings configured');

      // Transform products for Algolia indexing
      const records = products.map(product => ({
        objectID: product.handle,
        ...product,
        // Flatten arrays for better searchability
        _tags: [
          ...product.style,
          ...product.colour,
          ...product.room,
          ...(product.roomSuitability || []),
          ...(product.styleTag || []),
          ...(product.colourVariants || []),
          product.size,
          product.brand,
          product.vendor,
          product.finish,
          product.material,
          product.rRating,
          product.slipResistance
        ].filter(Boolean),
        // Ensure numeric fields are properly typed
        pricePerM2GBP: Number(product.pricePerM2GBP) || 0,
        pricePerBoxGBP: Number(product.pricePerBoxGBP) || 0,
        samplePriceGBP: product.samplePriceGBP ? Number(product.samplePriceGBP) : undefined,
        thicknessMm: product.thicknessMm ? Number(product.thicknessMm) : undefined,
        boxCoverageM2: product.boxCoverageM2 ? Number(product.boxCoverageM2) : undefined,
        tilesPerBox: product.tilesPerBox ? Number(product.tilesPerBox) : undefined,
        // Boolean fields
        rectified: Boolean(product.rectified),
        ukca_compliant: Boolean(product.ukca_compliant),
        availableForSale: Boolean(product.availableForSale),
        // Computed fields for better search
        priceRange: this.getPriceRange(Number(product.pricePerM2GBP) || 0),
        hasVariants: product.variants.length > 1,
        imageCount: product.images.length
      }));

      await this.index.replaceAllObjects(records);
      console.log(`✅ Indexed ${records.length} products in Algolia`);
      
      // Log completion
      console.log('📊 Indexing completed successfully');
      
    } catch (error) {
      console.error('Algolia indexing error:', error);
      throw error;
    }
  }

  private getPriceRange(price: number): string {
    if (price < 20) return 'budget';
    if (price < 50) return 'mid-range';
    if (price < 100) return 'premium';
    return 'luxury';
  }

  async getSuggestions(query: string, limit: number = 10): Promise<string[]> {
    if (!this.index) {
      return [];
    }

    try {
      const searchResponse = await this.index.search(query, {
        hitsPerPage: limit,
        attributesToRetrieve: ['title'],
      });

      return searchResponse.hits.map((hit: any) => hit.title);
    } catch (error) {
      console.error('Algolia suggestions error:', error);
      return [];
    }
  }

    async getFacetCounts(
    query: string = '',
    facets: SearchFacets = {}
  ): Promise<{ [key: string]: Array<{ value: string; count: number }> }> {
    if (!this.index) {
      return {};
    }

    try {
      const searchResponse = await this.index.search(query, {
        hitsPerPage: 0,
        facets: [
          'style', 'colour', 'room', 'size', 'brand',
          'material', 'finish', 'rRating', 'slipResistance',
          'rectified', 'ukca_compliant', 'stockStatus'
        ],
        maxValuesPerFacet: 100,
      });

      const facetResults: { [key: string]: Array<{ value: string; count: number }> } = {};
      
      if (searchResponse.facets) {
        Object.keys(searchResponse.facets).forEach(facetName => {
          facetResults[facetName] = Object.entries(searchResponse.facets![facetName])
            .map(([value, count]) => ({ value, count: count as number }))
            .sort((a, b) => b.count - a.count);
        });
      }

      return facetResults;
    } catch (error) {
      console.error('Algolia facet counts error:', error);
      return {};
    }
  }

  /**
   * Test search functionality with sample queries
   */
  async testSearch(): Promise<{ success: boolean; results: any[] }> {
    if (!this.index) {
      return { success: false, results: [] };
    }

    try {
      // Test basic search
      const testQueries = [
        'porcelain',
        'matte finish',
        'bathroom tiles',
        'R10'
      ];

      const results = [];
      for (const query of testQueries) {
        const searchResult = await this.searchProducts(query, {}, 1, 5);
        results.push({
          query,
          totalCount: searchResult.totalCount,
          products: searchResult.products.length,
          facets: Object.keys(searchResult.facets).length
        });
      }

      return { success: true, results };
    } catch (error) {
      console.error('Algolia test search error:', error);
      return { success: false, results: [] };
    }
  }
}