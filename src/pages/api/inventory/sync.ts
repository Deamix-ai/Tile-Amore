import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request }) => {
  try {
    // Sync inventory from Shopify Admin API
    const inventory = await syncInventoryFromShopify();
    
    // Optionally update database cache here
    // await updateInventoryInDatabase(inventory);
    
    return new Response(JSON.stringify(inventory), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
  } catch (error) {
    console.error('Inventory sync error:', error);
    return new Response(JSON.stringify({ error: 'Failed to sync inventory' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function syncInventoryFromShopify() {
  const shopifyDomain = import.meta.env.SHOPIFY_STORE_DOMAIN;
  const adminToken = import.meta.env.SHOPIFY_ADMIN_TOKEN;
  
  if (!shopifyDomain || !adminToken) {
    throw new Error('Shopify credentials not configured');
  }

  // Fetch current inventory levels from Shopify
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
  
  return data.inventory_levels.map((level: any) => ({
    variantId: level.inventory_item_id.toString(),
    available: level.available || 0,
    reserved: 0,
    incoming: 0,
    lowStockThreshold: 10,
    isLowStock: (level.available || 0) <= 10 && (level.available || 0) > 0,
    isOutOfStock: (level.available || 0) === 0
  }));
}