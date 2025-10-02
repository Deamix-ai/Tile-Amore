# Shopify Tile Product Import Template

This CSV template is designed for importing Spanish tile manufacturer products into Shopify, with all tile-specific attributes required for the UK market.

## CSV Structure

```csv
Handle,Title,Body (HTML),Vendor,Product Category,Type,Tags,Published,Option1 Name,Option1 Value,Option2 Name,Option2 Value,Option3 Name,Option3 Value,Variant SKU,Variant Grams,Variant Inventory Tracker,Variant Inventory Qty,Variant Inventory Policy,Variant Fulfillment Service,Variant Price,Variant Compare At Price,Variant Requires Shipping,Variant Taxable,Variant Barcode,Image Src,Image Position,Image Alt Text,Gift Card,SEO Title,SEO Description,Google Shopping / Google Product Category,Google Shopping / Gender,Google Shopping / Age Group,Google Shopping / MPN,Google Shopping / AdWords Grouping,Google Shopping / AdWords Labels,Google Shopping / Condition,Google Shopping / Custom Product,Google Shopping / Custom Label 0,Google Shopping / Custom Label 1,Google Shopping / Custom Label 2,Google Shopping / Custom Label 3,Google Shopping / Custom Label 4,Variant Image,Variant Weight Unit,Variant Tax Code,Cost per item,Status,Metafield: custom.size [single_line_text_field],Metafield: custom.finish [single_line_text_field],Metafield: custom.material [single_line_text_field],Metafield: custom.r_rating [single_line_text_field],Metafield: custom.slip_resistance [single_line_text_field],Metafield: custom.thickness_mm [number_integer],Metafield: custom.box_coverage_m2 [number_decimal],Metafield: custom.tiles_per_box [number_integer],Metafield: custom.price_per_m2 [money],Metafield: custom.sample_price [money],Metafield: custom.ukca_compliant [boolean],Metafield: custom.rectified [boolean],Metafield: custom.room_suitability [list.single_line_text_field],Metafield: custom.style_tags [list.single_line_text_field],Metafield: custom.colour_variants [list.single_line_text_field]
```

## Field Explanations

### Core Shopify Fields
- **Handle**: URL-friendly product identifier (e.g., "carrara-marble-60x30")
- **Title**: Display name (e.g., "Carrara Marble Tiles 600x300mm")
- **Body (HTML)**: Product description with tile specifications
- **Vendor**: Manufacturer name (e.g., "Porcelanosa", "Roca")
- **Type**: Product category (e.g., "Floor Tiles", "Wall Tiles")
- **Tags**: Searchable tags (e.g., "marble,bathroom,premium")

### Variant Fields
- **Option1 Name/Value**: Size (e.g., "Size" / "600x300mm")
- **Option2 Name/Value**: Finish (e.g., "Finish" / "Polished")
- **Option3 Name/Value**: Color (e.g., "Color" / "Carrara White")
- **Variant Price**: Price including 20% UK VAT
- **Variant SKU**: Unique product code

### Tile-Specific Metafields
- **custom.size**: Tile dimensions (e.g., "600x300mm")
- **custom.finish**: Surface finish (e.g., "Polished", "Matte", "Textured")
- **custom.material**: Tile material (e.g., "Porcelain", "Ceramic", "Natural Stone")
- **custom.r_rating**: Slip resistance rating (e.g., "R9", "R10", "R11")
- **custom.slip_resistance**: Additional slip info (e.g., "Class 3")
- **custom.thickness_mm**: Tile thickness in millimeters
- **custom.box_coverage_m2**: Square meters covered per box
- **custom.tiles_per_box**: Number of tiles per box
- **custom.price_per_m2**: Price per square meter (for calculator)
- **custom.sample_price**: Cost for sample tiles
- **custom.ukca_compliant**: UKCA marking compliance (true/false)
- **custom.rectified**: Rectified edges (true/false)
- **custom.room_suitability**: Suitable rooms (e.g., "Kitchen,Bathroom,Living Room")
- **custom.style_tags**: Style categories (e.g., "Contemporary,Classic")
- **custom.colour_variants**: Available colors (e.g., "White,Grey,Beige")

### Image Requirements
- **Image Src**: High-resolution image URL (minimum 1200x1200px)
- **Image Alt Text**: Descriptive alt text for accessibility
- Use multiple rows for additional images (positions 2, 3, etc.)

### UK-Specific Requirements
- All prices include 20% VAT
- UKCA compliance marking required for commercial use
- Shipping weight in grams for delivery cost calculation
- Cost per item for margin tracking