import React, { useState, useEffect } from 'react';
import type { CartItem, CheckoutLine } from '../../lib/types';
import { getCheckoutUrl } from '../../lib/shopify';

interface MiniCartProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

const MiniCart: React.FC<MiniCartProps> = ({ isOpen, onClose, className = '' }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string>('');

  // Load cart from localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem('tile-amore-cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (error) {
        console.error('Error loading cart:', error);
        localStorage.removeItem('tile-amore-cart');
      }
    }
  }, []);

  // Save cart to localStorage
  useEffect(() => {
    localStorage.setItem('tile-amore-cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Listen for cart updates from other components
  useEffect(() => {
    const handleCartUpdate = (event: CustomEvent) => {
      setCartItems(event.detail.items);
    };

    window.addEventListener('cart:update', handleCartUpdate as EventListener);
    return () => {
      window.removeEventListener('cart:update', handleCartUpdate as EventListener);
    };
  }, []);

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.pricePerUnit * item.quantity), 0);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Format price
  const formatPrice = (price: number) => `£${price.toFixed(2)}`;

  // Update item quantity
  const updateQuantity = (variantId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItem(variantId);
      return;
    }

    setCartItems(prev => prev.map(item => 
      item.variantId === variantId 
        ? { ...item, quantity: newQuantity }
        : item
    ));
  };

  // Remove item from cart
  const removeItem = (variantId: string) => {
    setCartItems(prev => prev.filter(item => item.variantId !== variantId));
  };

  // Handle checkout
  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    
    setIsLoading(true);
    
    try {
      const checkoutLines: CheckoutLine[] = cartItems.map(item => ({
        variantId: item.variantId,
        quantity: item.quantity,
      }));
      
      const url = await getCheckoutUrl(checkoutLines);
      
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('Failed to create checkout URL');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Sorry, there was an error processing your checkout. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Clear cart
  const clearCart = () => {
    setCartItems([]);
  };

  // Close cart on escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Cart Drawer */}
      <div className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-xl z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'} ${className}`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Shopping Cart ({itemCount})
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label="Close cart"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-4">
            {cartItems.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 6M7 13l-1.5-6m0 0L4 5M7 13h10M7 13l4 4m6-4v6a2 2 0 01-2 2H7a2 2 0 01-2-2v-6" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Your cart is empty</h3>
                <p className="text-gray-500 mb-4">Add some beautiful tiles to get started</p>
                <button
                  onClick={onClose}
                  className="text-blue-600 hover:text-blue-500 font-medium"
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {cartItems.map(item => (
                  <div key={item.variantId} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                    {/* Product Image */}
                    <div className="flex-shrink-0">
                      <img
                        src={item.product.images[0]?.url || '/placeholder.jpg'}
                        alt={item.product.title}
                        className="w-16 h-16 object-cover rounded"
                      />
                    </div>
                    
                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {item.product.title}
                      </h4>
                      <p className="text-sm text-gray-500">
                        {item.product.size} • {item.product.finish}
                      </p>
                      <p className="text-sm font-semibold text-blue-600">
                        {formatPrice(item.pricePerUnit)} each
                      </p>
                      
                      {/* Quantity Controls */}
                      <div className="flex items-center mt-2">
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="p-1 hover:bg-gray-200 rounded"
                          disabled={item.quantity <= 1}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                          </svg>
                        </button>
                        
                        <span className="mx-3 text-sm font-medium">
                          {item.quantity}
                        </span>
                        
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          className="p-1 hover:bg-gray-200 rounded"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </button>
                        
                        <button
                          onClick={() => removeItem(item.variantId)}
                          className="ml-4 text-red-500 hover:text-red-700"
                          aria-label="Remove item"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    
                    {/* Item Total */}
                    <div className="text-sm font-semibold text-gray-900">
                      {formatPrice(item.pricePerUnit * item.quantity)}
                    </div>
                  </div>
                ))}
                
                {cartItems.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="w-full text-sm text-gray-500 hover:text-gray-700 py-2"
                  >
                    Clear Cart
                  </button>
                )}
              </div>
            )}
          </div>
          
          {/* Footer */}
          {cartItems.length > 0 && (
            <div className="border-t border-gray-200 p-4">
              <div className="flex justify-between items-center mb-4">
                <span className="text-lg font-semibold text-gray-900">Subtotal:</span>
                <span className="text-lg font-bold text-blue-600">{formatPrice(subtotal)}</span>
              </div>
              
              <button
                onClick={handleCheckout}
                disabled={isLoading || cartItems.length === 0}
                className="w-full bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-12 px-6 py-3 text-lg rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  'Secure Checkout'
                )}
              </button>
              
              <p className="text-xs text-gray-500 text-center mt-2">
                Secure checkout powered by Shopify
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default MiniCart;