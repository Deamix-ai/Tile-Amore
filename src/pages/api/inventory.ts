import type { APIRoute } from 'astro';

// Real inventory management API endpoint
// This would typically connect to Shopify inventory API or your database

interface InventoryItem {
  variantId: string;
  available: number;
  reserved: number;
  incoming: number;
  lowStockThreshold: number;
  nextRestockDate?: string;
}

export const GET: APIRoute = async ({ request }) => {
  try {
    // Get inventory from Shopify or database
    const inventory = await fetchInventoryFromShopify();
    
    return new Response(JSON.stringify(inventory), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300' // 5 minute cache
      }
    });
  } catch (error) {
    console.error('Inventory API error:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch inventory' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    // Sync inventory from Shopify
    const inventory = await syncInventoryFromShopify();
    
    return new Response(JSON.stringify(inventory), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Inventory sync error:', error);
    return new Response(JSON.stringify({ error: 'Failed to sync inventory' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function fetchInventoryFromShopify(): Promise<InventoryItem[]> {
  const shopifyDomain = import.meta.env.SHOPIFY_STORE_DOMAIN;
  const adminToken = import.meta.env.SHOPIFY_ADMIN_TOKEN;
  
  if (!shopifyDomain || !adminToken) {
    throw new Error('Shopify credentials not configured');
  }

  const response = await fetch(`https://${shopifyDomain}/admin/api/2024-01/inventory_levels.json`, {
    headers: {
      'X-Shopify-Access-Token': adminToken,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.statusText}`);
  }

  const data = await response.json();
  
  // Transform Shopify inventory data to our format
  return data.inventory_levels.map((level: any) => ({
    variantId: level.inventory_item_id.toString(),
    available: level.available || 0,
    reserved: 0, // Would need additional API call for reserved inventory
    incoming: 0, // Would need additional API call for incoming stock
    lowStockThreshold: 10, // Could be set per product in Shopify metafields
    nextRestockDate: undefined // Would need to be managed separately
  }));
}

async function syncInventoryFromShopify(): Promise<InventoryItem[]> {
  // Same as fetchInventoryFromShopify but could include additional sync logic
  return await fetchInventoryFromShopify();
}