import React, { useState, useEffect } from 'react';
import { cartManager, type CartItem, type CartSummary, formatPrice } from '../../lib/cart';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

const CartSidebar: React.FC<CartSidebarProps> = ({ isOpen, onClose, onCheckout }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary | null>(null);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    type: 'success' | 'error' | 'info';
    message: string;
  }>>([]);

  useEffect(() => {
    if (isOpen) {
      loadCartData();
    }

    // Listen for cart events
    const handleCartUpdate = () => {
      loadCartData();
      showNotification('Cart updated', 'success');
    };

    const handleItemAdded = (e: any) => {
      loadCartData();
      showNotification('Item added to cart', 'success');
    };

    const handleItemRemoved = (e: any) => {
      loadCartData();
      showNotification('Item removed from cart', 'info');
    };

    const handleAddFailed = (e: any) => {
      const { reason, available, requested } = e.detail;
      let message = 'Failed to add item to cart';
      
      if (reason === 'out_of_stock') {
        message = 'Item is out of stock';
      } else if (reason === 'insufficient_stock') {
        message = `Only ${available} items available (requested ${requested})`;
      }
      
      showNotification(message, 'error');
    };

    const handleUpdateFailed = (e: any) => {
      const { reason, available, requested } = e.detail;
      let message = 'Failed to update quantity';
      
      if (reason === 'insufficient_stock') {
        message = `Only ${available} items available (requested ${requested})`;
      }
      
      showNotification(message, 'error');
    };

    window.addEventListener('cart_cart_updated', handleCartUpdate);
    window.addEventListener('cart_item_added', handleItemAdded);
    window.addEventListener('cart_item_removed', handleItemRemoved);
    window.addEventListener('cart_add_failed', handleAddFailed);
    window.addEventListener('cart_update_failed', handleUpdateFailed);

    return () => {
      window.removeEventListener('cart_cart_updated', handleCartUpdate);
      window.removeEventListener('cart_item_added', handleItemAdded);
      window.removeEventListener('cart_item_removed', handleItemRemoved);
      window.removeEventListener('cart_add_failed', handleAddFailed);
      window.removeEventListener('cart_update_failed', handleUpdateFailed);
    };
  }, [isOpen]);

  const loadCartData = () => {
    const items = cartManager.getItems();
    const summary = cartManager.calculateSummary();
    setCartItems(items);
    setCartSummary(summary);
  };

  const showNotification = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Date.now().toString();
    setNotifications(prev => [...prev, { id, message, type }]);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    setIsUpdating(itemId);
    
    try {
      if (quantity === 0) {
        cartManager.removeItem(itemId);
      } else {
        cartManager.updateQuantity(itemId, quantity);
      }
    } catch (error) {
      console.error('Failed to update quantity:', error);
    } finally {
      setIsUpdating(null);
    }
  };

  const removeItem = (itemId: string) => {
    cartManager.removeItem(itemId);
  };

  const getItemImage = (productId: string) => {
    return `/images/products/${productId}-thumb.jpg`;
  };

  const getInventoryStatus = (item: CartItem) => {
    const inventory = cartManager.getInventoryStatus(item.variantId);
    if (!inventory) return null;

    if (inventory.isOutOfStock) {
      return { type: 'error', message: 'Out of stock' };
    } else if (inventory.isLowStock) {
      return { type: 'warning', message: `Only ${inventory.available} left` };
    } else if (inventory.available < 10) {
      return { type: 'info', message: `${inventory.available} available` };
    }
    
    return null;
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 transform transition-transform">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-semibold">Your Cart</h2>
              {cartSummary && (
                <span className="bg-blue-100 text-blue-800 text-sm px-2 py-1 rounded-full">
                  {cartSummary.itemCount}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 rounded-full"
              aria-label="Close cart"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Notifications */}
          {notifications.length > 0 && (
            <div className="p-4 space-y-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-md text-sm ${
                    notification.type === 'success' ? 'bg-green-100 text-green-800' :
                    notification.type === 'error' ? 'bg-red-100 text-red-800' :
                    'bg-blue-100 text-blue-800'
                  }`}
                >
                  {notification.message}
                </div>
              ))}
            </div>
          )}

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto">
            {cartItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h2l.4 2M7 13h10l4-8H5.4m2.6 8L6 5H3m4 8v6a1 1 0 001 1h8a1 1 0 001-1v-6" />
                </svg>
                <p className="text-lg font-medium mb-2">Your cart is empty</p>
                <p className="text-sm text-center">Add some beautiful tiles to get started</p>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                {cartItems.map((item) => {
                  const inventoryStatus = getInventoryStatus(item);
                  
                  return (
                    <div key={item.id} className="flex space-x-3 p-3 bg-gray-50 rounded-lg">
                      <img
                        src={getItemImage(item.productId)}
                        alt={item.productId}
                        className="w-16 h-16 object-cover rounded-md"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/placeholder-tile.jpg';
                        }}
                      />
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm truncate">{item.productId}</h3>
                        <p className="text-xs text-gray-500 truncate">Variant: {item.variantId}</p>
                        
                        {/* Pricing */}
                        <div className="mt-1">
                          {item.discount ? (
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-red-600">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                              <span className="text-xs text-gray-400 line-through">
                                {formatPrice(item.originalPrice * item.quantity)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm font-medium">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          )}
                          <p className="text-xs text-gray-500">
                            {formatPrice(item.price)} per m²
                          </p>
                        </div>

                        {/* Inventory Status */}
                        {inventoryStatus && (
                          <div className={`text-xs mt-1 ${
                            inventoryStatus.type === 'error' ? 'text-red-600' :
                            inventoryStatus.type === 'warning' ? 'text-amber-600' :
                            'text-blue-600'
                          }`}>
                            {inventoryStatus.message}
                          </div>
                        )}

                        {/* Discount Info */}
                        {item.discount && (
                          <div className="text-xs text-green-600 mt-1">
                            {item.discount.reason}
                          </div>
                        )}

                        {/* Quantity Controls */}
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              disabled={isUpdating === item.id || item.quantity <= 1}
                              className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-sm">
                              {isUpdating === item.id ? '...' : item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={isUpdating === item.id}
                              className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                          
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-red-500 hover:text-red-700 text-sm"
                            aria-label="Remove item"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cart Summary & Actions */}
          {cartSummary && cartItems.length > 0 && (
            <div className="border-t p-4 space-y-4">
              {/* Summary */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal ({cartSummary.itemCount} items)</span>
                  <span>{formatPrice(cartSummary.subtotal)}</span>
                </div>
                
                {cartSummary.discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-{formatPrice(cartSummary.discount)}</span>
                  </div>
                )}
                
                <div className="flex justify-between text-sm">
                  <span>Shipping</span>
                  <span>{cartSummary.shipping > 0 ? formatPrice(cartSummary.shipping) : 'FREE'}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span>VAT (20%)</span>
                  <span>{formatPrice(cartSummary.tax)}</span>
                </div>
                
                <div className="border-t pt-2">
                  <div className="flex justify-between font-semibold">
                    <span>Total</span>
                    <span>{formatPrice(cartSummary.total)}</span>
                  </div>
                </div>
                
                {cartSummary.estimatedDelivery && (
                  <p className="text-xs text-gray-600">
                    Estimated delivery: {cartSummary.estimatedDelivery}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  onClick={onCheckout}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  Checkout ({formatPrice(cartSummary.total)})
                </button>
                
                <button
                  onClick={onClose}
                  className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Continue Shopping
                </button>
              </div>

              {/* Trust Signals */}
              <div className="flex items-center justify-center space-x-4 text-xs text-gray-500 pt-2 border-t">
                <div className="flex items-center space-x-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <span>Secure Checkout</span>
                </div>
                <div className="flex items-center space-x-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Money Back Guarantee</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default CartSidebar;