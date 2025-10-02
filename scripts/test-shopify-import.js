#!/usr/bin/env node

/**
 * Shopify Import Test Script
 * Tests connection to Shopify and validates tile product data sync
 */

import { config } from 'dotenv';
import { fetchAllTiles, getProductByHandle, shopifyConfig } from './src/lib/shopify.js';

// Load environment variables
config();

const SAMPLE_HANDLES = [
  'porcelanosa-carrara-blanco-marble-effect',
  'porcelanosa-oxford-natural-oak-wood-effect',
  'roca-metropolitan-white-metro-tile'
];

async function testShopifyConnection() {
  console.log('🧪 Testing Shopify Connection & Product Import\n');
  
  // Check configuration
  console.log('📋 Configuration Check:');
  console.log(`Store Domain: ${shopifyConfig.domain || '❌ Missing'}`);
  console.log(`Storefront Token: ${shopifyConfig.storefrontToken ? '✅ Configured' : '❌ Missing'}`);
  console.log(`Admin Token: ${shopifyConfig.adminToken ? '✅ Configured' : '⚠️ Missing (optional)'}`);
  console.log(`API URL: ${shopifyConfig.storefrontUrl || '❌ Invalid'}`);
  console.log(`Configured: ${shopifyConfig.isConfigured ? '✅ Yes' : '❌ No'}\n`);

  if (!shopifyConfig.isConfigured) {
    console.error('❌ Shopify not properly configured. Check your .env file.');
    process.exit(1);
  }

  try {
    // Test 1: Fetch all products
    console.log('🔄 Test 1: Fetching all tile products...');
    const allProducts = await fetchAllTiles();
    console.log(`✅ Found ${allProducts.length} products total\n`);

    if (allProducts.length === 0) {
      console.warn('⚠️ No products found. Have you imported your CSV file yet?');
      return;
    }

    // Test 2: Check metafields
    console.log('🔍 Test 2: Checking tile-specific metafields...');
    const sampleProduct = allProducts[0];
    console.log(`Sample product: ${sampleProduct.title}`);
    
    const metafieldChecks = [
      { field: 'size', value: sampleProduct.size },
      { field: 'finish', value: sampleProduct.finish },
      { field: 'material', value: sampleProduct.material },
      { field: 'rRating', value: sampleProduct.rRating },
      { field: 'slipResistance', value: sampleProduct.slipResistance },
      { field: 'thicknessMm', value: sampleProduct.thicknessMm },
      { field: 'boxCoverageM2', value: sampleProduct.boxCoverageM2 },
      { field: 'tilesPerBox', value: sampleProduct.tilesPerBox },
      { field: 'pricePerM2GBP', value: sampleProduct.pricePerM2GBP },
      { field: 'ukca_compliant', value: sampleProduct.ukca_compliant },
      { field: 'rectified', value: sampleProduct.rectified },
    ];

    let metafieldIssues = 0;
    metafieldChecks.forEach(check => {
      if (check.value !== undefined && check.value !== null && check.value !== '') {
        console.log(`  ✅ ${check.field}: ${check.value}`);
      } else {
        console.log(`  ❌ ${check.field}: Missing or empty`);
        metafieldIssues++;
      }
    });

    if (metafieldIssues > 0) {
      console.log(`\n⚠️ ${metafieldIssues} metafield issues found. Check your CSV import.\n`);
    } else {
      console.log('\n✅ All key metafields populated correctly!\n');
    }

    // Test 3: Check arrays (tags, room suitability, etc.)
    console.log('🏷️ Test 3: Checking array metafields...');
    const arrayChecks = [
      { field: 'style', value: sampleProduct.style },
      { field: 'colour', value: sampleProduct.colour },
      { field: 'room', value: sampleProduct.room },
      { field: 'roomSuitability', value: sampleProduct.roomSuitability },
      { field: 'styleTag', value: sampleProduct.styleTag },
      { field: 'colourVariants', value: sampleProduct.colourVariants },
    ];

    arrayChecks.forEach(check => {
      if (Array.isArray(check.value) && check.value.length > 0) {
        console.log(`  ✅ ${check.field}: [${check.value.join(', ')}]`);
      } else {
        console.log(`  ⚠️ ${check.field}: Empty array or not set`);
      }
    });

    // Test 4: Check specific products by handle
    console.log('\n🎯 Test 4: Testing specific product retrieval...');
    for (const handle of SAMPLE_HANDLES) {
      try {
        const product = await getProductByHandle(handle);
        if (product) {
          console.log(`  ✅ ${handle}: Found - "${product.title}"`);
          console.log(`    Brand: ${product.brand || product.vendor || 'Not set'}`);
          console.log(`    Price: £${product.pricePerBoxGBP} per box, £${product.pricePerM2GBP}/m²`);
          console.log(`    Stock: ${product.stockStatus}`);
          console.log(`    Images: ${product.images.length} images`);
        } else {
          console.log(`  ❌ ${handle}: Not found`);
        }
      } catch (error) {
        console.log(`  ❌ ${handle}: Error - ${error.message}`);
      }
    }

    // Test 5: Check product variants
    console.log('\n🔧 Test 5: Checking product variants...');
    const productsWithVariants = allProducts.filter(p => p.variants.length > 1);
    console.log(`Products with multiple variants: ${productsWithVariants.length}`);
    
    if (productsWithVariants.length > 0) {
      const variantSample = productsWithVariants[0];
      console.log(`Sample: "${variantSample.title}" has ${variantSample.variants.length} variants:`);
      variantSample.variants.forEach((variant, index) => {
        console.log(`  ${index + 1}. ${variant.title} - £${variant.price?.amount || 'N/A'} (${variant.sku || 'No SKU'})`);
      });
    }

    // Test 6: Check SEO and breadcrumbs
    console.log('\n🔍 Test 6: Checking SEO and navigation...');
    const seoSample = allProducts.slice(0, 3);
    seoSample.forEach(product => {
      console.log(`"${product.title}"`);
      console.log(`  SEO Title: ${product.seo.title || '❌ Missing'}`);
      console.log(`  Meta Description: ${product.seo.description ? `${product.seo.description.slice(0, 60)}...` : '❌ Missing'}`);
      console.log(`  Breadcrumb: ${product.breadcrumb.join(' > ')}`);
    });

    // Summary
    console.log('\n📊 Test Summary:');
    console.log(`✅ Total products imported: ${allProducts.length}`);
    console.log(`✅ Products with variants: ${productsWithVariants.length}`);
    console.log(`✅ Average images per product: ${(allProducts.reduce((sum, p) => sum + p.images.length, 0) / allProducts.length).toFixed(1)}`);
    
    const spanishBrands = allProducts.filter(p => 
      (p.brand || p.vendor || '').toLowerCase().includes('porcelanosa') || 
      (p.brand || p.vendor || '').toLowerCase().includes('roca')
    );
    console.log(`✅ Spanish manufacturer products: ${spanishBrands.length}`);
    
    const ukCompliant = allProducts.filter(p => p.ukca_compliant === true);
    console.log(`✅ UKCA compliant products: ${ukCompliant.length}`);

    console.log('\n🎉 Shopify connection and product data validation complete!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Export for use in tests
export { testShopifyConnection };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testShopifyConnection();
}