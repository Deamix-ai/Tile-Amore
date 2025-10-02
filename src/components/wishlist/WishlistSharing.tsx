import { useState, useEffect } from 'react';
import { shareWishlist, generateShareableUrl, saveAsCollection, getSavedCollections, exportWishlist } from '../../lib/wishlist.js';

interface WishlistSharingProps {
  className?: string;
}

export default function WishlistSharing({ className = '' }: WishlistSharingProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareMethod, setShareMethod] = useState<'native' | 'email' | 'link'>('native');
  const [showCollectionSave, setShowCollectionSave] = useState(false);
  const [collectionName, setCollectionName] = useState('');
  const [savedCollections, setSavedCollections] = useState<any[]>([]);
  const [shareSuccess, setShareSuccess] = useState<string | null>(null);
  const [wishlistData, setWishlistData] = useState<any>(null);

  useEffect(() => {
    // Load wishlist data and collections
    const data = exportWishlist();
    setWishlistData(data);
    setSavedCollections(getSavedCollections());
  }, [isOpen]);

  const handleShare = async (method: 'native' | 'email' | 'link') => {
    if (!wishlistData || wishlistData.totalItems === 0) return;

    setIsSharing(true);
    setShareSuccess(null);

    try {
      const success = await shareWishlist(method);
      if (success) {
        let message = 'Shared successfully!';
        switch (method) {
          case 'email':
            message = 'Email app opened!';
            break;
          case 'link':
            message = 'Link copied to clipboard!';
            break;
          default:
            message = 'Shared successfully!';
        }
        setShareSuccess(message);
        setTimeout(() => setShareSuccess(null), 3000);
      }
    } catch (error: any) {
      console.error('Share failed:', error);
      setShareSuccess(`Failed to share: ${error.message}`);
      setTimeout(() => setShareSuccess(null), 3000);
    } finally {
      setIsSharing(false);
    }
  };

  const handleSaveCollection = () => {
    if (!collectionName.trim()) return;

    try {
      saveAsCollection(collectionName.trim());
      setCollectionName('');
      setShowCollectionSave(false);
      setSavedCollections(getSavedCollections());
      setShareSuccess('Collection saved!');
      setTimeout(() => setShareSuccess(null), 3000);
    } catch (error) {
      console.error('Failed to save collection:', error);
      setShareSuccess('Failed to save collection');
      setTimeout(() => setShareSuccess(null), 3000);
    }
  };

  const handleSocialShare = (platform: 'facebook' | 'twitter' | 'pinterest' | 'whatsapp') => {
    if (!wishlistData || wishlistData.totalItems === 0) return;

    const shareUrl = generateShareableUrl();
    const text = `Check out my tile wishlist featuring ${wishlistData.totalItems} beautiful tiles from Tile Amore!`;
    
    let socialUrl = '';
    
    switch (platform) {
      case 'facebook':
        socialUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(text)}`;
        break;
      case 'twitter':
        socialUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'pinterest':
        socialUrl = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&description=${encodeURIComponent(text)}`;
        break;
      case 'whatsapp':
        socialUrl = `https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`;
        break;
    }
    
    if (socialUrl) {
      window.open(socialUrl, '_blank', 'width=600,height=400');
    }
  };

  if (!wishlistData || wishlistData.totalItems === 0) {
    return null;
  }

  return (
    <div className={`relative ${className}`}>
      {/* Share Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors font-medium"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
        </svg>
        Share Wishlist
      </button>

      {/* Share Panel */}
      {isOpen && (
        <>
          <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Share Your Wishlist</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Wishlist Summary */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Items:</span>
                <span className="font-medium">{wishlistData.totalItems}</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-gray-600">Total Value:</span>
                <span className="font-medium text-accent">£{wishlistData.totalValue.toFixed(2)}</span>
              </div>
            </div>

            {/* Share Methods */}
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-3">Quick Share</h4>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleShare('native')}
                    disabled={isSharing}
                    className="flex flex-col items-center gap-1 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                  >
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <span className="text-xs font-medium">Share</span>
                  </button>
                  
                  <button
                    onClick={() => handleShare('email')}
                    disabled={isSharing}
                    className="flex flex-col items-center gap-1 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                  >
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 7.89a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <span className="text-xs font-medium">Email</span>
                  </button>
                  
                  <button
                    onClick={() => handleShare('link')}
                    disabled={isSharing}
                    className="flex flex-col items-center gap-1 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                  >
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span className="text-xs font-medium">Copy</span>
                  </button>
                </div>
              </div>

              {/* Social Media */}
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-3">Social Media</h4>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={() => handleSocialShare('facebook')}
                    className="flex flex-col items-center gap-1 p-2 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">f</span>
                    </div>
                    <span className="text-xs">Facebook</span>
                  </button>
                  
                  <button
                    onClick={() => handleSocialShare('twitter')}
                    className="flex flex-col items-center gap-1 p-2 bg-sky-50 rounded-lg hover:bg-sky-100 transition-colors"
                  >
                    <div className="w-6 h-6 bg-sky-500 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">𝕏</span>
                    </div>
                    <span className="text-xs">Twitter</span>
                  </button>
                  
                  <button
                    onClick={() => handleSocialShare('pinterest')}
                    className="flex flex-col items-center gap-1 p-2 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <div className="w-6 h-6 bg-red-600 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">P</span>
                    </div>
                    <span className="text-xs">Pinterest</span>
                  </button>
                  
                  <button
                    onClick={() => handleSocialShare('whatsapp')}
                    className="flex flex-col items-center gap-1 p-2 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <div className="w-6 h-6 bg-green-600 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">W</span>
                    </div>
                    <span className="text-xs">WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Save as Collection */}
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-3">Save Collection</h4>
                {!showCollectionSave ? (
                  <button
                    onClick={() => setShowCollectionSave(true)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    Save as Named Collection
                  </button>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Collection name..."
                      value={collectionName}
                      onChange={(e) => setCollectionName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-accent text-sm"
                      onKeyPress={(e) => e.key === 'Enter' && handleSaveCollection()}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveCollection}
                        disabled={!collectionName.trim()}
                        className="flex-1 px-3 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 text-sm"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setShowCollectionSave(false);
                          setCollectionName('');
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Saved Collections */}
              {savedCollections.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Saved Collections</h4>
                  <div className="text-xs text-gray-500 mb-3">
                    You have {savedCollections.length} saved collection{savedCollections.length !== 1 ? 's' : ''}
                  </div>
                </div>
              )}
            </div>

            {/* Success/Error Message */}
            {shareSuccess && (
              <div className={`mt-4 p-3 rounded-lg text-sm ${
                shareSuccess.includes('Failed') 
                  ? 'bg-red-100 text-red-800' 
                  : 'bg-green-100 text-green-800'
              }`}>
                {shareSuccess}
              </div>
            )}

            {/* Loading State */}
            {isSharing && (
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-600">
                <div className="animate-spin w-4 h-4 border-2 border-accent border-t-transparent rounded-full"></div>
                Sharing...
              </div>
            )}
          </div>

          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
        </>
      )}
    </div>
  );
}