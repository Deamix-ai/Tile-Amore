import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request }) => {
  try {
    const { order } = await request.json();
    
    if (!order || !order.id) {
      return new Response(JSON.stringify({ error: 'Invalid order data' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Send order confirmation email
    const emailSent = await sendOrderConfirmationEmail(order);
    
    if (emailSent) {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      throw new Error('Failed to send email');
    }
  } catch (error) {
    console.error('Email sending error:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Email sending failed'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function sendOrderConfirmationEmail(order: any): Promise<boolean> {
  const resendApiKey = import.meta.env.RESEND_API_KEY;
  
  if (!resendApiKey) {
    console.warn('Resend API key not configured - email not sent');
    return false;
  }

  try {
    // In production, use Resend API
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'orders@tile-amore.com',
        to: [order.customer.email],
        subject: `Order Confirmation - ${order.orderNumber}`,
        html: generateOrderConfirmationHTML(order)
      })
    });

    if (!response.ok) {
      throw new Error(`Resend API error: ${response.statusText}`);
    }

    console.log('Order confirmation email sent for order:', order.orderNumber);
    return true;
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    return false;
  }
}

function generateOrderConfirmationHTML(order: any): string {
  return `
    <html>
      <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #f8f9fa; padding: 20px; text-align: center;">
          <h1 style="color: #333; margin: 0;">Order Confirmation</h1>
          <p style="color: #666; margin: 10px 0;">Thank you for your order!</p>
        </div>
        
        <div style="padding: 20px;">
          <h2 style="color: #333;">Order Details</h2>
          <p><strong>Order Number:</strong> ${order.orderNumber}</p>
          <p><strong>Order Date:</strong> ${new Date(order.created).toLocaleDateString()}</p>
          <p><strong>Total:</strong> £${(order.pricing.total / 100).toFixed(2)}</p>
          
          <h3 style="color: #333; margin-top: 30px;">Items Ordered</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: #f8f9fa;">
                <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Item</th>
                <th style="padding: 10px; text-align: center; border: 1px solid #ddd;">Qty</th>
                <th style="padding: 10px; text-align: right; border: 1px solid #ddd;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${order.items.map((item: any) => `
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;">${item.title}</td>
                  <td style="padding: 10px; text-align: center; border: 1px solid #ddd;">${item.quantity}</td>
                  <td style="padding: 10px; text-align: right; border: 1px solid #ddd;">£${(item.totalPrice / 100).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div style="margin-top: 30px; padding: 20px; background: #f8f9fa; border-radius: 5px;">
            <h3 style="color: #333; margin-top: 0;">What's Next?</h3>
            <p>Your order is being processed and you'll receive a shipping confirmation once your items are dispatched.</p>
            <p>If you have any questions, please contact us at <a href="mailto:support@tile-amore.com">support@tile-amore.com</a></p>
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 20px; text-align: center; margin-top: 30px;">
          <p style="margin: 0;">© 2025 Tile Amore. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;
}