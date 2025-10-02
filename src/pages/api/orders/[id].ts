import type { APIRoute } from 'astro';
import type { Order } from '../../../lib/orders';

// Static paths for order endpoints  
export function getStaticPaths() {
  // Return empty array - no static paths needed for production API
  return [];
}

export const GET: APIRoute = async ({ params }) => {
  try {
    const orderId = params.id;
    
    if (!orderId) {
      return new Response(JSON.stringify({ error: 'Order ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const order = await getOrderFromDatabase(orderId);
    
    if (!order) {
      return new Response(JSON.stringify({ error: 'Order not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    return new Response(JSON.stringify(order), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Order fetch error:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch order' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const PUT: APIRoute = async ({ params, request }) => {
  try {
    const orderId = params.id;
    const orderUpdate: Order = await request.json();
    
    if (!orderId) {
      return new Response(JSON.stringify({ error: 'Order ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const updatedOrder = await updateOrderInDatabase(orderId, orderUpdate);
    
    return new Response(JSON.stringify(updatedOrder), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Order update error:', error);
    return new Response(JSON.stringify({ error: 'Failed to update order' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function getOrderFromDatabase(orderId: string): Promise<Order | null> {
  // In production, fetch from database
  // const db = await getDatabase();
  // const order = await db.query('SELECT * FROM orders WHERE id = ?', [orderId]);
  
  console.log('Fetching order:', orderId);
  return null;
}

async function updateOrderInDatabase(orderId: string, order: Order): Promise<Order> {
  // In production, update in database
  // const db = await getDatabase();
  // await db.query('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', [
  //   order.status, new Date(), orderId
  // ]);
  
  console.log('Updating order in database:', orderId);
  return order;
}