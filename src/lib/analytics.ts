// Enhanced analytics and business intelligence system
import { config } from './config';

export interface AnalyticsEvent {
  event: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  customParameters?: Record<string, any>;
}

export interface ExtendedAnalyticsEvent extends AnalyticsEvent {
  userId?: string;
  sessionId: string;
  timestamp: number;
  page: string;
  referrer?: string;
  userAgent: string;
}

export interface EcommerceEvent {
  event: 'add_to_cart' | 'remove_from_cart' | 'view_item' | 'begin_checkout' | 'purchase' | 'add_to_wishlist';
  currency: string;
  value: number;
  items: Array<{
    item_id: string;
    item_name: string;
    item_category: string;
    item_brand?: string;
    price: number;
    quantity: number;
  }>;
}

export interface ConversionFunnel {
  id: string;
  name: string;
  steps: Array<{
    name: string;
    event: string;
    conditions?: Record<string, any>;
  }>;
  conversionWindow: number; // hours
}

export interface ABTestVariant {
  id: string;
  name: string;
  weight: number; // percentage
  changes: Record<string, any>;
}

export interface ABTest {
  id: string;
  name: string;
  description: string;
  status: 'draft' | 'running' | 'paused' | 'completed';
  startDate: Date;
  endDate?: Date;
  targetAudience?: {
    percentage: number;
    conditions?: Record<string, any>;
  };
  variants: ABTestVariant[];
  metrics: string[];
  hypothesis: string;
  successCriteria: string;
}

export interface BusinessMetrics {
  revenue: {
    total: number;
    monthly: number;
    daily: number;
  };
  orders: {
    total: number;
    monthly: number;
    daily: number;
  };
  conversion: {
    rate: number;
    funnelDropoffs: Record<string, number>;
  };
  traffic: {
    sessions: number;
    users: number;
    pageviews: number;
    bounceRate: number;
  };
  products: {
    topSellers: Array<{ id: string; name: string; sales: number }>;
    categoryPerformance: Record<string, number>;
  };
}

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

/**
 * Initialize analytics tracking
 */
export function initAnalytics(): void {
  if (typeof window === 'undefined') return;
  
  // Initialize Google Analytics 4
  if (config.analytics.ga4Id) {
    loadGoogleAnalytics();
  }
  
  // Initialize performance monitoring
  initPerformanceTracking();
  
  // Track initial page view
  trackPageView(window.location.pathname);
}

/**
 * Load Google Analytics script
 */
function loadGoogleAnalytics(): void {
  const ga4Id = config.analytics.ga4Id;
  if (!ga4Id) return;

  // Load gtag script
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`;
  document.head.appendChild(script);

  // Initialize dataLayer and gtag
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer!.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', ga4Id, {
    anonymize_ip: true,
    cookie_flags: 'secure;samesite=strict',
  });
}

/**
 * Track page views
 */
export function trackPageView(path: string, title?: string): void {
  if (!window.gtag) return;
  
  window.gtag('config', config.analytics.ga4Id, {
    page_path: path,
    page_title: title || document.title,
  });
}

/**
 * Track custom events
 */
export function trackEvent(eventData: AnalyticsEvent): void {
  if (!window.gtag) return;
  
  window.gtag('event', eventData.action, {
    event_category: eventData.category,
    event_label: eventData.label,
    value: eventData.value,
    ...eventData.customParameters,
  });
}

/**
 * Track e-commerce events
 */
export function trackEcommerceEvent(eventData: EcommerceEvent): void {
  if (!window.gtag) return;
  
  window.gtag('event', eventData.event, {
    currency: eventData.currency,
    value: eventData.value,
    items: eventData.items,
  });
}

/**
 * Track product view
 */
export function trackProductView(product: {
  id: string;
  name: string;
  category: string;
  brand?: string;
  price: number;
}): void {
  trackEcommerceEvent({
    event: 'view_item',
    currency: 'GBP',
    value: product.price,
    items: [{
      item_id: product.id,
      item_name: product.name,
      item_category: product.category,
      item_brand: product.brand,
      price: product.price,
      quantity: 1,
    }],
  });
}

/**
 * Track add to cart
 */
export function trackAddToCart(product: {
  id: string;
  name: string;
  category: string;
  brand?: string;
  price: number;
  quantity: number;
}): void {
  trackEcommerceEvent({
    event: 'add_to_cart',
    currency: 'GBP',
    value: product.price * product.quantity,
    items: [{
      item_id: product.id,
      item_name: product.name,
      item_category: product.category,
      item_brand: product.brand,
      price: product.price,
      quantity: product.quantity,
    }],
  });
}

/**
 * Track remove from cart
 */
export function trackRemoveFromCart(product: {
  id: string;
  name: string;
  category: string;
  brand?: string;
  price: number;
  quantity: number;
}): void {
  trackEcommerceEvent({
    event: 'remove_from_cart',
    currency: 'GBP',
    value: product.price * product.quantity,
    items: [{
      item_id: product.id,
      item_name: product.name,
      item_category: product.category,
      item_brand: product.brand,
      price: product.price,
      quantity: product.quantity,
    }],
  });
}

/**
 * Track sample request
 */
export function trackSampleRequest(products: Array<{
  id: string;
  name: string;
  category: string;
  brand?: string;
}>): void {
  trackEvent({
    event: 'sample_request',
    category: 'Engagement',
    action: 'request_sample',
    label: `${products.length} samples`,
    value: products.length,
    customParameters: {
      sample_products: products.map(p => p.name).join(', '),
    },
  });
}

/**
 * Track search
 */
export function trackSearch(query: string, resultsCount: number): void {
  trackEvent({
    event: 'search',
    category: 'Search',
    action: 'search',
    label: query,
    value: resultsCount,
    customParameters: {
      search_term: query,
    },
  });
}

/**
 * Track filter usage
 */
export function trackFilterUsage(filters: Record<string, any>): void {
  trackEvent({
    event: 'filter_products',
    category: 'Product Discovery',
    action: 'apply_filter',
    label: Object.keys(filters).join(', '),
    customParameters: {
      filters: filters,
    },
  });
}

/**
 * Track calculator usage
 */
export function trackCalculatorUsage(roomArea: number, tilesNeeded: number): void {
  trackEvent({
    event: 'calculator_use',
    category: 'Tools',
    action: 'calculate_tiles',
    value: Math.round(roomArea),
    customParameters: {
      room_area: roomArea,
      tiles_needed: tilesNeeded,
    },
  });
}

/**
 * Track delivery threshold progress
 */
export function trackDeliveryProgress(currentTotal: number, threshold: number, brand?: string): void {
  const progress = (currentTotal / threshold) * 100;
  
  trackEvent({
    event: 'delivery_progress',
    category: 'E-commerce',
    action: 'delivery_threshold_progress',
    label: brand || 'default',
    value: Math.round(progress),
    customParameters: {
      current_total: currentTotal,
      free_delivery_threshold: threshold,
      brand: brand,
    },
  });
}

/**
 * Initialize performance tracking
 */
function initPerformanceTracking(): void {
  if (typeof window === 'undefined') return;
  
  // Track Core Web Vitals
  import('./performance').then(({ initPerformanceMonitoring }) => {
    initPerformanceMonitoring();
  });
  
  // Track user engagement
  trackUserEngagement();
}

/**
 * Track user engagement metrics
 */
function trackUserEngagement(): void {
  let startTime = Date.now();
  let isActive = true;
  
  // Track time on page
  const trackTimeOnPage = () => {
    if (isActive) {
      const timeSpent = Date.now() - startTime;
      trackEvent({
        event: 'user_engagement',
        category: 'Engagement',
        action: 'time_on_page',
        value: Math.round(timeSpent / 1000), // seconds
      });
    }
  };
  
  // Track when user becomes inactive
  const handleVisibilityChange = () => {
    if (document.hidden) {
      isActive = false;
      trackTimeOnPage();
    } else {
      isActive = true;
      startTime = Date.now();
    }
  };
  
  // Track when user leaves page
  const handleBeforeUnload = () => {
    trackTimeOnPage();
  };
  
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('beforeunload', handleBeforeUnload);
  
  // Track scroll depth
  let maxScroll = 0;
  const handleScroll = () => {
    const scrollPercent = Math.round(
      (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
    );
    
    if (scrollPercent > maxScroll) {
      maxScroll = scrollPercent;
      
      // Track milestone scroll depths
      if ([25, 50, 75, 90].includes(scrollPercent)) {
        trackEvent({
          event: 'scroll_depth',
          category: 'Engagement',
          action: 'scroll',
          label: `${scrollPercent}%`,
          value: scrollPercent,
        });
      }
    }
  };
  
  window.addEventListener('scroll', handleScroll, { passive: true });
}

/**
 * Track conversion funnel steps
 */
export function trackFunnelStep(step: string, value?: number): void {
  trackEvent({
    event: 'funnel_step',
    category: 'Conversion',
    action: step,
    value: value,
  });
}

/**
 * Track form interactions
 */
export function trackFormInteraction(formName: string, action: 'start' | 'complete' | 'error', error?: string): void {
  trackEvent({
    event: 'form_interaction',
    category: 'Forms',
    action: `${formName}_${action}`,
    label: error,
    customParameters: {
      form_name: formName,
      error_message: error,
    },
  });
}

// Enhanced Analytics Engine for Business Intelligence
class AdvancedAnalyticsEngine {
  private sessionId: string;
  private userId?: string;
  private events: ExtendedAnalyticsEvent[] = [];
  private funnels: Map<string, ConversionFunnel> = new Map();
  private activeTests: Map<string, ABTest> = new Map();
  private userVariants: Map<string, string> = new Map();

  constructor() {
    this.sessionId = this.generateSessionId();
    this.initializeEngine();
    this.loadConversionFunnels();
    this.setupAdvancedTracking();
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeEngine() {
    if (typeof window === 'undefined') return;

    // Get or create user ID
    const storedUserId = localStorage.getItem('analytics_user_id');
    if (storedUserId) {
      this.userId = storedUserId;
    } else {
      this.userId = this.generateUserId();
      localStorage.setItem('analytics_user_id', this.userId);
    }

    // Initialize session tracking
    this.trackSessionStart();
  }

  private generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private trackSessionStart() {
    this.trackAdvancedEvent({
      event: 'session_start',
      category: 'Engagement',
      action: 'session',
      customParameters: {
        referrer: document.referrer,
        landing_page: window.location.pathname,
        user_agent: navigator.userAgent,
        screen_resolution: `${screen.width}x${screen.height}`,
        viewport_size: `${window.innerWidth}x${window.innerHeight}`,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language
      }
    });
  }

  private loadConversionFunnels() {
    // Sample Order Funnel
    const sampleOrderFunnel: ConversionFunnel = {
      id: 'sample_order',
      name: 'Sample Order Funnel',
      steps: [
        { name: 'Product View', event: 'view_item' },
        { name: 'Sample Request', event: 'sample_request' },
        { name: 'Sample Cart', event: 'add_to_cart' },
        { name: 'Sample Checkout', event: 'begin_checkout' },
        { name: 'Sample Order Complete', event: 'purchase' }
      ],
      conversionWindow: 24
    };

    // Purchase Funnel
    const purchaseFunnel: ConversionFunnel = {
      id: 'purchase',
      name: 'Purchase Funnel',
      steps: [
        { name: 'Product View', event: 'view_item' },
        { name: 'Add to Cart', event: 'add_to_cart' },
        { name: 'Begin Checkout', event: 'begin_checkout' },
        { name: 'Add Payment Info', event: 'add_payment_info' },
        { name: 'Purchase Complete', event: 'purchase' }
      ],
      conversionWindow: 168 // 7 days
    };

    // Engagement Funnel
    const engagementFunnel: ConversionFunnel = {
      id: 'engagement',
      name: 'User Engagement Funnel',
      steps: [
        { name: 'Page View', event: 'page_view' },
        { name: 'Scroll Engagement', event: 'scroll_depth' },
        { name: 'Content Interaction', event: 'user_engagement' },
        { name: 'Account Creation', event: 'sign_up' }
      ],
      conversionWindow: 72
    };

    this.funnels.set(sampleOrderFunnel.id, sampleOrderFunnel);
    this.funnels.set(purchaseFunnel.id, purchaseFunnel);
    this.funnels.set(engagementFunnel.id, engagementFunnel);
  }

  private setupAdvancedTracking() {
    if (typeof window === 'undefined') return;

    // Enhanced click tracking
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      
      // Track CTA performance
      if (target.matches('[data-track-cta]') || target.closest('[data-track-cta]')) {
        const button = target.closest('[data-track-cta]') || target;
        this.trackAdvancedEvent({
          event: 'cta_click',
          category: 'Engagement',
          action: 'click',
          label: button.textContent?.trim() || 'Unknown CTA',
          customParameters: {
            button_id: button.id,
            button_class: button.className,
            button_position: this.getElementPosition(button),
            page_section: this.getPageSection(button)
          }
        });
      }

      // Track product interactions with more detail
      if (target.matches('[data-product-id]') || target.closest('[data-product-id]')) {
        const productElement = target.closest('[data-product-id]') || target;
        const productId = productElement.getAttribute('data-product-id');
        
        this.trackAdvancedEvent({
          event: 'product_interaction',
          category: 'E-commerce',
          action: 'product_click',
          label: productId || undefined,
          customParameters: {
            product_id: productId,
            interaction_type: target.tagName.toLowerCase(),
            click_position: this.getClickPosition(event),
            product_position: this.getProductPosition(productElement)
          }
        });
      }
    });

    // Enhanced form tracking
    this.setupFormAnalytics();

    // Heat mapping data collection
    this.setupHeatmapTracking();

    // Performance correlation tracking
    this.setupPerformanceCorrelation();
  }

  private setupFormAnalytics() {
    const formInteractions = new Map<string, { startTime: number; fields: Set<string> }>();

    // Track form field interactions
    document.addEventListener('focus', (event) => {
      const target = event.target as HTMLElement;
      if (target.matches('input, textarea, select') && target.closest('form')) {
        const form = target.closest('form')!;
        const formId = form.id || form.getAttribute('name') || 'unnamed_form';
        const fieldName = target.getAttribute('name') || target.id || 'unnamed_field';

        if (!formInteractions.has(formId)) {
          formInteractions.set(formId, { startTime: Date.now(), fields: new Set() });
          this.trackAdvancedEvent({
            event: 'form_start',
            category: 'Forms',
            action: 'start',
            label: formId,
            customParameters: { form_id: formId, first_field: fieldName }
          });
        }

        formInteractions.get(formId)!.fields.add(fieldName);
      }
    });

    // Track form abandonment
    document.addEventListener('blur', (event) => {
      const target = event.target as HTMLElement;
      if (target.matches('input, textarea, select') && target.closest('form')) {
        const form = target.closest('form')!;
        const formId = form.id || form.getAttribute('name') || 'unnamed_form';
        const interaction = formInteractions.get(formId);

        if (interaction) {
          setTimeout(() => {
            // Check if user moved to another form field
            const activeElement = document.activeElement;
            if (!activeElement || !activeElement.closest('form') || activeElement.closest('form') !== form) {
              this.trackAdvancedEvent({
                event: 'form_abandonment',
                category: 'Forms',
                action: 'abandon',
                label: formId,
                value: Date.now() - interaction.startTime,
                customParameters: {
                  form_id: formId,
                  fields_touched: Array.from(interaction.fields),
                  time_spent: Date.now() - interaction.startTime
                }
              });
            }
          }, 1000);
        }
      }
    });
  }

  private setupHeatmapTracking() {
    // Track click positions for heat mapping
    document.addEventListener('click', (event) => {
      const clickData = {
        x: event.clientX,
        y: event.clientY,
        pageX: event.pageX,
        pageY: event.pageY,
        elementTag: (event.target as HTMLElement).tagName,
        elementClass: (event.target as HTMLElement).className,
        timestamp: Date.now()
      };

      // Store click data for batch sending
      this.storeHeatmapData('click', clickData);
    });

    // Track mouse movement for attention heat mapping (sampled)
    let mouseSampleCounter = 0;
    document.addEventListener('mousemove', (event) => {
      mouseSampleCounter++;
      if (mouseSampleCounter % 10 === 0) { // Sample every 10th movement
        const moveData = {
          x: event.clientX,
          y: event.clientY,
          timestamp: Date.now()
        };
        this.storeHeatmapData('move', moveData);
      }
    });
  }

  private setupPerformanceCorrelation() {
    // Correlate performance metrics with user behavior
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.entryType === 'navigation') {
            this.trackAdvancedEvent({
              event: 'performance_navigation',
              category: 'Performance',
              action: 'navigation_timing',
              value: entry.duration,
              customParameters: {
                load_time: entry.duration,
                dom_interactive: (entry as PerformanceNavigationTiming).domInteractive,
                dom_complete: (entry as PerformanceNavigationTiming).domComplete,
                first_paint: this.getFirstPaint()
              }
            });
          }
        });
      });

      observer.observe({ entryTypes: ['navigation'] });
    }
  }

  private getFirstPaint(): number | undefined {
    const paintEntries = performance.getEntriesByType('paint');
    const firstPaint = paintEntries.find(entry => entry.name === 'first-paint');
    return firstPaint?.startTime;
  }

  private getElementPosition(element: Element): string {
    const rect = element.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    
    if (rect.top + scrollTop < window.innerHeight / 3) return 'above-fold';
    if (rect.top + scrollTop < (window.innerHeight / 3) * 2) return 'middle-fold';
    return 'below-fold';
  }

  private getPageSection(element: Element): string {
    const section = element.closest('section, header, main, footer, nav, aside');
    return section?.tagName.toLowerCase() || 'unknown';
  }

  private getClickPosition(event: MouseEvent): { x: number; y: number; viewport: string } {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let viewport = '';
    if (event.clientX < viewportWidth / 3) viewport += 'left-';
    else if (event.clientX < (viewportWidth / 3) * 2) viewport += 'center-';
    else viewport += 'right-';
    
    if (event.clientY < viewportHeight / 3) viewport += 'top';
    else if (event.clientY < (viewportHeight / 3) * 2) viewport += 'middle';
    else viewport += 'bottom';

    return {
      x: event.clientX,
      y: event.clientY,
      viewport
    };
  }

  private getProductPosition(element: Element): number {
    const productList = element.closest('[data-product-list]');
    if (!productList) return -1;
    
    const products = Array.from(productList.querySelectorAll('[data-product-id]'));
    return products.indexOf(element) + 1;
  }

  private storeHeatmapData(type: string, data: any) {
    const heatmapData = JSON.parse(localStorage.getItem('heatmap_data') || '[]');
    heatmapData.push({ type, data, page: window.location.pathname });
    
    // Limit storage size
    if (heatmapData.length > 1000) {
      heatmapData.splice(0, 500); // Keep last 500 entries
    }
    
    localStorage.setItem('heatmap_data', JSON.stringify(heatmapData));
  }

  public trackAdvancedEvent(event: AnalyticsEvent) {
    const extendedEvent: ExtendedAnalyticsEvent = {
      ...event,
      userId: this.userId,
      sessionId: this.sessionId,
      timestamp: Date.now(),
      page: window.location.pathname,
      referrer: document.referrer,
      userAgent: navigator.userAgent
    };

    this.events.push(extendedEvent);
    
    // Also track with existing system
    trackEvent(event);
    
    // Update funnel progress
    this.updateFunnelProgress(extendedEvent);
    
    // Send to custom analytics endpoint
    this.sendToCustomEndpoint(extendedEvent);
  }

  private updateFunnelProgress(event: ExtendedAnalyticsEvent) {
    this.funnels.forEach((funnel, funnelId) => {
      const matchingStep = funnel.steps.find(step => step.event === event.event);
      if (matchingStep) {
        const progressKey = `funnel_${funnelId}_${this.userId}`;
        let progress = JSON.parse(localStorage.getItem(progressKey) || '{}');
        
        progress[matchingStep.name] = {
          timestamp: event.timestamp,
          completed: true,
          sessionId: event.sessionId
        };
        
        localStorage.setItem(progressKey, JSON.stringify(progress));
      }
    });
  }

  private async sendToCustomEndpoint(event: ExtendedAnalyticsEvent) {
    try {
      // Use sendBeacon for reliability
      if ('sendBeacon' in navigator) {
        const success = navigator.sendBeacon(
          '/api/analytics',
          JSON.stringify(event)
        );
        
        if (!success) {
          // Fallback to fetch
          await this.sendEventFetch(event);
        }
      } else {
        await this.sendEventFetch(event);
      }
    } catch (error) {
      console.error('Failed to send analytics event:', error);
    }
  }

  private async sendEventFetch(event: ExtendedAnalyticsEvent) {
    await fetch('/api/analytics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
      keepalive: true
    });
  }

  public getFunnelAnalysis(funnelId: string): any {
    const funnel = this.funnels.get(funnelId);
    if (!funnel) return null;

    const progressKey = `funnel_${funnelId}_${this.userId}`;
    const progress = JSON.parse(localStorage.getItem(progressKey) || '{}');
    
    return {
      funnel: funnel,
      userProgress: progress,
      completedSteps: Object.keys(progress).length,
      totalSteps: funnel.steps.length,
      conversionRate: (Object.keys(progress).length / funnel.steps.length) * 100
    };
  }

  public getSessionAnalytics() {
    return {
      sessionId: this.sessionId,
      userId: this.userId,
      eventsCount: this.events.length,
      startTime: this.events[0]?.timestamp,
      duration: this.events.length > 0 ? Date.now() - this.events[0].timestamp : 0,
      pageViews: this.events.filter(e => e.event === 'page_view').length,
      interactions: this.events.filter(e => e.category === 'Engagement').length
    };
  }

  public exportHeatmapData() {
    return JSON.parse(localStorage.getItem('heatmap_data') || '[]');
  }
}

// Create singleton instance
export const advancedAnalytics = new AdvancedAnalyticsEngine();

// Enhanced tracking functions
export function trackConversionStep(funnelId: string, step: string, value?: number) {
  advancedAnalytics.trackAdvancedEvent({
    event: step,
    category: 'Conversion',
    action: 'funnel_step',
    label: funnelId,
    value: value,
    customParameters: {
      funnel_id: funnelId,
      step_name: step
    }
  });
}

export function trackBusinessMetric(metric: string, value: number, dimensions?: Record<string, any>) {
  advancedAnalytics.trackAdvancedEvent({
    event: 'business_metric',
    category: 'Business',
    action: metric,
    value: value,
    customParameters: {
      metric_name: metric,
      ...dimensions
    }
  });
}

export function trackUserSegment(segment: string, properties?: Record<string, any>) {
  advancedAnalytics.trackAdvancedEvent({
    event: 'user_segment',
    category: 'Segmentation',
    action: 'classify',
    label: segment,
    customParameters: {
      segment_name: segment,
      segment_properties: properties
    }
  });
}