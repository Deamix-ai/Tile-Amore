import type { APIRoute } from 'astro';
import type { Order } from '../../lib/orders';

// Real orders management API endpoint
// In production, this would connect to your database

export const POST: APIRoute = async ({ request }) => {
  try {
    const order: Order = await request.json();
    
    // Validate order data
    if (!order.id || !order.orderNumber || !order.customerId) {
      return new Response(JSON.stringify({ error: 'Invalid order data' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Save order to database
    const savedOrder = await saveOrderToDatabase(order);
    
    // Send order confirmation email
    await sendOrderConfirmationEmail(order);
    
    return new Response(JSON.stringify(savedOrder), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Order creation error:', error);
    return new Response(JSON.stringify({ error: 'Failed to create order' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const GET: APIRoute = async ({ url }) => {
  try {
    const customerId = url.searchParams.get('customerId');
    
    if (!customerId) {
      return new Response(JSON.stringify({ error: 'Customer ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const orders = await getOrdersFromDatabase(customerId);
    
    return new Response(JSON.stringify(orders), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Orders fetch error:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch orders' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function saveOrderToDatabase(order: Order): Promise<Order> {
  // In production, save to PostgreSQL/MySQL database
  // For now, validate and return the order
  
  // Example database save logic:
  // const db = await getDatabase();
  // await db.query('INSERT INTO orders (id, order_number, customer_id, ...) VALUES (?, ?, ?, ...)', [
  //   order.id, order.orderNumber, order.customerId, ...
  // ]);
  
  console.log('Order saved to database:', order.orderNumber);
  return order;
}

async function getOrdersFromDatabase(customerId: string): Promise<Order[]> {
  // In production, fetch from database
  // const db = await getDatabase();
  // const orders = await db.query('SELECT * FROM orders WHERE customer_id = ?', [customerId]);
  
  console.log('Fetching orders for customer:', customerId);
  return [];
}

async function sendOrderConfirmationEmail(order: Order): Promise<void> {
  try {
    const response = await fetch('/api/emails/order-confirmation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order })
    });
    
    if (!response.ok) {
      console.error('Failed to send order confirmation email');
    }
  } catch (error) {
    console.error('Email sending error:', error);
  }
}