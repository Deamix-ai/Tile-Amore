import { useEffect, useRef } from 'react';

/**
 * Focus management utilities for accessibility
 */

// Hook to manage focus when component mounts
export const useFocusOnMount = (shouldFocus: boolean = true) => {
  const focusRef = useRef<HTMLElement>(null);
  
  useEffect(() => {
    if (shouldFocus && focusRef.current) {
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        focusRef.current?.focus();
      }, 100);
    }
  }, [shouldFocus]);
  
  return focusRef;
};

// Hook to trap focus within a container (for modals, dropdowns)
export const useFocusTrap = (isActive: boolean = true) => {
  const containerRef = useRef<HTMLElement>(null);
  
  useEffect(() => {
    if (!isActive || !containerRef.current) return;
    
    const container = containerRef.current;
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };
    
    container.addEventListener('keydown', handleKeyDown);
    
    // Focus first element when trap becomes active
    firstElement?.focus();
    
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive]);
  
  return containerRef;
};

// Hook to manage focus on route changes
export const useRouteFocus = (routeChanged: boolean) => {
  const skipLinkRef = useRef<HTMLElement>(null);
  
  useEffect(() => {
    if (routeChanged) {
      // Focus skip link or main content on route change
      const mainContent = document.getElementById('main-content');
      const skipLink = skipLinkRef.current;
      
      if (mainContent) {
        mainContent.focus();
        mainContent.scrollIntoView({ behavior: 'smooth' });
      } else if (skipLink) {
        skipLink.focus();
      }
    }
  }, [routeChanged]);
  
  return skipLinkRef;
};

// Hook for keyboard navigation
export const useKeyboardNavigation = (
  items: HTMLElement[],
  orientation: 'horizontal' | 'vertical' = 'vertical'
) => {
  const containerRef = useRef<HTMLElement>(null);
  const currentIndexRef = useRef(0);
  
  useEffect(() => {
    if (!containerRef.current || items.length === 0) return;
    
    const container = containerRef.current;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;
      const isNext = orientation === 'vertical' ? key === 'ArrowDown' : key === 'ArrowRight';
      const isPrev = orientation === 'vertical' ? key === 'ArrowUp' : key === 'ArrowLeft';
      const isHome = key === 'Home';
      const isEnd = key === 'End';
      
      if (isNext || isPrev || isHome || isEnd) {
        e.preventDefault();
        
        if (isHome) {
          currentIndexRef.current = 0;
        } else if (isEnd) {
          currentIndexRef.current = items.length - 1;
        } else if (isNext) {
          currentIndexRef.current = (currentIndexRef.current + 1) % items.length;
        } else if (isPrev) {
          currentIndexRef.current = currentIndexRef.current === 0 
            ? items.length - 1 
            : currentIndexRef.current - 1;
        }
        
        items[currentIndexRef.current]?.focus();
      }
    };
    
    container.addEventListener('keydown', handleKeyDown);
    
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [items, orientation]);
  
  return containerRef;
};

// Announce changes to screen readers
export const announceToScreenReader = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
  if (typeof document === 'undefined') return;
  
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', priority);
  announcer.setAttribute('aria-atomic', 'true');
  announcer.setAttribute('class', 'sr-only');
  announcer.textContent = message;
  
  document.body.appendChild(announcer);
  
  // Remove after announcement
  setTimeout(() => {
    document.body.removeChild(announcer);
  }, 1000);
};

// Check if element is visible and focusable
export const isElementFocusable = (element: HTMLElement): boolean => {
  if (!element || element.getAttribute('tabindex') === '-1') return false;
  if (element.getAttribute('disabled') === 'true') return false;
  if (element.getAttribute('aria-hidden') === 'true') return false;
  
  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  
  const focusableSelectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    'iframe',
    'object',
    'embed',
    'area[href]',
    'audio[controls]',
    'video[controls]',
    '[contenteditable]'
  ];
  
  return focusableSelectors.some(selector => element.matches(selector));
};

// Get all focusable elements within a container
export const getFocusableElements = (container: HTMLElement): HTMLElement[] => {
  if (!container) return [];
  
  const focusableSelectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    'iframe',
    'object', 
    'embed',
    'area[href]',
    'audio[controls]',
    'video[controls]',
    '[contenteditable]'
  ].join(', ');
  
  const elements = Array.from(container.querySelectorAll(focusableSelectors)) as HTMLElement[];
  
  return elements.filter(isElementFocusable);
};

// Skip link component for accessibility
export const SkipLink: React.FC<{ targetId: string; children: React.ReactNode }> = ({ 
  targetId, 
  children 
}) => {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (target) {
      target.focus();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };
  
  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className="skip-link absolute top-0 left-0 -translate-y-full bg-accent text-white px-4 py-2 rounded-b-md focus:translate-y-0 z-50 transition-transform"
    >
      {children}
    </a>
  );
};

// ARIA live region hook for dynamic content updates
export const useAriaLive = (message: string, priority: 'off' | 'polite' | 'assertive' = 'polite') => {
  const liveRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (liveRef.current && message) {
      liveRef.current.textContent = message;
    }
  }, [message]);
  
  return (
    <div
      ref={liveRef}
      aria-live={priority}
      aria-atomic="true"
      className="sr-only"
    />
  );
};