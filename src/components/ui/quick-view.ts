// Quick View Modal functionality
import QuickViewModal from './QuickViewModal.tsx';
import { createRoot } from 'react-dom/client';
import React from 'react';

let modalRoot: any = null;
let modalContainer: HTMLElement | null = null;

// Initialize Quick View functionality
function initializeQuickView() {
  // Create modal container
  modalContainer = document.createElement('div');
  modalContainer.id = 'quick-view-modal-root';
  document.body.appendChild(modalContainer);
  
  modalRoot = createRoot(modalContainer);

  // Add event listeners for quick view buttons
  document.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;
    const quickViewButton = target.closest('[data-quick-view]') as HTMLElement;
    
    if (quickViewButton) {
      e.preventDefault();
      const productHandle = quickViewButton.dataset.productHandle;
      
      if (productHandle) {
        await openQuickView(productHandle);
      }
    }
  });
}

// Open Quick View Modal
async function openQuickView(productHandle: string) {
  try {
    // Fetch product data - replace with your actual API
    const response = await fetch(`/api/products/${productHandle}`); // TODO: Implement this API
    
    if (!response.ok) {
      throw new Error('Product not found');
    }
    
    const product = await response.json();
    
    // Render modal
    if (modalRoot && modalContainer) {
      modalRoot.render(
        React.createElement(QuickViewModal, {
          isOpen: true,
          onClose: closeQuickView,
          product: product
        })
      );
    }
  } catch (error) {
    console.error('Error opening quick view:', error);
    
    // Fallback: redirect to product page
    window.location.href = `/tiles/${productHandle}`;
  }
}

// Close Quick View Modal
function closeQuickView() {
  if (modalRoot && modalContainer) {
    modalRoot.render(
      React.createElement(QuickViewModal, {
        isOpen: false,
        onClose: closeQuickView,
        product: null
      })
    );
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeQuickView);
} else {
  initializeQuickView();
}

// Export for manual usage
export { openQuickView, closeQuickView };