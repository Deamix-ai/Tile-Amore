// Performance monitoring and Core Web Vitals tracking

interface WebVitalMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
}

interface PerformanceMetrics {
  fcp?: number; // First Contentful Paint
  lcp?: number; // Largest Contentful Paint
  fid?: number; // First Input Delay
  cls?: number; // Cumulative Layout Shift
  ttfb?: number; // Time to First Byte
  inp?: number; // Interaction to Next Paint
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics = {};
  private observers: PerformanceObserver[] = [];

  constructor() {
    if (typeof window === 'undefined') return;
    
    this.initWebVitals();
    this.initResourceTiming();
    this.initNavigationTiming();
  }

  private initWebVitals() {
    // Use web-vitals library if available, otherwise implement basic tracking
    if ('web-vitals' in window) {
      // @ts-ignore
      const { getCLS, getFCP, getFID, getLCP, getTTFB } = window['web-vitals'];
      
      getCLS(this.onMetric.bind(this));
      getFCP(this.onMetric.bind(this));
      getFID(this.onMetric.bind(this));
      getLCP(this.onMetric.bind(this));
      getTTFB(this.onMetric.bind(this));
    } else {
      this.initBasicWebVitals();
    }
  }

  private initBasicWebVitals() {
    // Basic LCP tracking
    if ('PerformanceObserver' in window) {
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        
        this.metrics.lcp = lastEntry.startTime;
        this.trackMetric({
          name: 'LCP',
          value: lastEntry.startTime,
          rating: lastEntry.startTime <= 2500 ? 'good' : lastEntry.startTime <= 4000 ? 'needs-improvement' : 'poor',
          delta: 0,
          id: 'lcp-' + Date.now()
        });
      });

      try {
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        this.observers.push(lcpObserver);
      } catch (e) {
        console.warn('LCP observer not supported');
      }

      // Basic CLS tracking
      const clsObserver = new PerformanceObserver((entryList) => {
        let clsValue = 0;
        
        for (const entry of entryList.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        }
        
        if (clsValue > 0) {
          this.metrics.cls = clsValue;
          this.trackMetric({
            name: 'CLS',
            value: clsValue,
            rating: clsValue <= 0.1 ? 'good' : clsValue <= 0.25 ? 'needs-improvement' : 'poor',
            delta: 0,
            id: 'cls-' + Date.now()
          });
        }
      });

      try {
        clsObserver.observe({ entryTypes: ['layout-shift'] });
        this.observers.push(clsObserver);
      } catch (e) {
        console.warn('CLS observer not supported');
      }
    }
  }

  private initResourceTiming() {
    if ('PerformanceObserver' in window) {
      const resourceObserver = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (entry.entryType === 'resource') {
            this.trackResourceMetric(entry as PerformanceResourceTiming);
          }
        }
      });

      try {
        resourceObserver.observe({ entryTypes: ['resource'] });
        this.observers.push(resourceObserver);
      } catch (e) {
        console.warn('Resource timing observer not supported');
      }
    }
  }

  private initNavigationTiming() {
    if ('PerformanceObserver' in window) {
      const navigationObserver = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (entry.entryType === 'navigation') {
            this.trackNavigationMetric(entry as PerformanceNavigationTiming);
          }
        }
      });

      try {
        navigationObserver.observe({ entryTypes: ['navigation'] });
        this.observers.push(navigationObserver);
      } catch (e) {
        console.warn('Navigation timing observer not supported');
      }
    }
  }

  private onMetric(metric: WebVitalMetric) {
    this.trackMetric(metric);
    
    // Store in our metrics object
    switch (metric.name) {
      case 'CLS':
        this.metrics.cls = metric.value;
        break;
      case 'FCP':
        this.metrics.fcp = metric.value;
        break;
      case 'FID':
        this.metrics.fid = metric.value;
        break;
      case 'LCP':
        this.metrics.lcp = metric.value;
        break;
      case 'TTFB':
        this.metrics.ttfb = metric.value;
        break;
      case 'INP':
        this.metrics.inp = metric.value;
        break;
    }
  }

  private trackMetric(metric: WebVitalMetric) {
    // Send to Google Analytics if available
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', metric.name, {
        event_category: 'Web Vitals',
        value: Math.round(metric.value),
        metric_rating: metric.rating,
        non_interaction: true,
      });
    }

    // Send to custom analytics endpoint
    this.sendToAnalytics({
      type: 'web-vital',
      metric: metric.name,
      value: metric.value,
      rating: metric.rating,
      timestamp: Date.now(),
      url: window.location.pathname,
      userAgent: navigator.userAgent,
    });

    // Log for development
    if (!import.meta.env.PROD) {
      console.log(`%c${metric.name}: ${metric.value.toFixed(2)}ms (${metric.rating})`, 
        `color: ${metric.rating === 'good' ? 'green' : metric.rating === 'needs-improvement' ? 'orange' : 'red'}`);
    }
  }

  private trackResourceMetric(entry: PerformanceResourceTiming) {
    const resourceData = {
      type: 'resource',
      name: entry.name,
      duration: entry.duration,
      transferSize: entry.transferSize || 0,
      encodedBodySize: entry.encodedBodySize || 0,
      decodedBodySize: entry.decodedBodySize || 0,
      initiatorType: entry.initiatorType,
      timestamp: entry.startTime,
    };

    // Track slow resources
    if (entry.duration > 1000) {
      this.sendToAnalytics({
        ...resourceData,
        type: 'slow-resource',
      });
    }

    // Track large resources
    if (entry.transferSize && entry.transferSize > 500000) { // 500KB
      this.sendToAnalytics({
        ...resourceData,
        type: 'large-resource',
      });
    }
  }

  private trackNavigationMetric(entry: PerformanceNavigationTiming) {
    const navigationData = {
      type: 'navigation',
      domContentLoaded: entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart,
      loadComplete: entry.loadEventEnd - entry.loadEventStart,
      domInteractive: entry.domInteractive - entry.fetchStart,
      firstByte: entry.responseStart - entry.requestStart,
      timestamp: Date.now(),
    };

    this.sendToAnalytics(navigationData);
  }

  private async sendToAnalytics(data: any) {
    try {
      // Use sendBeacon for reliability
      if ('sendBeacon' in navigator) {
        navigator.sendBeacon('/api/analytics', JSON.stringify(data));
      } else {
        // Fallback to fetch
        fetch('/api/analytics', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        }).catch(() => {
          // Silently fail
        });
      }
    } catch (error) {
      // Silently fail
    }
  }

  public getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  public trackCustomMetric(name: string, value: number, unit: string = 'ms') {
    const metric = {
      type: 'custom',
      name,
      value,
      unit,
      timestamp: Date.now(),
      url: window.location.pathname,
    };

    this.sendToAnalytics(metric);

    if (!import.meta.env.PROD) {
      console.log(`Custom metric: ${name} = ${value}${unit}`);
    }
  }

  public startTiming(name: string): () => void {
    const startTime = performance.now();
    
    return () => {
      const duration = performance.now() - startTime;
      this.trackCustomMetric(name, duration);
    };
  }

  public destroy() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
  }
}

// Singleton instance
let performanceMonitor: PerformanceMonitor | null = null;

export const initPerformanceMonitoring = () => {
  if (typeof window === 'undefined') return null;
  
  if (!performanceMonitor) {
    performanceMonitor = new PerformanceMonitor();
  }
  
  return performanceMonitor;
};

export const getPerformanceMonitor = () => performanceMonitor;

// Utility hooks and functions
export const usePerformanceTimer = (name: string) => {
  if (typeof window === 'undefined') return () => {};
  
  const monitor = getPerformanceMonitor();
  if (!monitor) return () => {};
  
  return monitor.startTiming(name);
};

export const trackCustomEvent = (name: string, value: number, unit: string = 'ms') => {
  if (typeof window === 'undefined') return;
  
  const monitor = getPerformanceMonitor();
  if (monitor) {
    monitor.trackCustomMetric(name, value, unit);
  }
};

// Auto-initialize in browser
if (typeof window !== 'undefined') {
  // Wait for page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPerformanceMonitoring);
  } else {
    initPerformanceMonitoring();
  }
}