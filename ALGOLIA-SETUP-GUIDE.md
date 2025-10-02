# Algolia Search Configuration Guide

## Overview
This guide provides step-by-step instructions for setting up Algolia search for Tile Amore's UK tile e-commerce platform. The configuration includes tile-specific facets for advanced filtering and search capabilities.

## Prerequisites
- Tile Amore project set up locally
- Spanish tile products imported to Shopify (see `SHOPIFY-IMPORT-INSTRUCTIONS.md`)
- Node.js and npm installed

## Step 1: Create Algolia Account

### 1.1 Sign Up for Algolia
1. Visit [https://www.algolia.com](https://www.algolia.com)
2. Click **"Start for free"**
3. Create account with business email
4. Choose **"Build Search"** option
5. Select **"E-commerce"** as your use case

### 1.2 Create Application
1. In Algolia Dashboard, click **"Create Application"** 
2. Application name: `Tile Amore Search`
3. Select region: **Europe (Paris)** (for UK users)
4. Choose **Free Plan** to start

## Step 2: Generate API Keys

### 2.1 Get Application ID
1. In Dashboard, go to **Settings** → **API Keys**
2. Copy your **Application ID** (format: `XXXXXXXXXX`)

### 2.2 Get Search-Only API Key
1. In same API Keys section
2. Copy **Search-Only API Key** (format: `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`)
3. This is safe for frontend/public use

### 2.3 Generate Admin API Key
1. In API Keys section, find **Admin API Key**
2. Copy the key (format: `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`)
3. ⚠️ **Keep this secret** - only use on server/backend

### 2.4 Create Index
1. Go to **Search** → **Index**
2. Click **"Create Index"**
3. Index name: `tiles`
4. Click **"Create"**

## Step 3: Configure Environment Variables

### 3.1 Update .env File
Add these variables to your `/Tile-Amore/.env` file:

```bash
# Search Provider Configuration
SEARCH_PROVIDER=algolia

# Algolia Configuration (REQUIRED)
ALGOLIA_APP_ID=your_algolia_app_id_here
PUBLIC_ALGOLIA_SEARCH_KEY=your_public_search_key_here  
ALGOLIA_ADMIN_KEY=your_algolia_admin_key_here
ALGOLIA_INDEX_NAME=tiles
```

### 3.2 Replace Placeholder Values
Replace the placeholder values with your actual Algolia credentials:

```bash
# Example with real values
ALGOLIA_APP_ID=ABC123DEF4
PUBLIC_ALGOLIA_SEARCH_KEY=1234567890abcdef1234567890abcdef
ALGOLIA_ADMIN_KEY=abcdef1234567890abcdef1234567890
ALGOLIA_INDEX_NAME=tiles
```

### 3.3 Verify Configuration
Run the validation script:
```bash
npm run validate:env
```

## Step 4: Index Tile Products

### 4.1 Run Initial Indexing
Execute the indexing script to populate Algolia with your Spanish tile products:

```bash
npm run index:search
```

Expected output:
```
🔍 Indexing tile products with algolia...
📡 Fetching products from Shopify...
✅ Loaded 9 products from Shopify
📊 Indexing 9 products with tile-specific facets...
   Facets: material, finish, size, room, R-rating, slip resistance, UKCA compliance
✅ Algolia index settings configured
✅ Indexed 9 products in Algolia
📊 Indexing completed successfully
✅ Search indexing completed successfully!
```

### 4.2 Verify Indexing Success
Check that products were indexed correctly:

```bash
npm run test:algolia
```

This will test:
- ✅ Algolia connectivity
- ✅ Product data integrity
- ✅ Tile-specific facets
- ✅ Search performance
- ✅ Spanish manufacturer data

## Step 5: Test Search Functionality

### 5.1 Start Development Server
```bash
npm run dev
```

### 5.2 Test Search Queries
Visit `http://localhost:4321/tiles` and test these searches:

**Basic Searches:**
- `porcelain` - Should find porcelain tiles
- `marble effect` - Should find marble-effect tiles
- `Porcelanosa` - Should find Porcelanosa brand tiles

**Advanced Searches with Filters:**
- `bathroom tiles` + Filter by `R10` slip rating
- `matte finish` + Filter by `porcelain` material
- `hexagon` + Filter by `rectified: true`

### 5.3 Verify Facets Working
Confirm these facet filters are available:
- ✅ **Material**: porcelain, ceramic, stone
- ✅ **Finish**: matte, polished, textured
- ✅ **Size**: 12x24, 24x48, etc.
- ✅ **Room**: bathroom, kitchen, living room
- ✅ **Brand**: Porcelanosa, Roca
- ✅ **R-Rating**: R9, R10, R11
- ✅ **Slip Resistance**: R9, R10, R11
- ✅ **UKCA Compliant**: true/false
- ✅ **Rectified**: true/false

## Step 6: Production Deployment

### 6.1 Environment Variables for Production
Ensure your production environment has all Algolia credentials:

```bash
# Production .env
ALGOLIA_APP_ID=your_production_app_id
PUBLIC_ALGOLIA_SEARCH_KEY=your_production_search_key
ALGOLIA_ADMIN_KEY=your_production_admin_key
ALGOLIA_INDEX_NAME=tiles_production
```

### 6.2 Production Indexing
Run indexing on your production server:

```bash
# On production server
npm run index:search
```

### 6.3 Verify Production Search
Test production search functionality:

```bash
npm run test:algolia
```

## Troubleshooting

### Common Issues

**"No products found in index"**
- Solution: Run `npm run index:search` first
- Check Shopify products are imported
- Verify Shopify credentials in .env

**"Algolia not properly configured"**
- Solution: Check .env file has all required variables
- Verify API keys are correct and active
- Ensure no trailing spaces in keys

**"Search queries return no results"**
- Solution: Check index has data in Algolia Dashboard
- Verify product data has searchable content
- Run `npm run test:algolia` for diagnostics

**"Facets not working"**
- Solution: Ensure products have tile-specific metafields
- Check CSV import included custom fields
- Re-run indexing with `npm run index:search`

### Algolia Dashboard Checks

1. **Index Overview**: Should show indexed products count
2. **Browse**: Should display your tile products
3. **Configuration**: Should show searchable attributes
4. **Analytics**: Should show search queries (after use)

### Performance Optimization

**For Large Product Catalogs (1000+ products):**
1. Consider using Algolia's **InstantSearch.js** widgets
2. Implement **progressive search** for better UX
3. Use **query rules** for business-specific ranking
4. Enable **analytics** to understand user behavior

## Maintenance

### Regular Tasks

**Weekly:**
- Monitor search analytics in Algolia Dashboard
- Check for failed search queries

**When Adding New Products:**
1. Import new products to Shopify
2. Run `npm run index:search` to update search index
3. Test new products appear in search results

**Monthly:**
- Review search performance metrics
- Update search relevance based on user behavior
- Consider A/B testing different search configurations

## Expected Results

After completing this setup, you should have:

✅ **Fully functional search** with tile-specific facets  
✅ **Fast search performance** (<100ms typical response)  
✅ **Accurate product filtering** by material, finish, size, etc.  
✅ **UK market compliance** filtering (UKCA, R-ratings)  
✅ **Spanish manufacturer data** searchable and filterable  
✅ **Production-ready** search infrastructure  

## Support Resources

- [Algolia Documentation](https://www.algolia.com/doc/)
- [Algolia JavaScript Client](https://www.algolia.com/doc/api-client/getting-started/install/javascript/)
- [InstantSearch.js Guide](https://www.algolia.com/doc/guides/building-search-ui/what-is-instantsearch/js/)
- Tile Amore search implementation: `src/lib/search/algolia.ts`

---

**Search is now configured!** Your UK tile e-commerce platform has powerful, fast search with tile-specific filtering capabilities.