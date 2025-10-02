// PWA utilities for offline functionality and app-like features

export class PWAManager {
  private static instance: PWAManager;
  private swRegistration: ServiceWorkerRegistration | null = null;
  private deferredPrompt: any = null;
  private isOnline: boolean = navigator.onLine;

  static getInstance(): PWAManager {
    if (!PWAManager.instance) {
      PWAManager.instance = new PWAManager();
    }
    return PWAManager.instance;
  }

  constructor() {
    this.init();
  }

  private init() {
    // Register service worker
    this.registerServiceWorker();

    // Listen for online/offline events
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.onConnectionChange(true);
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.onConnectionChange(false);
    });

    // Listen for app install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.showInstallPrompt();
    });

    // Listen for app install completion
    window.addEventListener('appinstalled', () => {
      this.onAppInstalled();
    });
  }

  private async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        this.swRegistration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });

        console.log('Service Worker registered successfully');

        // Listen for service worker updates
        this.swRegistration.addEventListener('updatefound', () => {
          const newWorker = this.swRegistration!.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                this.showUpdatePrompt();
              }
            });
          }
        });

        // Request notification permission
        if ('Notification' in window && 'serviceWorker' in navigator) {
          this.requestNotificationPermission();
        }

      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }
  }

  private onConnectionChange(isOnline: boolean) {
    const event = new CustomEvent('connectionchange', { 
      detail: { isOnline } 
    });
    window.dispatchEvent(event);

    // Show connection status to user
    this.showConnectionStatus(isOnline);

    // Sync data when coming back online
    if (isOnline && this.swRegistration) {
      this.syncOfflineData();
    }
  }

  private showConnectionStatus(isOnline: boolean) {
    const existingToast = document.getElementById('connection-toast');
    if (existingToast) {
      existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.id = 'connection-toast';
    toast.className = `
      fixed top-4 right-4 px-4 py-2 rounded-lg shadow-lg z-50 transition-all duration-300
      ${isOnline 
        ? 'bg-green-100 text-green-800 border border-green-200' 
        : 'bg-red-100 text-red-800 border border-red-200'
      }
    `;
    toast.innerHTML = `
      <div class="flex items-center space-x-2">
        <div class="w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}"></div>
        <span class="text-sm font-medium">
          ${isOnline ? 'Back online' : 'You\'re offline'}
        </span>
      </div>
    `;

    document.body.appendChild(toast);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  private showInstallPrompt() {
    // Create install prompt UI
    const installBanner = document.createElement('div');
    installBanner.id = 'install-banner';
    installBanner.className = `
      fixed bottom-4 left-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50
      transform transition-transform duration-300 translate-y-full
    `;
    installBanner.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <h3 class="font-semibold">Install Tile Amore</h3>
          <p class="text-sm opacity-90">Get the app for a better experience</p>
        </div>
        <div class="flex space-x-2">
          <button id="install-btn" class="bg-white text-blue-600 px-4 py-2 rounded text-sm font-medium hover:bg-blue-50">
            Install
          </button>
          <button id="dismiss-install" class="text-white hover:text-blue-200">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
            </svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(installBanner);

    // Animate in
    setTimeout(() => {
      installBanner.style.transform = 'translateY(0)';
    }, 100);

    // Handle install button click
    document.getElementById('install-btn')?.addEventListener('click', () => {
      this.installApp();
      installBanner.remove();
    });

    // Handle dismiss button click
    document.getElementById('dismiss-install')?.addEventListener('click', () => {
      installBanner.remove();
      localStorage.setItem('installPromptDismissed', Date.now().toString());
    });
  }

  private showUpdatePrompt() {
    const updateBanner = document.createElement('div');
    updateBanner.className = `
      fixed top-4 left-4 right-4 bg-amber-600 text-white p-4 rounded-lg shadow-lg z-50
    `;
    updateBanner.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <h3 class="font-semibold">Update Available</h3>
          <p class="text-sm opacity-90">A new version of the app is ready</p>
        </div>
        <button id="update-btn" class="bg-white text-amber-600 px-4 py-2 rounded text-sm font-medium hover:bg-amber-50">
          Update
        </button>
      </div>
    `;

    document.body.appendChild(updateBanner);

    document.getElementById('update-btn')?.addEventListener('click', () => {
      this.updateApp();
      updateBanner.remove();
    });
  }

  private async installApp() {
    if (this.deferredPrompt) {
      this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
      } else {
        console.log('User dismissed the install prompt');
      }
      
      this.deferredPrompt = null;
    }
  }

  private updateApp() {
    if (this.swRegistration && this.swRegistration.waiting) {
      this.swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  }

  private onAppInstalled() {
    console.log('PWA was installed');
    localStorage.setItem('pwaInstalled', 'true');
    
    // Hide any install prompts
    const installBanner = document.getElementById('install-banner');
    if (installBanner) {
      installBanner.remove();
    }
  }

  private async requestNotificationPermission() {
    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      
      if (permission === 'granted') {
        console.log('Notification permission granted');
        this.subscribeToNotifications();
      }
    } else if (Notification.permission === 'granted') {
      this.subscribeToNotifications();
    }
  }

  private async subscribeToNotifications() {
    if (!this.swRegistration) return;

    try {
      const subscription = await this.swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        // applicationServerKey would be set when you have a real VAPID key
        // applicationServerKey: this.urlBase64ToUint8Array('YOUR_VAPID_PUBLIC_KEY')
      });

      // Send subscription to your server
      await this.sendSubscriptionToServer(subscription);
    } catch (error) {
      console.error('Failed to subscribe to notifications:', error);
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  private async sendSubscriptionToServer(subscription: PushSubscription) {
    try {
      await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscription),
      });
    } catch (error) {
      console.error('Failed to send subscription to server:', error);
    }
  }

  private async syncOfflineData() {
    if (this.swRegistration && 'sync' in this.swRegistration) {
      try {
        await (this.swRegistration as any).sync.register('analytics');
        await (this.swRegistration as any).sync.register('contact-form');
        await (this.swRegistration as any).sync.register('sample-request');
        console.log('Background sync registered');
      } catch (error) {
        console.error('Background sync registration failed:', error);
      }
    }
  }

  // Public methods
  public isAppOnline(): boolean {
    return this.isOnline;
  }

  public async shareContent(shareData: ShareData): Promise<void> {
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.error('Web Share API failed:', error);
        this.fallbackShare(shareData);
      }
    } else {
      this.fallbackShare(shareData);
    }
  }

  private fallbackShare(shareData: ShareData) {
    // Fallback sharing mechanism
    const url = shareData.url || window.location.href;
    const text = shareData.text || document.title;
    
    // Try to copy to clipboard
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${text} ${url}`)
        .then(() => {
          this.showShareSuccess('Link copied to clipboard!');
        })
        .catch(() => {
          this.showShareButtons(shareData);
        });
    } else {
      this.showShareButtons(shareData);
    }
  }

  private showShareSuccess(message: string) {
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg z-50';
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  private showShareButtons(shareData: ShareData) {
    // Show social media share buttons or other sharing options
    console.log('Show share buttons for:', shareData);
  }

  public async storeOfflineData(storeName: string, data: any): Promise<void> {
    try {
      const db = await this.openIndexedDB();
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      
      await store.add({
        id: Date.now().toString(),
        data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to store offline data:', error);
    }
  }

  private openIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('TileAmoreOffline', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains('contact-forms')) {
          db.createObjectStore('contact-forms', { keyPath: 'id' });
        }
        
        if (!db.objectStoreNames.contains('analytics')) {
          db.createObjectStore('analytics', { keyPath: 'id' });
        }
        
        if (!db.objectStoreNames.contains('sample-requests')) {
          db.createObjectStore('sample-requests', { keyPath: 'id' });
        }
      };
    });
  }
}

// Initialize PWA manager
export const pwaManager = PWAManager.getInstance();