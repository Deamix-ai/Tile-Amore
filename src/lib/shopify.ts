import type { TileProduct, CheckoutLine } from './types';

// Shopify configuration with proper validation
const SHOPIFY_DOMAIN = import.meta.env.PUBLIC_SHOPIFY_STORE_DOMAIN;
const STOREFRONT_TOKEN = import.meta.env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN;
const ADMIN_TOKEN = import.meta.env.SHOPIFY_ADMIN_TOKEN;

// Validation for required Shopify credentials
if (!SHOPIFY_DOMAIN) {
  console.error('❌ Missing PUBLIC_SHOPIFY_STORE_DOMAIN environment variable');
  if (import.meta.env.NODE_ENV === 'production') {
    throw new Error('Production deployment requires PUBLIC_SHOPIFY_STORE_DOMAIN');
  }
}

if (!STOREFRONT_TOKEN) {
  console.error('❌ Missing PUBLIC_SHOPIFY_STOREFRONT_TOKEN environment variable');
  if (import.meta.env.NODE_ENV === 'production') {
    throw new Error('Production deployment requires PUBLIC_SHOPIFY_STOREFRONT_TOKEN');
  }
}

if (!ADMIN_TOKEN) {
  console.warn('⚠️ Missing SHOPIFY_ADMIN_TOKEN - Admin operations will be limited');
}

// Construct API URLs
const STOREFRONT_URL = SHOPIFY_DOMAIN ? `https://${SHOPIFY_DOMAIN}/api/2024-01/graphql.json` : '';
const ADMIN_URL = SHOPIFY_DOMAIN ? `https://${SHOPIFY_DOMAIN}/admin/api/2024-01` : '';

// Export configuration for use in other parts of the application
export const shopifyConfig = {
  domain: SHOPIFY_DOMAIN,
  storefrontToken: STOREFRONT_TOKEN,
  adminToken: ADMIN_TOKEN,
  storefrontUrl: STOREFRONT_URL,
  adminUrl: ADMIN_URL,
  isConfigured: !!(SHOPIFY_DOMAIN && STOREFRONT_TOKEN)
};

/**
 * GraphQL query to fetch all tile products with complete data
 */
/**
 * GraphQL query to fetch all tile products with complete data including tile-specific metafields
 */
const PRODUCTS_QUERY = `
  query GetProducts($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          handle
          title
          tags
          description
          vendor
          productType
          createdAt
          updatedAt
          publishedAt
          status
          images(first: 10) {
            edges {
              node {
                id
                url
                altText
                width
                height
              }
            }
          }
          variants(first: 50) {
            edges {
              node {
                id
                sku
                title
                price {
                  amount
                  currencyCode
                }
                compareAtPrice {
                  amount
                  currencyCode
                }
                availableForSale
                quantityAvailable
                weight
                weightUnit
                barcode
                inventoryPolicy
                inventoryManagement
                image {
                  id
                  url
                  altText
                }
              }
            }
          }
          metafields(identifiers: [
            {namespace: "custom", key: "size"},
            {namespace: "custom", key: "finish"},
            {namespace: "custom", key: "material"},
            {namespace: "custom", key: "r_rating"},
            {namespace: "custom", key: "slip_resistance"},
            {namespace: "custom", key: "thickness_mm"},
            {namespace: "custom", key: "box_coverage_m2"},
            {namespace: "custom", key: "tiles_per_box"},
            {namespace: "custom", key: "price_per_m2"},
            {namespace: "custom", key: "sample_price"},
            {namespace: "custom", key: "ukca_compliant"},
            {namespace: "custom", key: "rectified"},
            {namespace: "custom", key: "room_suitability"},
            {namespace: "custom", key: "style_tags"},
            {namespace: "custom", key: "colour_variants"}
          ]) {
            key
            value
            type
          }
          seo {
            title
            description
          }
        }
      }
    }
  }
`;

const SINGLE_PRODUCT_QUERY = `
  query GetProduct($handle: String!) {
    product(handle: $handle) {
      id
      handle
      title
      tags
      description
      vendor
      productType
      createdAt
      updatedAt
      publishedAt
      status
      images(first: 10) {
        edges {
          node {
            id
            url
            altText
            width
            height
          }
        }
      }
      variants(first: 50) {
        edges {
          node {
            id
            sku
            title
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            availableForSale
            quantityAvailable
            weight
            weightUnit
            barcode
            inventoryPolicy
            inventoryManagement
            image {
              id
              url
              altText
            }
          }
        }
      }
      metafields(identifiers: [
        {namespace: "custom", key: "size"},
        {namespace: "custom", key: "finish"},
        {namespace: "custom", key: "material"},
        {namespace: "custom", key: "r_rating"},
        {namespace: "custom", key: "slip_resistance"},
        {namespace: "custom", key: "thickness_mm"},
        {namespace: "custom", key: "box_coverage_m2"},
        {namespace: "custom", key: "tiles_per_box"},
        {namespace: "custom", key: "price_per_m2"},
        {namespace: "custom", key: "sample_price"},
        {namespace: "custom", key: "ukca_compliant"},
        {namespace: "custom", key: "rectified"},
        {namespace: "custom", key: "room_suitability"},
        {namespace: "custom", key: "style_tags"},
        {namespace: "custom", key: "colour_variants"}
      ]) {
        key
        value
        type
      }
      seo {
        title
        description
      }
    }
  }
`;

/**
 * Execute GraphQL query against Shopify Storefront API
 */
async function shopifyFetch<T>(query: string, variables?: any): Promise<T> {
  if (!SHOPIFY_DOMAIN || !STOREFRONT_TOKEN) {
    throw new Error('Shopify configuration missing');
  }

  const response = await fetch(STOREFRONT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.statusText}`);
  }

  const { data, errors } = await response.json();
  
  if (errors) {
    console.error('GraphQL errors:', errors);
    throw new Error('GraphQL query failed');
  }

  return data;
}

/**
 * Transform raw Shopify product to our TileProduct type
 */
function transformProduct(product: any): TileProduct {
  const metafields = product.metafields?.reduce((acc: any, field: any) => {
    acc[field.key] = field.value;
    return acc;
  }, {}) || {};

  // Parse arrays from comma-separated strings
  const parseArray = (value: string | undefined): string[] => 
    value ? value.split(',').map(s => s.trim()).filter(Boolean) : [];

  // Parse boolean values
  const parseBoolean = (value: string | undefined): boolean => 
    value?.toLowerCase() === 'true' || value === '1';

  // Extract brand from vendor or metafield
  const brand = metafields.brand || product.vendor || '';
  
  // Generate breadcrumb from product data
  const style = parseArray(metafields.style_tags)?.[0] || product.productType || '';
  const breadcrumb = ['Home', 'Tiles'];
  if (style) breadcrumb.push(style);
  if (brand) breadcrumb.push(brand);
  breadcrumb.push(product.title);

  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    brand,
    vendor: product.vendor,
    productType: product.productType,
    style: parseArray(metafields.style_tags),
    colour: parseArray(metafields.colour_variants),
    room: parseArray(metafields.room_suitability),
    size: metafields.size || '',
    finish: metafields.finish || '',
    rRating: metafields.r_rating,
    rectified: parseBoolean(metafields.rectified),
    slip: metafields.slip_rating, // Legacy field
    slipResistance: metafields.slip_resistance, // New field from CSV
    material: metafields.material,
    thicknessMm: metafields.thickness_mm ? parseFloat(metafields.thickness_mm) : undefined,
    boxCoverageM2: metafields.box_coverage_m2 ? parseFloat(metafields.box_coverage_m2) : undefined,
    tilesPerBox: metafields.tiles_per_box ? parseInt(metafields.tiles_per_box) : undefined,
    pricePerM2GBP: metafields.price_per_m2 ? parseFloat(metafields.price_per_m2) : 0,
    pricePerBoxGBP: product.variants?.edges?.[0]?.node?.price?.amount 
      ? parseFloat(product.variants.edges[0].node.price.amount) : 0,
    samplePriceGBP: metafields.sample_price ? parseFloat(metafields.sample_price) : undefined,
    ukca_compliant: parseBoolean(metafields.ukca_compliant),
    roomSuitability: parseArray(metafields.room_suitability),
    styleTag: parseArray(metafields.style_tags),
    colourVariants: parseArray(metafields.colour_variants),
    images: product.images?.edges?.map((edge: any) => ({
      id: edge.node.id,
      url: edge.node.url,
      alt: edge.node.altText || product.title,
      width: edge.node.width,
      height: edge.node.height,
    })) || [],
    seo: {
      title: product.seo?.title || product.title,
      description: product.seo?.description || product.description?.slice(0, 160) || '',
    },
    stockStatus: product.variants?.edges?.[0]?.node?.availableForSale ? 'in_stock' : 'backorder',
    availableForSale: product.variants?.edges?.[0]?.node?.availableForSale || false,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    publishedAt: product.publishedAt,
    status: product.status,
    variants: product.variants?.edges?.map((edge: any) => ({
      id: edge.node.id,
      title: edge.node.title,
      sku: edge.node.sku,
      price: edge.node.price,
      compareAtPrice: edge.node.compareAtPrice,
      availableForSale: edge.node.availableForSale,
      quantityAvailable: edge.node.quantityAvailable,
      weight: edge.node.weight,
      weightUnit: edge.node.weightUnit,
      barcode: edge.node.barcode,
      inventoryPolicy: edge.node.inventoryPolicy,
      inventoryManagement: edge.node.inventoryManagement,
      image: edge.node.image,
    })) || [],
    metafields: product.metafields || [],
    breadcrumb,
  };
}

/**
 * Fetch all tile products from Shopify
 */
export async function fetchAllTiles(): Promise<TileProduct[]> {
  const products: TileProduct[] = [];
  let hasNextPage = true;
  let cursor: string | undefined;

  while (hasNextPage) {
    const data: any = await shopifyFetch(PRODUCTS_QUERY, {
      first: 50,
      after: cursor,
    });

    const edges = data.products.edges;
    products.push(...edges.map((edge: any) => transformProduct(edge.node)));

    hasNextPage = data.products.pageInfo.hasNextPage;
    cursor = edges[edges.length - 1]?.cursor;
  }

  return products;
}

/**
 * Get single product by handle
 */
export async function getProductByHandle(handle: string): Promise<TileProduct | null> {
  try {
    const data: any = await shopifyFetch(SINGLE_PRODUCT_QUERY, { handle });
    return data.product ? transformProduct(data.product) : null;
  } catch (error) {
    console.error(`Error fetching product ${handle}:`, error);
    return null;
  }
}

/**
 * Extract facet options from products for filters
 */
export function getFacetOptions(products: TileProduct[]) {
  const facets = {
    style: new Set<string>(),
    colour: new Set<string>(),
    room: new Set<string>(),
    size: new Set<string>(),
    brand: new Set<string>(),
  };

  products.forEach(product => {
    product.style.forEach(s => facets.style.add(s));
    product.colour.forEach(c => facets.colour.add(c));
    product.room.forEach(r => facets.room.add(r));
    if (product.size) facets.size.add(product.size);
    if (product.brand) facets.brand.add(product.brand);
  });

  return {
    style: Array.from(facets.style).sort(),
    colour: Array.from(facets.colour).sort(),
    room: Array.from(facets.room).sort(),
    size: Array.from(facets.size).sort(),
    brand: Array.from(facets.brand).sort(),
  };
}

/**
 * Generate Shopify checkout URL with line items
 */
export async function getCheckoutUrl(lines: CheckoutLine[]): Promise<string> {
  if (!SHOPIFY_DOMAIN) {
    throw new Error('Shopify domain not configured. Cannot create checkout.');
  }

  try {
    const checkoutQuery = `
      mutation checkoutCreate($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout {
            webUrl
          }
          checkoutUserErrors {
            field
            message
          }
        }
      }
    `;

    const lineItems = lines.map(line => ({
      variantId: line.variantId,
      quantity: line.quantity,
    }));

    const data: any = await shopifyFetch(checkoutQuery, {
      input: { lineItems }
    });

    if (data.checkoutCreate.checkoutUserErrors.length > 0) {
      console.error('Checkout errors:', data.checkoutCreate.checkoutUserErrors);
      throw new Error('Failed to create checkout');
    }

    return data.checkoutCreate.checkout.webUrl;
  } catch (error) {
    console.error('Error creating checkout:', error);
    return `https://${SHOPIFY_DOMAIN}/cart`; // Fallback to cart page
  }
}

/**
 * Calculate price per box from price per m2
 */
export function calculateBoxPrice(pricePerM2: number, boxCoverageM2: number): number {
  return Math.round(pricePerM2 * boxCoverageM2 * 100) / 100;
}

/**
 * Calculate area and boxes needed for a room
 */
export function calculateRoomRequirements(
  length: number,
  width: number,
  wastagePercent: number,
  boxCoverageM2: number
): { area: number; boxes: number } {
  const area = length * width * (1 + wastagePercent / 100);
  const boxes = Math.ceil(area / boxCoverageM2);
  return { area, boxes };
}