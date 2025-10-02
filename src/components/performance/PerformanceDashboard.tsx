import React, { useState, useEffect } from 'react';
import { getPerformanceMonitor, trackCustomEvent } from '../../lib/performance';

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  threshold: { good: number; poor: number };
}

export function PerformanceDashboard() {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only show in development or for admin users
    const showDashboard = process.env.NODE_ENV === 'development' || 
                         localStorage.getItem('show-performance-dashboard') === 'true';
    
    if (!showDashboard) return;

    const updateMetrics = () => {
      const monitor = getPerformanceMonitor();
      if (!monitor) return;
      const currentMetrics = monitor.getMetrics();
      const metricsArray: PerformanceMetric[] = [];

      // Convert metrics object to array
      Object.entries(currentMetrics).forEach(([name, value]) => {
        if (value !== undefined) {
          const upperName = name.toUpperCase();
          metricsArray.push({
            name: upperName,
            value,
            rating: getRatingFromValue(upperName, value),
            threshold: getThreshold(upperName)
          });
        }
      });

      setMetrics(metricsArray);
    };

    // Update metrics every 5 seconds
    const interval = setInterval(updateMetrics, 5000);
    updateMetrics(); // Initial load

    return () => clearInterval(interval);
  }, []);

  const getRatingFromValue = (metricName: string, value: number): 'good' | 'needs-improvement' | 'poor' => {
    const threshold = getThreshold(metricName);
    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
  };

  const getThreshold = (metricName: string) => {
    const thresholds: Record<string, { good: number; poor: number }> = {
      'LCP': { good: 2500, poor: 4000 },
      'FID': { good: 100, poor: 300 },
      'CLS': { good: 0.1, poor: 0.25 },
      'FCP': { good: 1800, poor: 3000 },
      'TTFB': { good: 800, poor: 1800 },
      'INP': { good: 200, poor: 500 }
    };
    return thresholds[metricName] || { good: 0, poor: 0 };
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good': return 'text-green-600 bg-green-50';
      case 'needs-improvement': return 'text-yellow-600 bg-yellow-50';
      case 'poor': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getRatingIcon = (rating: string) => {
    switch (rating) {
      case 'good': return '✅';
      case 'needs-improvement': return '⚠️';
      case 'poor': return '❌';
      default: return '📊';
    }
  };

  if (metrics.length === 0) return null;

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="fixed bottom-4 right-4 z-50 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-colors"
        title="Performance Dashboard"
      >
        📊
      </button>

      {/* Dashboard Panel */}
      {isVisible && (
        <div className="fixed bottom-20 right-4 z-50 bg-white border border-gray-200 rounded-lg shadow-xl p-4 w-80 max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Performance Metrics</h3>
            <button
              onClick={() => setIsVisible(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3">
            {metrics.map((metric) => (
              <div
                key={metric.name}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">{getRatingIcon(metric.rating)}</span>
                  <div>
                    <div className="font-medium text-gray-900">{metric.name}</div>
                    <div className="text-sm text-gray-500">
                      {metric.name === 'CLS' 
                        ? metric.value.toFixed(3)
                        : `${Math.round(metric.value)}ms`
                      }
                    </div>
                  </div>
                </div>
                
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${getRatingColor(metric.rating)}`}
                >
                  {metric.rating.replace('-', ' ')}
                </span>
              </div>
            ))}
          </div>

          {/* Performance Tips */}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Tips</h4>
            <div className="text-xs text-gray-600 space-y-1">
              <div>• LCP: Optimize hero images and above-fold content</div>
              <div>• CLS: Set dimensions for images and ads</div>
              <div>• FID: Reduce JavaScript execution time</div>
              <div>• TTFB: Optimize server response time</div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 flex justify-between">
            <button
              onClick={() => {
                // Clear performance data
                localStorage.removeItem('performance-metrics');
                setMetrics([]);
              }}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Clear Data
            </button>
            
            <button
              onClick={() => {
                // Report custom metric
                trackCustomEvent('dashboard_viewed', Date.now(), 'timestamp');
              }}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Report View
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// Performance alert component
interface PerformanceAlertProps {
  threshold?: {
    lcp?: number;
    cls?: number;
    fid?: number;
  };
}

export function PerformanceAlert({ 
  threshold = { lcp: 4000, cls: 0.25, fid: 300 } 
}: PerformanceAlertProps) {
  const [alerts, setAlerts] = useState<string[]>([]);

  useEffect(() => {
    const checkPerformance = () => {
      const monitor = getPerformanceMonitor();
      if (!monitor) return;
      const metrics = monitor.getMetrics();
      const newAlerts: string[] = [];

      // Check LCP
      if (metrics.lcp && metrics.lcp > threshold.lcp!) {
        newAlerts.push(`LCP is slow: ${Math.round(metrics.lcp)}ms (target: <${threshold.lcp}ms)`);
      }

      // Check CLS
      if (metrics.cls && metrics.cls > threshold.cls!) {
        newAlerts.push(`CLS is high: ${metrics.cls.toFixed(3)} (target: <${threshold.cls})`);
      }

      // Check FID
      if (metrics.fid && metrics.fid > threshold.fid!) {
        newAlerts.push(`FID is slow: ${Math.round(metrics.fid)}ms (target: <${threshold.fid}ms)`);
      }

      setAlerts(newAlerts);
    };

    const interval = setInterval(checkPerformance, 10000); // Check every 10 seconds
    checkPerformance(); // Initial check

    return () => clearInterval(interval);
  }, [threshold]);

  if (process.env.NODE_ENV === 'production' || alerts.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm">
      {alerts.map((alert, index) => (
        <div
          key={index}
          className="mb-2 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg shadow-lg"
        >
          <div className="flex items-center gap-2">
            <span className="text-red-500">⚠️</span>
            <div className="text-sm">{alert}</div>
            <button
              onClick={() => {
                setAlerts(alerts.filter((_, i) => i !== index));
              }}
              className="ml-auto text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// Performance monitoring wrapper
export function PerformanceProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Initialize performance monitoring
    if (typeof window !== 'undefined') {
      // Enable performance dashboard in development
      if (process.env.NODE_ENV === 'development') {
        localStorage.setItem('show-performance-dashboard', 'true');
      }

      // Report page load performance
      window.addEventListener('load', () => {
        setTimeout(() => {
          const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
          
          if (navigation) {
            trackCustomEvent('page_load_time', navigation.loadEventEnd - navigation.fetchStart);
            trackCustomEvent('dom_content_loaded', navigation.domContentLoadedEventEnd - navigation.fetchStart);
          }
        }, 0);
      });
    }
  }, []);

  return (
    <>
      {children}
      <PerformanceDashboard />
      <PerformanceAlert />
    </>
  );
}