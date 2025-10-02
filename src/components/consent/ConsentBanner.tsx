import React, { useState, useEffect } from 'react';

interface ConsentBannerProps {
  className?: string;
}

const ConsentBanner: React.FC<ConsentBannerProps> = ({ className = '' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [preferences, setPreferences] = useState({
    necessary: true,
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    // Check if user has already made a consent choice
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  const acceptAll = () => {
    const consent = {
      necessary: true,
      analytics: true,
      marketing: true,
      timestamp: Date.now(),
    };
    localStorage.setItem('cookie-consent', JSON.stringify(consent));
    setIsVisible(false);
    
    // Initialize GA4 if analytics accepted
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        analytics_storage: 'granted',
        ad_storage: 'granted',
      });
    }
  };

  const acceptNecessary = () => {
    const consent = {
      necessary: true,
      analytics: false,
      marketing: false,
      timestamp: Date.now(),
    };
    localStorage.setItem('cookie-consent', JSON.stringify(consent));
    setIsVisible(false);
  };

  const savePreferences = () => {
    const consent = {
      ...preferences,
      timestamp: Date.now(),
    };
    localStorage.setItem('cookie-consent', JSON.stringify(consent));
    setIsVisible(false);
    
    // Update GA4 consent
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        analytics_storage: preferences.analytics ? 'granted' : 'denied',
        ad_storage: preferences.marketing ? 'granted' : 'denied',
      });
    }
  };

  if (!isVisible) return null;

  return (
    <div className={`fixed bottom-0 left-0 right-0 bg-white border-t border-border shadow-lg z-50 ${className}`}>
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold mb-2">Cookie Preferences</h3>
            <p className="text-text-secondary text-sm leading-relaxed">
              We use cookies to enhance your browsing experience, provide personalised content, 
              and analyse our traffic. By clicking "Accept All", you consent to our use of cookies. 
              You can manage your preferences or learn more in our{' '}
              <a href="/privacy" className="text-accent hover:text-accent-hover underline">
                Privacy Policy
              </a>.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <button
              onClick={acceptNecessary}
              className="bg-surface border border-border text-text hover:bg-surface-secondary hover:border-accent font-semibold h-10 px-4 py-2 text-sm rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Necessary Only
            </button>
            <button
              onClick={() => setIsVisible(false)}
              className="bg-surface border border-border text-text hover:bg-surface-secondary hover:border-accent font-semibold h-10 px-4 py-2 text-sm rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Manage Preferences
            </button>
            <button
              onClick={acceptAll}
              className="bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md font-semibold h-10 px-6 py-2 text-sm rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Accept All
            </button>
          </div>
        </div>
        
        {/* Detailed Preferences (could be expanded) */}
        <div className="mt-4 pt-4 border-t border-border hidden" id="cookie-details">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferences.necessary}
                  disabled
                  className="mr-2"
                />
                <span className="font-medium">Necessary Cookies</span>
              </label>
              <p className="text-text-secondary text-xs mt-1">
                Required for basic site functionality
              </p>
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferences.analytics}
                  onChange={(e) => setPreferences(prev => ({ ...prev, analytics: e.target.checked }))}
                  className="mr-2"
                />
                <span className="font-medium">Analytics Cookies</span>
              </label>
              <p className="text-text-secondary text-xs mt-1">
                Help us understand how visitors interact with our website
              </p>
            </div>
            
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferences.marketing}
                  onChange={(e) => setPreferences(prev => ({ ...prev, marketing: e.target.checked }))}
                  className="mr-2"
                />
                <span className="font-medium">Marketing Cookies</span>
              </label>
              <p className="text-text-secondary text-xs mt-1">
                Used to deliver relevant advertisements
              </p>
            </div>
          </div>
          
          <div className="mt-4 text-center">
            <button
              onClick={savePreferences}
              className="px-6 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConsentBanner;