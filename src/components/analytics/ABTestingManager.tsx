import React, { useState, useEffect } from 'react';
import type { ABTest, ABTestVariant } from '../../lib/analytics';

interface ABTestingManagerProps {
  onTestCreate?: (test: ABTest) => void;
  onTestUpdate?: (testId: string, updates: Partial<ABTest>) => void;
}

interface TestFormData {
  name: string;
  description: string;
  hypothesis: string;
  successCriteria: string;
  targetAudience: number;
  variants: Array<{
    name: string;
    weight: number;
    changes: Record<string, any>;
  }>;
  metrics: string[];
}

const defaultFormData: TestFormData = {
  name: '',
  description: '',
  hypothesis: '',
  successCriteria: '',
  targetAudience: 100,
  variants: [
    { name: 'Control', weight: 50, changes: {} },
    { name: 'Variant A', weight: 50, changes: {} }
  ],
  metrics: ['conversion_rate', 'revenue_per_visitor']
};

export const ABTestingManager: React.FC<ABTestingManagerProps> = ({
  onTestCreate,
  onTestUpdate
}) => {
  const [activeTests, setActiveTests] = useState<ABTest[]>([]);
  const [formData, setFormData] = useState<TestFormData>(defaultFormData);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveTests();
  }, []);

  const fetchActiveTests = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/analytics/ab-tests');
      const tests = await response.json();
      setActiveTests(tests);
    } catch (error) {
      console.error('Failed to fetch A/B tests:', error);
      // Set error state instead of using mock data
      setError('Failed to load A/B testing data. Please check your analytics configuration and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newTest: ABTest = {
      id: `test-${Date.now()}`,
      name: formData.name,
      description: formData.description,
      hypothesis: formData.hypothesis,
      successCriteria: formData.successCriteria,
      metrics: formData.metrics,
      status: 'draft',
      startDate: new Date(),
      targetAudience: {
        percentage: formData.targetAudience
      },
      variants: formData.variants.map((v, i) => ({
        id: `variant-${i}`,
        ...v
      }))
    };

    try {
      const response = await fetch('/api/analytics/ab-tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTest)
      });

      if (response.ok) {
        setActiveTests([...activeTests, newTest]);
        setFormData(defaultFormData);
        setShowCreateForm(false);
        onTestCreate?.(newTest);
      }
    } catch (error) {
      console.error('Failed to create A/B test:', error);
    }
  };

  const handleStatusChange = async (testId: string, newStatus: ABTest['status']) => {
    try {
      const response = await fetch(`/api/analytics/ab-tests/${testId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        setActiveTests(tests => 
          tests.map(test => 
            test.id === testId ? { ...test, status: newStatus } : test
          )
        );
        onTestUpdate?.(testId, { status: newStatus });
      }
    } catch (error) {
      console.error('Failed to update test status:', error);
    }
  };

  const addVariant = () => {
    setFormData({
      ...formData,
      variants: [
        ...formData.variants,
        { name: `Variant ${String.fromCharCode(65 + formData.variants.length - 1)}`, weight: 0, changes: {} }
      ]
    });
  };

  const removeVariant = (index: number) => {
    if (formData.variants.length > 2) {
      setFormData({
        ...formData,
        variants: formData.variants.filter((_, i) => i !== index)
      });
    }
  };

  const updateVariant = (index: number, field: string, value: any) => {
    setFormData({
      ...formData,
      variants: formData.variants.map((variant, i) => 
        i === index ? { ...variant, [field]: value } : variant
      )
    });
  };

  const getStatusColor = (status: ABTest['status']) => {
    switch (status) {
      case 'running': return 'bg-green-100 text-green-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateDaysRunning = (startDate: Date) => {
    const now = new Date();
    const diff = now.getTime() - startDate.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <div className="text-red-600 mb-2">
            <svg className="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.232 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-red-800 mb-2">A/B Testing Data Unavailable</h3>
          <p className="text-red-700 mb-4">{error}</p>
          <button
            onClick={() => {
              setError(null);
              setLoading(true);
              fetchActiveTests();
            }}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">A/B Testing Manager</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          Create New Test
        </button>
      </div>

      {/* Active Tests */}
      <div className="space-y-6">
        {activeTests.map((test) => (
          <div key={test.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{test.name}</h3>
                <p className="text-gray-600 mt-1">{test.description}</p>
              </div>
              <div className="flex items-center space-x-3">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(test.status)}`}>
                  {test.status.charAt(0).toUpperCase() + test.status.slice(1)}
                </span>
                <select
                  value={test.status}
                  onChange={(e) => handleStatusChange(test.id, e.target.value as ABTest['status'])}
                  className="text-sm border border-gray-300 rounded-md px-2 py-1"
                >
                  <option value="draft">Draft</option>
                  <option value="running">Running</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            {/* Test Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <div className="text-sm text-gray-600">Duration</div>
                <div className="font-medium">
                  {calculateDaysRunning(test.startDate)} days running
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Target Audience</div>
                <div className="font-medium">{test.targetAudience?.percentage || 100}% of users</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Variants</div>
                <div className="font-medium">{test.variants.length} variants</div>
              </div>
            </div>

            {/* Variants */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              {test.variants.map((variant) => (
                <div key={variant.id} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-gray-900">{variant.name}</h4>
                    <span className="text-sm text-gray-600">{variant.weight}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${variant.weight}%` }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-600">
                    {Object.keys(variant.changes).length} changes
                  </div>
                </div>
              ))}
            </div>

            {/* Hypothesis */}
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-sm font-medium text-blue-900 mb-1">Hypothesis</div>
              <div className="text-sm text-blue-800">{test.hypothesis}</div>
              <div className="text-sm font-medium text-blue-900 mt-2 mb-1">Success Criteria</div>
              <div className="text-sm text-blue-800">{test.successCriteria}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Test Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Create A/B Test</h2>
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleCreateTest} className="space-y-6">
                {/* Basic Info */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Test Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 h-20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Hypothesis
                  </label>
                  <textarea
                    value={formData.hypothesis}
                    onChange={(e) => setFormData({ ...formData, hypothesis: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 h-20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Success Criteria
                  </label>
                  <textarea
                    value={formData.successCriteria}
                    onChange={(e) => setFormData({ ...formData, successCriteria: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 h-20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Target Audience (% of users)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: parseInt(e.target.value) })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>

                {/* Variants */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium text-gray-900">Variants</h3>
                    <button
                      type="button"
                      onClick={addVariant}
                      className="text-blue-600 hover:text-blue-700 text-sm"
                    >
                      + Add Variant
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {formData.variants.map((variant, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-medium text-gray-900">Variant {index + 1}</h4>
                          {formData.variants.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeVariant(index)}
                              className="text-red-600 hover:text-red-700 text-sm"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Name
                            </label>
                            <input
                              type="text"
                              value={variant.name}
                              onChange={(e) => updateVariant(index, 'name', e.target.value)}
                              className="w-full border border-gray-300 rounded-md px-3 py-2"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Weight (%)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={variant.weight}
                              onChange={(e) => updateVariant(index, 'weight', parseInt(e.target.value))}
                              className="w-full border border-gray-300 rounded-md px-3 py-2"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Create Test
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};