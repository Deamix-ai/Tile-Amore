#!/usr/bin/env tsx

import { config } from 'dotenv';
import { readFile, access } from 'fs/promises';
import { join } from 'path';
import { AlgoliaSearchClient } from '../src/lib/search/algolia.js';
import { MeiliSearchClient } from '../src/lib/search/meili.js';
import { fetchAllTiles } from '../src/lib/shopify.js';
import type { TileProduct } from '../src/lib/types';

// Load environment variables
config();

/**
 * Script to index products in search providers
 * Fetches products from Shopify and indexes them in Algolia/MeiliSearch
 * Run with: npm run index:search
 */
async function main() {
  const searchProvider = process.env.SEARCH_PROVIDER || 'algolia';
  
  console.log(`🔍 Indexing tile products with ${searchProvider}...`);
  
  try {
    let products: TileProduct[] = [];
    
    // Try to fetch products from Shopify first
    console.log('📡 Fetching products from Shopify...');
    try {
      products = await fetchAllTiles();
      console.log(`✅ Loaded ${products.length} products from Shopify`);
      
      if (products.length === 0) {
        console.warn('⚠️ No products found in Shopify. Have you imported your CSV file?');
        console.log('💡 Import your products using: Shopify Admin → Products → Import');
        return;
      }
    } catch (shopifyError) {
      console.warn('⚠️ Failed to fetch from Shopify:', shopifyError);
      
      // Fallback to cached products if Shopify fails
      console.log('📁 Trying cached products as fallback...');
      try {
        const cachePath = join(process.cwd(), 'data', 'cache', 'products.json');
        await access(cachePath);
        const productsData = await readFile(cachePath, 'utf-8');
        products = JSON.parse(productsData);
        console.log(`📦 Loaded ${products.length} products from cache`);
      } catch (cacheError) {
        console.error('❌ No cached products available either');
        console.log('');
        console.log('🔧 Setup Instructions:');
        console.log('1. Configure Shopify credentials in .env file');
        console.log('2. Import your tile products CSV to Shopify Admin');
        console.log('3. Run this script again');
        process.exit(1);
      }
    }
    
    // Validate products have tile-specific data
    const validProducts = products.filter(p => p.material || p.finish || p.size);
    if (validProducts.length !== products.length) {
      console.warn(`⚠️ ${products.length - validProducts.length} products missing tile-specific data`);
    }
    
    // Initialize search client based on provider
    let searchClient;
    
    if (searchProvider === 'meili' || searchProvider === 'meilisearch') {
      console.log('🔍 Using MeiliSearch as search provider');
      searchClient = new MeiliSearchClient();
    } else {
      console.log('🔍 Using Algolia as search provider');
      searchClient = new AlgoliaSearchClient();
    }
    
    // Index products
    console.log(`📊 Indexing ${products.length} products with tile-specific facets...`);
    console.log('   Facets: material, finish, size, room, R-rating, slip resistance, UKCA compliance');
    
    await searchClient.indexProducts(products);
    
    console.log('✅ Search indexing completed successfully!');
    console.log('');
    console.log('🧪 Test your search:');
    console.log('1. Start dev server: npm run dev');
    console.log('2. Visit /tiles route');
    console.log('3. Try searches like: "porcelain", "bathroom tiles", "R10"');
    
  } catch (error) {
    console.error('❌ Search indexing failed:', error);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('1. Check your .env file has correct Algolia/MeiliSearch credentials');
    console.log('2. Ensure Shopify products are imported');
    console.log('3. Verify network connectivity');
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}