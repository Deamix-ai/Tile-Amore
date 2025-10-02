import React, { useState } from 'react';
import { BusinessDashboard } from './BusinessDashboard';
import { ABTestingManager } from './ABTestingManager';

type DashboardTab = 'overview' | 'abtesting' | 'funnel' | 'heatmap';

export default function AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | '90d'>('30d');

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'abtesting', label: 'A/B Testing', icon: '🧪' },
    { id: 'funnel', label: 'Funnels', icon: '📈' },
    { id: 'heatmap', label: 'Heatmaps', icon: '🔥' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          <nav className="-mb-px flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as DashboardTab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-7xl mx-auto">
        {activeTab === 'overview' && (
          <BusinessDashboard 
            timeRange={timeRange} 
            onTimeRangeChange={setTimeRange} 
          />
        )}
        
        {activeTab === 'abtesting' && (
          <ABTestingManager />
        )}
        
        {activeTab === 'funnel' && (
          <FunnelAnalysis timeRange={timeRange} />
        )}
        
        {activeTab === 'heatmap' && (
          <HeatmapAnalysis timeRange={timeRange} />
        )}
      </div>
    </div>
  );
}

// Placeholder components for additional tabs
function FunnelAnalysis({ timeRange }: { timeRange: string }) {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Conversion Funnel Analysis</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sample Order Funnel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Sample Order Funnel</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
              <span className="font-medium">Product View</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{width: '100%'}}></div>
                </div>
                <span className="text-sm font-medium">1,000 (100%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
              <span className="font-medium">Sample Request</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{width: '65%'}}></div>
                </div>
                <span className="text-sm font-medium">650 (65%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded">
              <span className="font-medium">Add to Cart</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-yellow-600 h-2 rounded-full" style={{width: '32%'}}></div>
                </div>
                <span className="text-sm font-medium">320 (32%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded">
              <span className="font-medium">Checkout</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-orange-600 h-2 rounded-full" style={{width: '18%'}}></div>
                </div>
                <span className="text-sm font-medium">180 (18%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded">
              <span className="font-medium">Order Complete</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{width: '15%'}}></div>
                </div>
                <span className="text-sm font-medium">150 (15%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Purchase Funnel */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Purchase Funnel</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
              <span className="font-medium">Product View</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{width: '100%'}}></div>
                </div>
                <span className="text-sm font-medium">5,000 (100%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
              <span className="font-medium">Add to Cart</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{width: '8%'}}></div>
                </div>
                <span className="text-sm font-medium">400 (8%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded">
              <span className="font-medium">Begin Checkout</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-yellow-600 h-2 rounded-full" style={{width: '6%'}}></div>
                </div>
                <span className="text-sm font-medium">300 (6%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded">
              <span className="font-medium">Payment Info</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-orange-600 h-2 rounded-full" style={{width: '4.5%'}}></div>
                </div>
                <span className="text-sm font-medium">225 (4.5%)</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded">
              <span className="font-medium">Purchase Complete</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{width: '3.2%'}}></div>
                </div>
                <span className="text-sm font-medium">160 (3.2%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Funnel Insights */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Biggest Drop-off</h3>
          <div className="text-3xl font-bold text-red-600 mb-1">Product View → Cart</div>
          <div className="text-sm text-gray-600">92% drop-off rate needs attention</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Best Conversion</h3>
          <div className="text-3xl font-bold text-green-600 mb-1">Payment → Purchase</div>
          <div className="text-sm text-gray-600">71.1% completion rate</div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Overall Rate</h3>
          <div className="text-3xl font-bold text-blue-600 mb-1">3.2%</div>
          <div className="text-sm text-gray-600">End-to-end conversion</div>
        </div>
      </div>
    </div>
  );
}

function HeatmapAnalysis({ timeRange }: { timeRange: string }) {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Heatmap Analysis</h1>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Page Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="font-medium text-gray-900 mb-2">Homepage</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Clicks</span>
                <span className="font-medium">2,345</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Scroll Depth</span>
                <span className="font-medium">65%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Time on Page</span>
                <span className="font-medium">2m 34s</span>
              </div>
            </div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="font-medium text-gray-900 mb-2">Product Pages</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Clicks</span>
                <span className="font-medium">1,876</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Scroll Depth</span>
                <span className="font-medium">78%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Time on Page</span>
                <span className="font-medium">3m 21s</span>
              </div>
            </div>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="font-medium text-gray-900 mb-2">Category Pages</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Clicks</span>
                <span className="font-medium">1,234</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Scroll Depth</span>
                <span className="font-medium">52%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Time on Page</span>
                <span className="font-medium">1m 45s</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Click Heatmap Insights */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Click Heatmap Insights</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">Low CTA Engagement</h3>
              <p className="text-sm text-gray-600">Primary CTA buttons receiving only 12% of total clicks</p>
            </div>
            <div className="text-2xl font-bold text-red-600">⚠️</div>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">High Image Engagement</h3>
              <p className="text-sm text-gray-600">Product images generating 34% of clicks</p>
            </div>
            <div className="text-2xl font-bold text-green-600">✅</div>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">Navigation Usage</h3>
              <p className="text-sm text-gray-600">Mobile menu used 23% more than desktop navigation</p>
            </div>
            <div className="text-2xl font-bold text-yellow-600">📱</div>
          </div>
        </div>
      </div>
    </div>
  );
}