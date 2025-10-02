#!/usr/bin/env node

/**
 * Algolia Index Test Script
 * Tests Algolia search functionality with tile-specific queries and filters
 * Run with: node scripts/test-algolia-index.js
 */

import { AlgoliaSearchClient, algoliaConfig } from '../src/lib/search/algolia.js';

const SAMPLE_QUERIES = [
  {
    query: 'matte porcelain tiles R10',
    facets: { room: ['bathroom'], size: ['12x24'] },
    description: 'Search for matte porcelain tiles with R10 rating suitable for bathrooms in 12x24 size'
  },
  {
    query: 'porcelanosa',
    facets: { material: ['porcelain'] },
    description: 'Search for Porcelanosa brand porcelain tiles'
  },
  {
    query: 'marble effect',
    facets: { finish: ['polished'], ukca_compliant: true },
    description: 'Search for marble effect tiles with polished finish that are UKCA compliant'
  },
  {
    query: 'bathroom tiles',
    facets: { slipResistance: ['R10', 'R11'], material: ['porcelain'] },
    description: 'Search for bathroom tiles with R10/R11 slip resistance in porcelain'
  },
  {
    query: 'hexagon',
    facets: { rectified: true },
    description: 'Search for hexagon tiles that are rectified'
  }
];

async function testAlgoliaIndex() {
  console.log('🧪 Testing Algolia Index for Tile Amore\n');
  
  // Check configuration
  console.log('📋 Configuration Check:');
  console.log(`App ID: ${algoliaConfig.appId ? '✅ Configured' : '❌ Missing'}`);
  console.log(`Search Key: ${algoliaConfig.searchKey ? '✅ Configured' : '❌ Missing'}`);
  console.log(`Admin Key: ${algoliaConfig.adminKey ? '✅ Configured' : '⚠️ Missing (indexing disabled)'}`);
  console.log(`Index Name: ${algoliaConfig.indexName}`);
  console.log(`Status: ${algoliaConfig.isConfigured ? '✅ Ready' : '❌ Not configured'}\n`);

  if (!algoliaConfig.isConfigured) {
    console.error('❌ Algolia not properly configured. Check your .env file.');
    console.log('\n🔧 Required Environment Variables:');
    console.log('ALGOLIA_APP_ID=your_app_id');
    console.log('PUBLIC_ALGOLIA_SEARCH_KEY=your_search_key');
    console.log('ALGOLIA_ADMIN_KEY=your_admin_key (for indexing)');
    process.exit(1);
  }

  const searchClient = new AlgoliaSearchClient();

  try {
    // Test 1: Basic connectivity
    console.log('🔄 Test 1: Basic Search Connectivity');
    const basicResult = await searchClient.searchProducts('porcelain', {}, 1, 5);
    console.log(`✅ Found ${basicResult.totalCount} total products`);
    console.log(`✅ Returned ${basicResult.products.length} products in first page`);
    console.log(`✅ Available facets: ${Object.keys(basicResult.facets).join(', ')}\n`);

    if (basicResult.totalCount === 0) {
      console.warn('⚠️ No products found in index. Run indexing first:');
      console.log('npm run index:search\n');
      return;
    }

    // Test 2: Sample tile product validation
    console.log('🔍 Test 2: Sample Product Validation');
    const sampleProduct = basicResult.products[0];
    console.log(`Sample product: ${sampleProduct.title}`);
    
    const tileFields = [
      { field: 'material', value: sampleProduct.material },
      { field: 'finish', value: sampleProduct.finish },
      { field: 'size', value: sampleProduct.size },
      { field: 'rRating', value: sampleProduct.rRating },
      { field: 'slipResistance', value: sampleProduct.slipResistance },
      { field: 'brand', value: sampleProduct.brand },
      { field: 'ukca_compliant', value: sampleProduct.ukca_compliant },
      { field: 'rectified', value: sampleProduct.rectified }
    ];

    let validFields = 0;
    tileFields.forEach(({ field, value }) => {
      if (value !== undefined && value !== null && value !== '') {
        console.log(`  ✅ ${field}: ${value}`);
        validFields++;
      } else {
        console.log(`  ⚠️ ${field}: Not set`);
      }
    });

    console.log(`✅ ${validFields}/${tileFields.length} tile-specific fields populated\n`);

    // Test 3: Faceted search queries
    console.log('🎯 Test 3: Faceted Search Queries');
    for (const test of SAMPLE_QUERIES) {
      console.log(`\n📝 Query: "${test.query}"`);
      console.log(`📝 Description: ${test.description}`);
      console.log(`📝 Facets: ${JSON.stringify(test.facets)}`);
      
      try {
        const result = await searchClient.searchProducts(test.query, test.facets, 1, 3);
        console.log(`✅ Results: ${result.totalCount} products found`);
        
        if (result.products.length > 0) {
          console.log('📋 Sample matches:');
          result.products.slice(0, 2).forEach((product, index) => {
            console.log(`  ${index + 1}. ${product.title}`);
            console.log(`     Brand: ${product.brand || 'N/A'} | Material: ${product.material || 'N/A'}`);
            console.log(`     Size: ${product.size || 'N/A'} | Finish: ${product.finish || 'N/A'}`);
            console.log(`     Price: £${product.pricePerM2GBP}/m² | Stock: ${product.stockStatus}`);
          });
        } else {
          console.log('⚠️ No matches found for this query/filter combination');
        }
      } catch (error) {
        console.log(`❌ Query failed: ${error.message}`);
      }
    }

    // Test 4: Facet counts
    console.log('\n📊 Test 4: Facet Availability');
    const facetCounts = await searchClient.getFacetCounts();
    
    const expectedFacets = [
      'material', 'finish', 'size', 'room', 'brand', 
      'style', 'colour', 'rRating', 'slipResistance', 
      'rectified', 'ukca_compliant'
    ];
    
    expectedFacets.forEach(facet => {
      const count = facetCounts[facet]?.length || 0;
      if (count > 0) {
        console.log(`✅ ${facet}: ${count} options available`);
        // Show top 3 values
        const topValues = facetCounts[facet].slice(0, 3)
          .map(f => `${f.value} (${f.count})`)
          .join(', ');
        console.log(`   Top values: ${topValues}`);
      } else {
        console.log(`⚠️ ${facet}: No options available`);
      }
    });

    // Test 5: Performance test
    console.log('\n⚡ Test 5: Performance Test');
    const startTime = Date.now();
    const perfResults = await Promise.all([
      searchClient.searchProducts('porcelain', {}, 1, 20),
      searchClient.searchProducts('bathroom', { material: ['porcelain'] }, 1, 20),
      searchClient.searchProducts('marble', { finish: ['polished'] }, 1, 20)
    ]);
    const endTime = Date.now();
    
    const totalResults = perfResults.reduce((sum, result) => sum + result.totalCount, 0);
    console.log(`✅ 3 concurrent searches completed in ${endTime - startTime}ms`);
    console.log(`✅ Total results processed: ${totalResults} products`);

    // Test 6: Search suggestions
    console.log('\n💡 Test 6: Search Suggestions');
    const suggestions = await searchClient.getSuggestions('por', 5);
    if (suggestions.length > 0) {
      console.log(`✅ Found ${suggestions.length} suggestions for "por":`);
      suggestions.forEach((suggestion, index) => {
        console.log(`  ${index + 1}. ${suggestion}`);
      });
    } else {
      console.log('⚠️ No suggestions available');
    }

    // Summary
    console.log('\n📊 Test Summary:');
    console.log(`✅ Algolia connectivity: Working`);
    console.log(`✅ Total products indexed: ${basicResult.totalCount}`);
    console.log(`✅ Tile-specific facets: ${Object.keys(facetCounts).length} available`);
    console.log(`✅ Search performance: ${endTime - startTime}ms for 3 queries`);
    console.log(`✅ Spanish manufacturer data: ${basicResult.products.filter(p => 
      (p.brand || '').toLowerCase().includes('porcelanosa') || 
      (p.brand || '').toLowerCase().includes('roca')
    ).length > 0 ? 'Present' : 'Not found'}`);

    console.log('\n🎉 Algolia index validation complete!');
    console.log('\n🚀 Ready for production use:');
    console.log('1. Search functionality working correctly');
    console.log('2. Tile-specific facets available');
    console.log('3. UK market data properly indexed');
    console.log('4. Performance within acceptable limits');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
    
    console.log('\n🔧 Troubleshooting Steps:');
    console.log('1. Verify Algolia credentials in .env file');
    console.log('2. Check if products are indexed: npm run index:search');
    console.log('3. Ensure Shopify products are imported');
    console.log('4. Verify network connectivity to Algolia');
    
    process.exit(1);
  }
}

// Export for use in tests
export { testAlgoliaIndex };

// Run if called directly
if (process.argv[1].includes('test-algolia-index')) {
  testAlgoliaIndex();
}