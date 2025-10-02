import type { APIRoute } from 'astro';

// Real business metrics from Google Analytics 4 and database
async function getBusinessMetrics() {
  try {
    // Fetch revenue data from your database
    const revenueData = await fetchRevenueMetrics();
    
    // Fetch order data from your database  
    const orderData = await fetchOrderMetrics();
    
    // Fetch conversion data from GA4
    const conversionData = await fetchGA4ConversionMetrics();
    
    // Fetch traffic data from GA4
    const trafficData = await fetchGA4TrafficMetrics();
    
    // Fetch product performance from database + Shopify
    const productData = await fetchProductPerformanceMetrics();

    return {
      revenue: revenueData,
      orders: orderData,
      conversion: conversionData,
      traffic: trafficData,
      products: productData
    };
  } catch (error) {
    console.error('Error fetching business metrics:', error);
    // Return basic structure with null values to prevent breaking the UI
    return {
      revenue: { total: null, monthly: null, daily: null },
      orders: { total: null, monthly: null, daily: null },
      conversion: { rate: null, funnelDropoffs: {} },
      traffic: { sessions: null, users: null, pageviews: null, bounceRate: null },
      products: { topSellers: [], categoryPerformance: {} }
    };
  }
}

// Database query functions for real metrics
async function fetchRevenueMetrics() {
  // TODO: Connect to your database and fetch real revenue data
  // Example: SELECT SUM(total_amount) as total, ... FROM orders WHERE ...
  const db = (await import('../../../lib/database')).default;
  
  const totalRevenue = await db.query(`
    SELECT 
      SUM(total_amount) as total,
      SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN total_amount ELSE 0 END) as monthly,
      SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN total_amount ELSE 0 END) as daily
    FROM orders 
    WHERE status = 'completed'
  `);
  
  return totalRevenue[0] || { total: 0, monthly: 0, daily: 0 };
}

async function fetchOrderMetrics() {
  // TODO: Connect to your database and fetch real order counts
  const db = (await import('../../../lib/database')).default;
  
  const orderCounts = await db.query(`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as monthly,
      COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 1 END) as daily
    FROM orders 
    WHERE status = 'completed'
  `);
  
  return orderCounts[0] || { total: 0, monthly: 0, daily: 0 };
}

async function fetchGA4ConversionMetrics() {
  // TODO: Integrate with Google Analytics 4 API
  // Requires GA4_PROPERTY_ID and GA4_SERVICE_ACCOUNT_KEY environment variables
  const GA4_PROPERTY_ID = import.meta.env.GA4_PROPERTY_ID;
  
  if (!GA4_PROPERTY_ID) {
    console.warn('GA4_PROPERTY_ID not configured');
    return { rate: null, funnelDropoffs: {} };
  }
  
  // Example GA4 API call structure:
  // const { BetaAnalyticsDataClient } = await import('@google-analytics/data');
  // const analyticsDataClient = new BetaAnalyticsDataClient({ ... });
  // const [response] = await analyticsDataClient.runReport({ ... });
  
  return {
    rate: null, // Will be populated with real GA4 data
    funnelDropoffs: {
      'product_view_to_cart': null,
      'cart_to_checkout': null,
      'checkout_to_purchase': null
    }
  };
}

async function fetchGA4TrafficMetrics() {
  // TODO: Integrate with Google Analytics 4 API for traffic data
  const GA4_PROPERTY_ID = import.meta.env.GA4_PROPERTY_ID;
  
  if (!GA4_PROPERTY_ID) {
    console.warn('GA4_PROPERTY_ID not configured');
    return { sessions: null, users: null, pageviews: null, bounceRate: null };
  }
  
  // Real GA4 implementation would go here
  return {
    sessions: null,
    users: null, 
    pageviews: null,
    bounceRate: null
  };
}

async function fetchProductPerformanceMetrics() {
  // TODO: Connect to your database for real product sales data
  const db = (await import('../../../lib/database')).default;
  
  try {
    const topSellers = await db.query(`
      SELECT 
        p.shopify_id as id,
        p.title as name,
        SUM(oi.quantity) as sales
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status = 'completed'
        AND o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY p.id, p.title
      ORDER BY sales DESC
      LIMIT 5
    `);
    
    const categoryPerformance = await db.query(`
      SELECT 
        p.category,
        SUM(oi.quantity * oi.price) as revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status = 'completed'
        AND o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY p.category
    `);
    
    // Convert to percentage distribution
    const totalRevenue = categoryPerformance.reduce((sum: number, cat: any) => sum + cat.revenue, 0);
    const categoryPercentages: { [key: string]: string } = {};
    categoryPerformance.forEach((cat: any) => {
      categoryPercentages[cat.category] = ((cat.revenue / totalRevenue) * 100).toFixed(1);
    });
    
    return {
      topSellers: topSellers || [],
      categoryPerformance: categoryPercentages
    };
  } catch (error) {
    console.error('Error fetching product metrics:', error);
    return {
      topSellers: [],
      categoryPerformance: {}
    };
  }
}

export const GET: APIRoute = async () => {
  try {
    const businessMetrics = await getBusinessMetrics();
    
    return new Response(JSON.stringify(businessMetrics), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  } catch (error) {
    console.error('Analytics API error:', error);
    
    return new Response(JSON.stringify({ 
      error: 'Failed to fetch analytics data',
      message: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
};