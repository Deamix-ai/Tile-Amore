#!/usr/bin/env tsx

import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { fetchAllTiles } from '../src/lib/shopify';

/**
 * Script to fetch all products from Shopify and cache them locally
 * Run with: npm run prefetch:shopify
 */
async function main() {
  console.log('🛒 Fetching products from Shopify...');
  
  try {
    // Create cache directory
    const cacheDir = join(process.cwd(), 'data', 'cache');
    await mkdir(cacheDir, { recursive: true });
    
    // Fetch products
    const products = await fetchAllTiles();
    console.log(`✅ Fetched ${products.length} products`);
    
    // Write to cache file
    const cachePath = join(cacheDir, 'products.json');
    await writeFile(cachePath, JSON.stringify(products, null, 2));
    
    console.log(`💾 Cached products to ${cachePath}`);
    
    // Display summary statistics
    const stats = {
      totalProducts: products.length,
      brands: new Set(products.map(p => p.brand)).size,
      styles: new Set(products.flatMap(p => p.style)).size,
      colours: new Set(products.flatMap(p => p.colour)).size,
      rooms: new Set(products.flatMap(p => p.room)).size,
      inStock: products.filter(p => p.stockStatus === 'in_stock').length,
    };
    
    console.log('📊 Product Statistics:');
    console.log(`  • Total Products: ${stats.totalProducts}`);
    console.log(`  • Brands: ${stats.brands}`);
    console.log(`  • Styles: ${stats.styles}`);
    console.log(`  • Colours: ${stats.colours}`);
    console.log(`  • Rooms: ${stats.rooms}`);
    console.log(`  • In Stock: ${stats.inStock}`);
    
  } catch (error) {
    console.error('❌ Error fetching products:', error);
    
    // Create mock data for development
    console.log('📝 Creating mock data for development...');
    
    const mockProducts = [
      {
        id: 'gid://shopify/Product/1',
        handle: 'carrara-marble-600x1200',
        title: 'Carrara Marble 600x1200mm',
        brand: 'Ca\' Pietra',
        style: ['Marble', 'Natural Stone'],
        colour: ['White', 'Grey'],
        room: ['Bathroom', 'Kitchen', 'Living Room'],
        size: '600x1200mm',
        finish: 'Polished',
        material: 'Marble',
        thicknessMm: 20,
        boxCoverageM2: 1.44,
        tilesPerBox: 2,
        pricePerM2GBP: 89.99,
        pricePerBoxGBP: 129.59,
        samplePriceGBP: 4.99,
        images: [
          {
            url: 'https://via.placeholder.com/600x1200/f8f8ff/333?text=Carrara+Marble',
            alt: 'Carrara Marble 600x1200mm',
            width: 600,
            height: 1200,
          },
        ],
        seo: {
          title: 'Carrara Marble 600x1200mm - Premium Natural Stone Tiles',
          description: 'Elegant Carrara marble tiles perfect for luxury bathrooms and kitchens. 600x1200mm format with polished finish.',
        },
        stockStatus: 'in_stock' as const,
        variants: [
          { id: 'gid://shopify/ProductVariant/1', title: 'Default Title', sku: 'CAR-600x1200-POL' },
        ],
        breadcrumb: ['Home', 'Tiles', 'Marble', 'Ca\' Pietra', 'Carrara Marble 600x1200mm'],
        rectified: true,
        rRating: 'R10',
      },
      {
        id: 'gid://shopify/Product/2',
        handle: 'travertine-classic-400x600',
        title: 'Travertine Classic 400x600mm',
        brand: 'Ca\' Pietra',
        style: ['Travertine', 'Natural Stone'],
        colour: ['Beige', 'Cream'],
        room: ['Bathroom', 'Kitchen'],
        size: '400x600mm',
        finish: 'Brushed',
        material: 'Travertine',
        thicknessMm: 12,
        boxCoverageM2: 0.96,
        tilesPerBox: 4,
        pricePerM2GBP: 54.99,
        pricePerBoxGBP: 52.79,
        samplePriceGBP: 3.99,
        images: [
          {
            url: 'https://via.placeholder.com/400x600/f5f5dc/333?text=Travertine+Classic',
            alt: 'Travertine Classic 400x600mm',
            width: 400,
            height: 600,
          },
        ],
        seo: {
          title: 'Travertine Classic 400x600mm - Natural Stone Bathroom Tiles',
          description: 'Timeless travertine tiles with brushed finish. Perfect for creating warm, natural bathroom and kitchen spaces.',
        },
        stockStatus: 'in_stock' as const,
        variants: [
          { id: 'gid://shopify/ProductVariant/2', title: 'Default Title', sku: 'TRA-400x600-BRU' },
        ],
        breadcrumb: ['Home', 'Tiles', 'Travertine', 'Ca\' Pietra', 'Travertine Classic 400x600mm'],
        rectified: false,
        rRating: 'R11',
      },
      {
        id: 'gid://shopify/Product/3',
        handle: 'concrete-grey-600x600',
        title: 'Urban Concrete Grey 600x600mm',
        brand: 'Waxman',
        style: ['Concrete', 'Contemporary'],
        colour: ['Grey', 'Charcoal'],
        room: ['Living Room', 'Kitchen', 'Commercial'],
        size: '600x600mm',
        finish: 'Matt',
        material: 'Porcelain',
        thicknessMm: 9,
        boxCoverageM2: 1.08,
        tilesPerBox: 3,
        pricePerM2GBP: 42.99,
        pricePerBoxGBP: 46.43,
        samplePriceGBP: 2.99,
        images: [
          {
            url: 'https://via.placeholder.com/600x600/696969/fff?text=Urban+Concrete',
            alt: 'Urban Concrete Grey 600x600mm',
            width: 600,
            height: 600,
          },
        ],
        seo: {
          title: 'Urban Concrete Grey 600x600mm - Modern Porcelain Tiles',
          description: 'Contemporary concrete-effect porcelain tiles. Durable and stylish for modern living spaces.',
        },
        stockStatus: 'in_stock' as const,
        variants: [
          { id: 'gid://shopify/ProductVariant/3', title: 'Default Title', sku: 'URB-600x600-MAT' },
        ],
        breadcrumb: ['Home', 'Tiles', 'Concrete', 'Waxman', 'Urban Concrete Grey 600x600mm'],
        rectified: true,
        rRating: 'R10',
      },
    ];
    
    const cacheDir = join(process.cwd(), 'data', 'cache');
    await mkdir(cacheDir, { recursive: true });
    const cachePath = join(cacheDir, 'products.json');
    await writeFile(cachePath, JSON.stringify(mockProducts, null, 2));
    
    console.log(`📝 Created mock data with ${mockProducts.length} products`);
    process.exit(0);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}