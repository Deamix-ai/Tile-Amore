# Shopify Product Import Instructions

## Overview
This guide provides step-by-step instructions for importing your Spanish tile products into Shopify using the CSV templates we created. After import, the Tile Amore frontend will automatically sync with the new product data.

## Prerequisites
- Shopify Admin access to your store
- CSV file prepared using our template (see `shopify-import-template.md`)
- Product images uploaded to Shopify Files section

## Step 1: Prepare Your CSV File

### 1.1 Use the Template
- Start with the provided `sample-tile-products.csv` as reference
- Ensure all required fields are filled
- Follow UK market requirements (20% VAT, metric measurements, UKCA compliance)

### 1.2 Validate Your Data
```bash
# Check CSV format (optional)
head -5 your-tile-products.csv
```

Required columns checklist:
- ✅ Handle (unique identifier)
- ✅ Title (product name)
- ✅ Body (HTML) (description)
- ✅ Vendor (manufacturer name)
- ✅ Product Category (Tiles)
- ✅ Type (tile type)
- ✅ Tags (comma-separated)
- ✅ Published (TRUE/FALSE)
- ✅ Variant Price (including VAT)
- ✅ Variant Compare At Price
- ✅ Variant SKU
- ✅ Image Src (URLs)
- ✅ All custom metafields

## Step 2: Import to Shopify Admin

### 2.1 Access Import Section
1. Log into your Shopify Admin panel
2. Navigate to **Products** → **All products**
3. Click **Import** button (top right)

### 2.2 Upload CSV File
1. Click **Add file** and select your CSV
2. Choose **"Overwrite existing products that have the same handle"** if updating
3. Click **Upload and continue**

### 2.3 Map Fields (if needed)
- Shopify should auto-map most fields
- Verify metafields are mapped correctly:
  - `custom.size` → Size metafield
  - `custom.finish` → Finish metafield
  - `custom.material` → Material metafield
  - `custom.r_rating` → R-Rating metafield
  - etc.

### 2.4 Review and Import
1. Review the preview of your products
2. Check that images are correctly linked
3. Click **Import products**
4. Wait for processing (can take 5-10 minutes for large imports)

## Step 3: Verify Import Success

### 3.1 Check Products in Admin
1. Go to **Products** → **All products**
2. Verify your new tiles are listed
3. Click on a few products to check:
   - ✅ Images loaded correctly
   - ✅ Variants created properly
   - ✅ Metafields populated
   - ✅ SEO titles and descriptions

### 3.2 Test Storefront API Access
Run this test script to verify API connectivity:

```bash
# Test Shopify connection
npm run test:shopify
```

Or manually test with:
```typescript
// In browser console or test script
fetch('https://your-store.myshopify.com/api/2024-01/graphql.json', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Shopify-Storefront-Access-Token': 'your-token'
  },
  body: JSON.stringify({
    query: `{
      products(first: 5) {
        edges {
          node {
            title
            handle
            metafields(identifiers: [{namespace: "custom", key: "material"}]) {
              key
              value
            }
          }
        }
      }
    }`
  })
}).then(r => r.json()).then(console.log);
```

## Step 4: Sync with Tile Amore Frontend

### 4.1 Update Environment Variables
Ensure your `.env` file has correct Shopify credentials:
```env
PUBLIC_SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
PUBLIC_SHOPIFY_STOREFRONT_TOKEN=your-storefront-token
SHOPIFY_ADMIN_TOKEN=your-admin-token
```

### 4.2 Test Frontend Sync
1. Start the development server:
```bash
npm run dev
```

2. Navigate to `/tiles` route
3. Verify products are loading correctly
4. Check that search and filters work with new data

### 4.3 Verify Product Pages
1. Click on individual tile products
2. Confirm all metafields display correctly:
   - Size, finish, material
   - R-rating and slip resistance
   - Room suitability
   - Technical specifications
   - UK compliance status

## Step 5: Production Deployment

### 5.1 Build and Deploy
```bash
# Build for production
npm run build

# Deploy to your hosting platform
npm run deploy
```

### 5.2 Final Verification
1. Test on production site
2. Verify all Spanish tile products are visible
3. Check search functionality
4. Test product filtering
5. Confirm checkout process works

## Troubleshooting

### Common Issues

**Products not showing up:**
- Check if products are published (`Published = TRUE`)
- Verify Storefront API permissions
- Check product availability dates

**Missing images:**
- Ensure image URLs are accessible
- Upload images to Shopify Files first
- Use Shopify-hosted image URLs in CSV

**Metafields not working:**
- Verify metafield definitions exist in Shopify
- Check namespace spelling (`custom` not `tiles`)
- Ensure metafield types match data format

**Search not finding products:**
- Check product tags are properly formatted
- Verify search configuration in Algolia/MeiliSearch
- Rebuild search index if necessary

### Metafield Definitions
If metafields aren't working, create them manually:

1. Go to **Settings** → **Metafields**
2. Click **Add definition**
3. Create for **Products** with these settings:

| Name | Namespace | Key | Type |
|------|-----------|-----|------|
| Size | custom | size | Single line text |
| Finish | custom | finish | Single line text |
| Material | custom | material | Single line text |
| R-Rating | custom | r_rating | Single line text |
| Slip Resistance | custom | slip_resistance | Single line text |
| Thickness (mm) | custom | thickness_mm | Integer |
| Box Coverage (m²) | custom | box_coverage_m2 | Decimal |
| Tiles per Box | custom | tiles_per_box | Integer |
| Price per m² | custom | price_per_m2 | Decimal |
| Sample Price | custom | sample_price | Decimal |
| UKCA Compliant | custom | ukca_compliant | True/False |
| Rectified | custom | rectified | True/False |
| Room Suitability | custom | room_suitability | Single line text |
| Style Tags | custom | style_tags | Single line text |
| Colour Variants | custom | colour_variants | Single line text |

## Next Steps

After successful import:
1. **Update inventory levels** in Shopify Admin
2. **Configure shipping rates** for tiles (weight-based)
3. **Set up automated sync** for inventory updates
4. **Train team** on product management
5. **Test order fulfillment** with sample orders

## Support

For issues with:
- **Shopify import**: Check Shopify's CSV import documentation
- **Frontend sync**: Review `src/lib/shopify.ts` configuration
- **Search functionality**: Verify search provider settings
- **Product display**: Check React components in `src/components/tiles/`

---

**Important**: Always test imports with a few products first before importing your entire catalog. This ensures the process works correctly and allows you to catch any issues early.