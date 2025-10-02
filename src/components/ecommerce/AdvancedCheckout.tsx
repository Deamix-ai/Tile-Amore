import React, { useState, useEffect } from 'react';
import { cartManager, type CartItem, type CartSummary, type ShippingOption, formatPrice } from '../../lib/cart';

interface CheckoutProps {
  onComplete: (orderId: string) => void;
  onError: (error: string) => void;
}

type CheckoutStep = 'cart' | 'shipping' | 'payment' | 'confirmation';

interface ShippingAddress {
  firstName: string;
  lastName: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  county?: string;
  postcode: string;
  country: string;
  phone?: string;
  instructions?: string;
}

interface PaymentMethod {
  type: 'card' | 'paypal' | 'klarna' | 'apple_pay' | 'google_pay';
  cardNumber?: string;
  expiryMonth?: string;
  expiryYear?: string;
  cvv?: string;
  name?: string;
}

const AdvancedCheckout: React.FC<CheckoutProps> = ({ onComplete, onError }) => {
  const [currentStep, setCurrentStep] = useState<CheckoutStep>('cart');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary | null>(null);
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<string>('');
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    firstName: '',
    lastName: '',
    addressLine1: '',
    city: '',
    postcode: '',
    country: 'UK'
  });
  const [billingAddress, setBillingAddress] = useState<ShippingAddress>({
    firstName: '',
    lastName: '',
    addressLine1: '',
    city: '',
    postcode: '',
    country: 'UK'
  });
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>({ type: 'card' });
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);

  useEffect(() => {
    loadCartData();
    
    // Listen for cart updates
    const handleCartUpdate = () => loadCartData();
    window.addEventListener('cart_cart_updated', handleCartUpdate);
    window.addEventListener('cart_item_removed', handleCartUpdate);
    window.addEventListener('cart_quantity_updated', handleCartUpdate);
    
    return () => {
      window.removeEventListener('cart_cart_updated', handleCartUpdate);
      window.removeEventListener('cart_item_removed', handleCartUpdate);
      window.removeEventListener('cart_quantity_updated', handleCartUpdate);
    };
  }, []);

  useEffect(() => {
    if (cartSummary) {
      const options = cartManager.getShippingOptions(cartSummary.weight, cartSummary.total);
      setShippingOptions(options);
      if (!selectedShipping && options.length > 0) {
        setSelectedShipping(options[0].id);
      }
    }
  }, [cartSummary]);

  const loadCartData = () => {
    const items = cartManager.getItems();
    const summary = cartManager.calculateSummary();
    setCartItems(items);
    setCartSummary(summary);
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity === 0) {
      cartManager.removeItem(itemId);
    } else {
      cartManager.updateQuantity(itemId, quantity);
    }
  };

  const validateStep = (step: CheckoutStep): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 'shipping') {
      if (!shippingAddress.firstName) newErrors.firstName = 'First name is required';
      if (!shippingAddress.lastName) newErrors.lastName = 'Last name is required';
      if (!shippingAddress.addressLine1) newErrors.addressLine1 = 'Address is required';
      if (!shippingAddress.city) newErrors.city = 'City is required';
      if (!shippingAddress.postcode) newErrors.postcode = 'Postcode is required';
      if (!selectedShipping) newErrors.shipping = 'Please select a shipping method';
      
      if (!sameAsBilling) {
        if (!billingAddress.firstName) newErrors.billingFirstName = 'Billing first name is required';
        if (!billingAddress.lastName) newErrors.billingLastName = 'Billing last name is required';
        if (!billingAddress.addressLine1) newErrors.billingAddressLine1 = 'Billing address is required';
        if (!billingAddress.city) newErrors.billingCity = 'Billing city is required';
        if (!billingAddress.postcode) newErrors.billingPostcode = 'Billing postcode is required';
      }
    }

    if (step === 'payment') {
      if (paymentMethod.type === 'card') {
        if (!paymentMethod.cardNumber) newErrors.cardNumber = 'Card number is required';
        if (!paymentMethod.expiryMonth) newErrors.expiryMonth = 'Expiry month is required';
        if (!paymentMethod.expiryYear) newErrors.expiryYear = 'Expiry year is required';
        if (!paymentMethod.cvv) newErrors.cvv = 'CVV is required';
        if (!paymentMethod.name) newErrors.cardName = 'Cardholder name is required';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (!validateStep(currentStep)) return;

    const steps: CheckoutStep[] = ['cart', 'shipping', 'payment', 'confirmation'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  };

  const prevStep = () => {
    const steps: CheckoutStep[] = ['cart', 'shipping', 'payment', 'confirmation'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  };

  const applyPromoCode = async () => {
    if (!promoCode.trim()) return;

    try {
      // In production, validate with API
      const validCodes = ['SAVE10', 'FIRSTORDER', 'FREESHIP'];
      if (validCodes.includes(promoCode.toUpperCase())) {
        setAppliedPromo(promoCode.toUpperCase());
        setPromoCode('');
        loadCartData(); // Recalculate with discount
      } else {
        setErrors({ ...errors, promoCode: 'Invalid promo code' });
      }
    } catch (error) {
      setErrors({ ...errors, promoCode: 'Failed to apply promo code' });
    }
  };

  const processPayment = async () => {
    setIsProcessing(true);
    setErrors({});

    try {
      // Reserve inventory first
      await cartManager.reserveInventory(cartItems);

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Process payment with real payment provider
      const paymentResult = await processRealPayment();
      
      if (paymentResult.success) {
        const orderId = generateOrderId();
        
        // Clear cart after successful payment
        cartManager.clearCart();
        
        setCurrentStep('confirmation');
        onComplete(orderId);
      } else {
        throw new Error(paymentResult.error || 'Payment failed');
      }
    } catch (error) {
      console.error('Payment error:', error);
      onError(error instanceof Error ? error.message : 'Payment processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const processRealPayment = async () => {
    try {
      const response = await fetch('/api/payments/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: cartSummary?.total || 0,
          currency: 'GBP',
          paymentMethod: paymentMethod,
          billingAddress: billingAddress,
          customerEmail: shippingAddress.firstName + '@example.com' // Get from customer data
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Payment failed');
      }

      return {
        success: true,
        transactionId: result.transactionId
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment processing failed'
      };
    }
  };

  const generateOrderId = () => {
    return `TA-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
  };

  const stepTitles = {
    cart: 'Review Your Order',
    shipping: 'Shipping & Billing',
    payment: 'Payment Details',
    confirmation: 'Order Confirmation'
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {Object.entries(stepTitles).map(([step, title], index) => {
        const isActive = step === currentStep;
        const isCompleted = Object.keys(stepTitles).indexOf(currentStep) > index;
        
        return (
          <React.Fragment key={step}>
            <div className={`flex items-center ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 ${
                isActive ? 'bg-blue-600 text-white border-blue-600' :
                isCompleted ? 'bg-green-600 text-white border-green-600' :
                'border-gray-300'
              }`}>
                {isCompleted ? '✓' : index + 1}
              </div>
              <span className="ml-2 text-sm font-medium hidden sm:block">{title}</span>
            </div>
            {index < Object.keys(stepTitles).length - 1 && (
              <div className={`w-12 h-0.5 mx-4 ${isCompleted ? 'bg-green-600' : 'bg-gray-300'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );

  const renderCartStep = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Order Items</h3>
        
        {cartItems.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Your cart is empty</p>
        ) : (
          <div className="space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="flex items-center space-x-4 py-4 border-b border-gray-100 last:border-b-0">
                <img 
                  src={`/images/products/${item.productId}-thumb.jpg`} 
                  alt={item.productId}
                  className="w-16 h-16 object-cover rounded"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/placeholder-tile.jpg';
                  }}
                />
                
                <div className="flex-1">
                  <h4 className="font-medium">{item.productId}</h4>
                  <p className="text-sm text-gray-500">Variant: {item.variantId}</p>
                  {item.discount && (
                    <p className="text-sm text-green-600">
                      {item.discount.reason} (-{item.discount.type === 'percentage' ? `${item.discount.value}%` : formatPrice(item.discount.value)})
                    </p>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                    disabled={item.quantity <= 1}
                  >
                    -
                  </button>
                  <span className="w-12 text-center">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                  >
                    +
                  </button>
                </div>
                
                <div className="text-right">
                  {item.discount && (
                    <p className="text-sm text-gray-400 line-through">
                      {formatPrice(item.originalPrice * item.quantity)}
                    </p>
                  )}
                  <p className="font-medium">{formatPrice(item.price * item.quantity)}</p>
                  <p className="text-sm text-gray-500">{formatPrice(item.price)} per m²</p>
                </div>
                
                <button
                  onClick={() => cartManager.removeItem(item.id)}
                  className="text-red-500 hover:text-red-700 p-1"
                  aria-label="Remove item"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Promo Code */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Promo Code</h3>
        {appliedPromo ? (
          <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded">
            <span className="text-green-800">Applied: {appliedPromo}</span>
            <button
              onClick={() => setAppliedPromo(null)}
              className="text-green-600 hover:text-green-800"
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="flex space-x-2">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="Enter promo code"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={applyPromoCode}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Apply
            </button>
          </div>
        )}
        {errors.promoCode && (
          <p className="text-red-500 text-sm mt-1">{errors.promoCode}</p>
        )}
      </div>

      {/* Order Summary */}
      {cartSummary && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Subtotal ({cartSummary.itemCount} items)</span>
              <span>{formatPrice(cartSummary.subtotal)}</span>
            </div>
            {cartSummary.discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{formatPrice(cartSummary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{cartSummary.shipping > 0 ? formatPrice(cartSummary.shipping) : 'FREE'}</span>
            </div>
            <div className="flex justify-between">
              <span>VAT (20%)</span>
              <span>{formatPrice(cartSummary.tax)}</span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{formatPrice(cartSummary.total)}</span>
              </div>
            </div>
            {cartSummary.estimatedDelivery && (
              <p className="text-sm text-gray-600 mt-2">
                Estimated delivery: {cartSummary.estimatedDelivery}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderShippingStep = () => (
    <div className="space-y-6">
      {/* Shipping Address */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Shipping Address</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
            <input
              type="text"
              value={shippingAddress.firstName}
              onChange={(e) => setShippingAddress({...shippingAddress, firstName: e.target.value})}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.firstName ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
            <input
              type="text"
              value={shippingAddress.lastName}
              onChange={(e) => setShippingAddress({...shippingAddress, lastName: e.target.value})}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.lastName ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>}
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Company (Optional)</label>
            <input
              type="text"
              value={shippingAddress.company || ''}
              onChange={(e) => setShippingAddress({...shippingAddress, company: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 1 *</label>
            <input
              type="text"
              value={shippingAddress.addressLine1}
              onChange={(e) => setShippingAddress({...shippingAddress, addressLine1: e.target.value})}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.addressLine1 ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.addressLine1 && <p className="text-red-500 text-xs mt-1">{errors.addressLine1}</p>}
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 2 (Optional)</label>
            <input
              type="text"
              value={shippingAddress.addressLine2 || ''}
              onChange={(e) => setShippingAddress({...shippingAddress, addressLine2: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
            <input
              type="text"
              value={shippingAddress.city}
              onChange={(e) => setShippingAddress({...shippingAddress, city: e.target.value})}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.city ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">County</label>
            <input
              type="text"
              value={shippingAddress.county || ''}
              onChange={(e) => setShippingAddress({...shippingAddress, county: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Postcode *</label>
            <input
              type="text"
              value={shippingAddress.postcode}
              onChange={(e) => setShippingAddress({...shippingAddress, postcode: e.target.value.toUpperCase()})}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.postcode ? 'border-red-300' : 'border-gray-300'
              }`}
            />
            {errors.postcode && <p className="text-red-500 text-xs mt-1">{errors.postcode}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="tel"
              value={shippingAddress.phone || ''}
              onChange={(e) => setShippingAddress({...shippingAddress, phone: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Instructions</label>
            <textarea
              value={shippingAddress.instructions || ''}
              onChange={(e) => setShippingAddress({...shippingAddress, instructions: e.target.value})}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Any special delivery instructions..."
            />
          </div>
        </div>
      </div>

      {/* Shipping Options */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Shipping Method</h3>
        <div className="space-y-3">
          {shippingOptions.map((option) => (
            <label key={option.id} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="shipping"
                value={option.id}
                checked={selectedShipping === option.id}
                onChange={(e) => setSelectedShipping(e.target.value)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              />
              <div className="ml-3 flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{option.name}</p>
                    <p className="text-sm text-gray-500">{option.description}</p>
                    <p className="text-xs text-gray-400">{option.carrier}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      {option.price > 0 ? formatPrice(option.price) : 'FREE'}
                    </p>
                    <p className="text-xs text-gray-500">
                      Est. {option.estimatedDays} {option.estimatedDays === 1 ? 'day' : 'days'}
                    </p>
                  </div>
                </div>
              </div>
            </label>
          ))}
        </div>
        {errors.shipping && <p className="text-red-500 text-sm mt-2">{errors.shipping}</p>}
      </div>

      {/* Billing Address */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Billing Address</h3>
        
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={sameAsBilling}
            onChange={(e) => setSameAsBilling(e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <span className="ml-2 text-sm">Same as shipping address</span>
        </label>

        {!sameAsBilling && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
              <input
                type="text"
                value={billingAddress.firstName}
                onChange={(e) => setBillingAddress({...billingAddress, firstName: e.target.value})}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.billingFirstName ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.billingFirstName && <p className="text-red-500 text-xs mt-1">{errors.billingFirstName}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
              <input
                type="text"
                value={billingAddress.lastName}
                onChange={(e) => setBillingAddress({...billingAddress, lastName: e.target.value})}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.billingLastName ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.billingLastName && <p className="text-red-500 text-xs mt-1">{errors.billingLastName}</p>}
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 1 *</label>
              <input
                type="text"
                value={billingAddress.addressLine1}
                onChange={(e) => setBillingAddress({...billingAddress, addressLine1: e.target.value})}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.billingAddressLine1 ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.billingAddressLine1 && <p className="text-red-500 text-xs mt-1">{errors.billingAddressLine1}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
              <input
                type="text"
                value={billingAddress.city}
                onChange={(e) => setBillingAddress({...billingAddress, city: e.target.value})}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.billingCity ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.billingCity && <p className="text-red-500 text-xs mt-1">{errors.billingCity}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Postcode *</label>
              <input
                type="text"
                value={billingAddress.postcode}
                onChange={(e) => setBillingAddress({...billingAddress, postcode: e.target.value.toUpperCase()})}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.billingPostcode ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.billingPostcode && <p className="text-red-500 text-xs mt-1">{errors.billingPostcode}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderPaymentStep = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Payment Method</h3>
        
        <div className="space-y-4">
          {/* Payment method selection */}
          <div className="flex flex-wrap gap-3">
            {[
              { type: 'card', label: 'Credit/Debit Card', icon: '💳' },
              { type: 'paypal', label: 'PayPal', icon: '🅿️' },
              { type: 'klarna', label: 'Klarna', icon: '🔷' },
              { type: 'apple_pay', label: 'Apple Pay', icon: '🍎' },
              { type: 'google_pay', label: 'Google Pay', icon: '🌐' }
            ].map((method) => (
              <button
                key={method.type}
                onClick={() => setPaymentMethod({ ...paymentMethod, type: method.type as any })}
                className={`flex items-center space-x-2 px-4 py-2 border rounded-lg ${
                  paymentMethod.type === method.type
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:bg-gray-50'
                }`}
              >
                <span>{method.icon}</span>
                <span className="text-sm font-medium">{method.label}</span>
              </button>
            ))}
          </div>

          {/* Card details form */}
          {paymentMethod.type === 'card' && (
            <div className="grid grid-cols-1 gap-4 mt-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cardholder Name *</label>
                <input
                  type="text"
                  value={paymentMethod.name || ''}
                  onChange={(e) => setPaymentMethod({...paymentMethod, name: e.target.value})}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.cardName ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="Name as it appears on card"
                />
                {errors.cardName && <p className="text-red-500 text-xs mt-1">{errors.cardName}</p>}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Card Number *</label>
                <input
                  type="text"
                  value={paymentMethod.cardNumber || ''}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
                    setPaymentMethod({...paymentMethod, cardNumber: value});
                  }}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.cardNumber ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="1234 5678 9012 3456"
                  maxLength={19}
                />
                {errors.cardNumber && <p className="text-red-500 text-xs mt-1">{errors.cardNumber}</p>}
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Month *</label>
                  <select
                    value={paymentMethod.expiryMonth || ''}
                    onChange={(e) => setPaymentMethod({...paymentMethod, expiryMonth: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.expiryMonth ? 'border-red-300' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Month</option>
                    {Array.from({length: 12}, (_, i) => (
                      <option key={i + 1} value={String(i + 1).padStart(2, '0')}>
                        {String(i + 1).padStart(2, '0')}
                      </option>
                    ))}
                  </select>
                  {errors.expiryMonth && <p className="text-red-500 text-xs mt-1">{errors.expiryMonth}</p>}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Year *</label>
                  <select
                    value={paymentMethod.expiryYear || ''}
                    onChange={(e) => setPaymentMethod({...paymentMethod, expiryYear: e.target.value})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.expiryYear ? 'border-red-300' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Year</option>
                    {Array.from({length: 10}, (_, i) => {
                      const year = new Date().getFullYear() + i;
                      return (
                        <option key={year} value={String(year)}>
                          {year}
                        </option>
                      );
                    })}
                  </select>
                  {errors.expiryYear && <p className="text-red-500 text-xs mt-1">{errors.expiryYear}</p>}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CVV *</label>
                  <input
                    type="text"
                    value={paymentMethod.cvv || ''}
                    onChange={(e) => setPaymentMethod({...paymentMethod, cvv: e.target.value.replace(/\D/g, '')})}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.cvv ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="123"
                    maxLength={4}
                  />
                  {errors.cvv && <p className="text-red-500 text-xs mt-1">{errors.cvv}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Alternative payment methods */}
          {paymentMethod.type === 'paypal' && (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">You will be redirected to PayPal to complete your payment.</p>
              <div className="inline-flex items-center space-x-2 text-blue-600">
                <span>🅿️</span>
                <span className="font-medium">PayPal</span>
              </div>
            </div>
          )}

          {paymentMethod.type === 'klarna' && (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">Pay in 3 interest-free instalments with Klarna.</p>
              <div className="inline-flex items-center space-x-2 text-pink-600">
                <span>🔷</span>
                <span className="font-medium">Klarna</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Order Summary */}
      {cartSummary && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">Final Order Summary</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(cartSummary.subtotal)}</span>
            </div>
            {cartSummary.discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{formatPrice(cartSummary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{cartSummary.shipping > 0 ? formatPrice(cartSummary.shipping) : 'FREE'}</span>
            </div>
            <div className="flex justify-between">
              <span>VAT (20%)</span>
              <span>{formatPrice(cartSummary.tax)}</span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between text-xl font-bold">
                <span>Total</span>
                <span>{formatPrice(cartSummary.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderConfirmationStep = () => (
    <div className="text-center space-y-6">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <span className="text-2xl">✅</span>
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Confirmed!</h2>
        <p className="text-gray-600">Thank you for your order. We'll send you a confirmation email shortly.</p>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border p-6 text-left max-w-md mx-auto">
        <h3 className="font-semibold mb-2">Order Details</h3>
        <div className="space-y-1 text-sm">
          <p><span className="font-medium">Order Number:</span> {generateOrderId()}</p>
          <p><span className="font-medium">Items:</span> {cartSummary?.itemCount} items</p>
          <p><span className="font-medium">Total:</span> {cartSummary && formatPrice(cartSummary.total)}</p>
          <p><span className="font-medium">Delivery:</span> {cartSummary?.estimatedDelivery}</p>
        </div>
      </div>
      
      <div className="flex justify-center space-x-4">
        <button
          onClick={() => window.location.href = '/orders'}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          View Orders
        </button>
        <button
          onClick={() => window.location.href = '/'}
          className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
        >
          Continue Shopping
        </button>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'cart':
        return renderCartStep();
      case 'shipping':
        return renderShippingStep();
      case 'payment':
        return renderPaymentStep();
      case 'confirmation':
        return renderConfirmationStep();
      default:
        return renderCartStep();
    }
  };

  const canProceed = () => {
    if (currentStep === 'cart') return cartItems.length > 0;
    if (currentStep === 'shipping') return validateStep('shipping');
    if (currentStep === 'payment') return validateStep('payment');
    return false;
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Checkout</h1>
        {renderStepIndicator()}
      </div>

      {renderCurrentStep()}

      {/* Action Buttons */}
      {currentStep !== 'confirmation' && (
        <div className="flex justify-between items-center mt-8 pt-6 border-t">
          <button
            onClick={prevStep}
            disabled={currentStep === 'cart'}
            className={`px-6 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 ${
              currentStep === 'cart'
                ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Back
          </button>

          <button
            onClick={currentStep === 'payment' ? processPayment : nextStep}
            disabled={!canProceed() || isProcessing}
            className={`px-8 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              canProceed() && !isProcessing
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isProcessing ? (
              <span className="flex items-center space-x-2">
                <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                <span>Processing...</span>
              </span>
            ) : currentStep === 'payment' ? (
              `Pay ${cartSummary ? formatPrice(cartSummary.total) : ''}`
            ) : (
              'Continue'
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default AdvancedCheckout;