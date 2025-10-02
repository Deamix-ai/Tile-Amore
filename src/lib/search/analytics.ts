import type { TileProduct, SearchFacets } from '../types';

interface SearchEvent {
  query: string;
  filters: SearchFacets;
  resultsCount: number;
  timestamp: number;
  sessionId: string;
}

interface SearchAnalytics {
  searches: SearchEvent[];
  popularQueries: Map<string, number>;
  noResultsQueries: string[];
  filterUsage: Map<string, number>;
  clickThroughRates: Map<string, { views: number; clicks: number }>;
}

class SearchAnalyticsTracker {
  private analytics: SearchAnalytics;
  private sessionId: string;
  private readonly STORAGE_KEY = 'tileamore_search_analytics';
  private readonly MAX_STORED_SEARCHES = 1000;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.analytics = this.loadAnalytics();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private loadAnalytics(): SearchAnalytics {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        return {
          searches: data.searches || [],
          popularQueries: new Map(data.popularQueries || []),
          noResultsQueries: data.noResultsQueries || [],
          filterUsage: new Map(data.filterUsage || []),
          clickThroughRates: new Map(data.clickThroughRates || [])
        };
      }
    } catch (error) {
      console.warn('Failed to load search analytics:', error);
    }

    return {
      searches: [],
      popularQueries: new Map(),
      noResultsQueries: [],
      filterUsage: new Map(),
      clickThroughRates: new Map()
    };
  }

  private saveAnalytics(): void {
    try {
      const data = {
        searches: this.analytics.searches.slice(-this.MAX_STORED_SEARCHES),
        popularQueries: Array.from(this.analytics.popularQueries.entries()),
        noResultsQueries: this.analytics.noResultsQueries.slice(-100),
        filterUsage: Array.from(this.analytics.filterUsage.entries()),
        clickThroughRates: Array.from(this.analytics.clickThroughRates.entries())
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn('Failed to save search analytics:', error);
    }
  }

  /**
   * Track a search event
   */
  trackSearch(query: string, filters: SearchFacets, resultsCount: number): void {
    const searchEvent: SearchEvent = {
      query: query.trim().toLowerCase(),
      filters,
      resultsCount,
      timestamp: Date.now(),
      sessionId: this.sessionId
    };

    // Add to searches history
    this.analytics.searches.push(searchEvent);

    // Update popular queries
    if (query.trim()) {
      const normalizedQuery = query.trim().toLowerCase();
      this.analytics.popularQueries.set(
        normalizedQuery,
        (this.analytics.popularQueries.get(normalizedQuery) || 0) + 1
      );

      // Track no results queries
      if (resultsCount === 0) {
        this.analytics.noResultsQueries.push(normalizedQuery);
      }

      // Initialize click-through tracking
      if (!this.analytics.clickThroughRates.has(normalizedQuery)) {
        this.analytics.clickThroughRates.set(normalizedQuery, { views: 0, clicks: 0 });
      }
      const ctr = this.analytics.clickThroughRates.get(normalizedQuery)!;
      ctr.views += 1;
    }

    // Track filter usage
    Object.entries(filters).forEach(([filterType, values]) => {
      if (values && values.length > 0) {
        values.forEach(value => {
          const filterKey = `${filterType}:${value}`;
          this.analytics.filterUsage.set(
            filterKey,
            (this.analytics.filterUsage.get(filterKey) || 0) + 1
          );
        });
      }
    });

    this.saveAnalytics();

    // Send to analytics service if available
    this.sendToAnalyticsService('search', {
      query: searchEvent.query,
      filters: searchEvent.filters,
      results_count: resultsCount,
      session_id: this.sessionId
    });
  }

  /**
   * Track a product click from search results
   */
  trackProductClick(query: string, product: TileProduct, position: number): void {
    if (query.trim()) {
      const normalizedQuery = query.trim().toLowerCase();
      const ctr = this.analytics.clickThroughRates.get(normalizedQuery);
      if (ctr) {
        ctr.clicks += 1;
      }
    }

    this.saveAnalytics();

    // Send to analytics service
    this.sendToAnalyticsService('product_click_from_search', {
      query: query.trim().toLowerCase(),
      product_id: product.id,
      product_title: product.title,
      position,
      session_id: this.sessionId
    });
  }

  /**
   * Track filter interaction
   */
  trackFilterInteraction(filterType: string, filterValue: string, action: 'add' | 'remove'): void {
    const filterKey = `${filterType}:${filterValue}`;
    
    if (action === 'add') {
      this.analytics.filterUsage.set(
        filterKey,
        (this.analytics.filterUsage.get(filterKey) || 0) + 1
      );
    }

    this.saveAnalytics();

    // Send to analytics service
    this.sendToAnalyticsService('filter_interaction', {
      filter_type: filterType,
      filter_value: filterValue,
      action,
      session_id: this.sessionId
    });
  }

  /**
   * Get popular search queries
   */
  getPopularQueries(limit: number = 10): Array<{ query: string; count: number }> {
    return Array.from(this.analytics.popularQueries.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([query, count]) => ({ query, count }));
  }

  /**
   * Get queries with no results
   */
  getNoResultsQueries(limit: number = 10): string[] {
    const counts = new Map<string, number>();
    this.analytics.noResultsQueries.forEach(query => {
      counts.set(query, (counts.get(query) || 0) + 1);
    });

    return Array.from(counts.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([query]) => query);
  }

  /**
   * Get most used filters
   */
  getMostUsedFilters(limit: number = 10): Array<{ filter: string; count: number }> {
    return Array.from(this.analytics.filterUsage.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([filter, count]) => ({ filter, count }));
  }

  /**
   * Get click-through rates for queries
   */
  getClickThroughRates(): Array<{ query: string; ctr: number; views: number; clicks: number }> {
    return Array.from(this.analytics.clickThroughRates.entries())
      .map(([query, data]) => ({
        query,
        ctr: data.views > 0 ? (data.clicks / data.views) * 100 : 0,
        views: data.views,
        clicks: data.clicks
      }))
      .sort((a, b) => b.views - a.views);
  }

  /**
   * Get search trends over time
   */
  getSearchTrends(days: number = 7): Array<{ date: string; searches: number; uniqueQueries: number }> {
    const now = Date.now();
    const msPerDay = 24 * 60 * 60 * 1000;
    const trends: Array<{ date: string; searches: number; uniqueQueries: number }> = [];

    for (let i = days - 1; i >= 0; i--) {
      const dayStart = now - (i * msPerDay);
      const dayEnd = dayStart + msPerDay;
      
      const daySearches = this.analytics.searches.filter(
        search => search.timestamp >= dayStart && search.timestamp < dayEnd
      );

      const uniqueQueries = new Set(daySearches.map(s => s.query)).size;

      trends.push({
        date: new Date(dayStart).toISOString().split('T')[0],
        searches: daySearches.length,
        uniqueQueries
      });
    }

    return trends;
  }

  /**
   * Generate search suggestions based on analytics
   */
  generateSuggestions(currentQuery: string): string[] {
    const lowerQuery = currentQuery.toLowerCase();
    const suggestions = new Set<string>();

    // Get popular queries that start with or contain the current query
    this.analytics.popularQueries.forEach((count, query) => {
      if (query.includes(lowerQuery) && query !== lowerQuery) {
        suggestions.add(query);
      }
    });

    // Add common search patterns
    const commonPatterns = [
      `${currentQuery} tiles`,
      `${currentQuery} bathroom`,
      `${currentQuery} kitchen`,
      `${currentQuery} flooring`,
      `${currentQuery} wall`,
      `${currentQuery} floor`
    ];

    commonPatterns.forEach(pattern => {
      if (pattern.length > currentQuery.length + 2) {
        suggestions.add(pattern);
      }
    });

    return Array.from(suggestions).slice(0, 5);
  }

  /**
   * Send data to external analytics service
   */
  private sendToAnalyticsService(event: string, data: any): void {
    // This would typically send to Google Analytics, Mixpanel, etc.
    if (typeof (globalThis as any).gtag !== 'undefined') {
      (globalThis as any).gtag('event', event, data);
    }

    // Could also send to your own analytics API
    if ((window as any).analytics && typeof (window as any).analytics.track === 'function') {
      (window as any).analytics.track(event, data);
    }

    // For demo purposes, just log to console
    console.log(`Analytics Event: ${event}`, data);
  }

  /**
   * Export analytics data for reporting
   */
  exportAnalytics() {
    return {
      summary: {
        totalSearches: this.analytics.searches.length,
        uniqueQueries: this.analytics.popularQueries.size,
        averageResultsPerSearch: this.analytics.searches.length > 0 
          ? this.analytics.searches.reduce((sum, s) => sum + s.resultsCount, 0) / this.analytics.searches.length 
          : 0,
        noResultsRate: this.analytics.searches.length > 0
          ? (this.analytics.searches.filter(s => s.resultsCount === 0).length / this.analytics.searches.length) * 100
          : 0
      },
      popularQueries: this.getPopularQueries(20),
      noResultsQueries: this.getNoResultsQueries(20),
      mostUsedFilters: this.getMostUsedFilters(20),
      clickThroughRates: this.getClickThroughRates(),
      searchTrends: this.getSearchTrends(30)
    };
  }

  /**
   * Clear all analytics data
   */
  clearAnalytics(): void {
    this.analytics = {
      searches: [],
      popularQueries: new Map(),
      noResultsQueries: [],
      filterUsage: new Map(),
      clickThroughRates: new Map()
    };
    localStorage.removeItem(this.STORAGE_KEY);
  }
}

// Create a singleton instance
export const searchAnalytics = new SearchAnalyticsTracker();