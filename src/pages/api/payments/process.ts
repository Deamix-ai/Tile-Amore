import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request }) => {
  try {
    const { amount, currency, paymentMethod, billingAddress, customerEmail } = await request.json();
    
    // Validate required fields
    if (!amount || !currency || !paymentMethod || !billingAddress) {
      return new Response(JSON.stringify({ error: 'Missing required payment information' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Process payment based on method
    let paymentResult;
    
    switch (paymentMethod.type) {
      case 'card':
        paymentResult = await processStripePayment({
          amount,
          currency,
          paymentMethod,
          billingAddress,
          customerEmail
        });
        break;
      case 'paypal':
        paymentResult = await processPayPalPayment({
          amount,
          currency,
          customerEmail
        });
        break;
      default:
        throw new Error(`Unsupported payment method: ${paymentMethod.type}`);
    }

    if (paymentResult.success) {
      return new Response(JSON.stringify({
        success: true,
        transactionId: paymentResult.transactionId,
        paymentMethod: paymentResult.paymentMethod
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      return new Response(JSON.stringify({
        error: paymentResult.error || 'Payment failed'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (error) {
    console.error('Payment processing error:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Payment processing failed'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function processStripePayment({ amount, currency, paymentMethod, billingAddress, customerEmail }: any) {
  const stripeSecretKey = import.meta.env.STRIPE_SECRET_KEY;
  
  if (!stripeSecretKey) {
    throw new Error('Stripe secret key not configured');
  }

  try {
    // In production, use Stripe SDK
    // const stripe = require('stripe')(stripeSecretKey);
    
    // Create payment intent
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount: Math.round(amount * 100), // Convert to pence
    //   currency: currency.toLowerCase(),
    //   payment_method_data: {
    //     type: 'card',
    //     card: {
    //       number: paymentMethod.cardNumber,
    //       exp_month: paymentMethod.expiryMonth,
    //       exp_year: paymentMethod.expiryYear,
    //       cvc: paymentMethod.cvv
    //     },
    //     billing_details: {
    //       name: paymentMethod.name,
    //       email: customerEmail,
    //       address: {
    //         line1: billingAddress.addressLine1,
    //         city: billingAddress.city,
    //         postal_code: billingAddress.postcode,
    //         country: 'GB'
    //       }
    //     }
    //   },
    //   confirm: true,
    //   return_url: 'https://tile-amore.com/checkout/success'
    // });

    // For now, simulate successful payment
    console.log('Processing Stripe payment for amount:', amount);
    
    return {
      success: true,
      transactionId: `stripe_${Date.now()}`,
      paymentMethod: 'card'
    };
  } catch (error) {
    console.error('Stripe payment error:', error);
    return {
      success: false,
      error: 'Card payment failed. Please check your card details.'
    };
  }
}

async function processPayPalPayment({ amount, currency, customerEmail }: any) {
  const paypalClientId = import.meta.env.PAYPAL_CLIENT_ID;
  const paypalClientSecret = import.meta.env.PAYPAL_CLIENT_SECRET;
  
  if (!paypalClientId || !paypalClientSecret) {
    throw new Error('PayPal credentials not configured');
  }

  try {
    // In production, use PayPal SDK
    // Process PayPal payment
    console.log('Processing PayPal payment for amount:', amount);
    
    return {
      success: true,
      transactionId: `paypal_${Date.now()}`,
      paymentMethod: 'paypal'
    };
  } catch (error) {
    console.error('PayPal payment error:', error);
    return {
      success: false,
      error: 'PayPal payment failed. Please try again.'
    };
  }
}