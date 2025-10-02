// Advanced image optimization and lazy loading system

export interface ImageOptimizationConfig {
  formats: ('webp' | 'avif' | 'jpeg' | 'png')[];
  qualities: number[];
  sizes: number[];
  lazyLoading: boolean;
  blurPlaceholders: boolean;
  responsiveImages: boolean;
  criticalImages: string[];
}

export interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
  sizes?: string;
  quality?: number;
  blurDataURL?: string;
}

const defaultConfig: ImageOptimizationConfig = {
  formats: ['avif', 'webp', 'jpeg'],
  qualities: [75, 85, 95],
  sizes: [320, 640, 960, 1280, 1920],
  lazyLoading: true,
  blurPlaceholders: true,
  responsiveImages: true,
  criticalImages: []
};

export class ImageOptimizer {
  private config: ImageOptimizationConfig;
  private intersectionObserver?: IntersectionObserver;
  private loadedImages = new Set<string>();

  constructor(config: Partial<ImageOptimizationConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
    this.initializeLazyLoading();
  }

  private initializeLazyLoading() {
    if (typeof window === 'undefined' || !this.config.lazyLoading) return;

    if ('IntersectionObserver' in window) {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const img = entry.target as HTMLImageElement;
              this.loadImage(img);
              this.intersectionObserver!.unobserve(img);
            }
          });
        },
        {
          rootMargin: '50px 0px',
          threshold: 0.01
        }
      );
    }
  }

  public generateOptimizedImageURL(src: string, options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: string;
  } = {}): string {
    const {
      width,
      height,
      quality = 75,
      format = 'webp'
    } = options;

    // For Cloudflare Images (example)
    if (src.includes('imagedelivery.net')) {
      const baseUrl = src.split('/').slice(0, -1).join('/');
      const filename = src.split('/').pop()?.split('.')[0];
      
      let transformations = [];
      if (width) transformations.push(`w=${width}`);
      if (height) transformations.push(`h=${height}`);
      transformations.push(`q=${quality}`);
      transformations.push(`f=${format}`);
      
      return `${baseUrl}/${filename}/${transformations.join(',')}`;
    }

    // For other CDNs or local images, implement similar logic
    return src;
  }

  public generateSrcSet(src: string, format: string = 'webp'): string {
    return this.config.sizes
      .map(size => {
        const optimizedUrl = this.generateOptimizedImageURL(src, {
          width: size,
          format
        });
        return `${optimizedUrl} ${size}w`;
      })
      .join(', ');
  }

  public generateSources(src: string): Array<{
    srcset: string;
    type: string;
  }> {
    return this.config.formats.map(format => ({
      srcset: this.generateSrcSet(src, format),
      type: `image/${format}`
    }));
  }

  public async generateBlurPlaceholder(src: string): Promise<string> {
    if (!this.config.blurPlaceholders) return '';

    try {
      // Generate a tiny, blurred version for placeholder
      const tinyImageUrl = this.generateOptimizedImageURL(src, {
        width: 20,
        height: 20,
        quality: 20,
        format: 'jpeg'
      });

      // Convert to base64 data URL
      const response = await fetch(tinyImageUrl);
      const blob = await response.blob();
      
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.warn('Failed to generate blur placeholder:', error);
      return '';
    }
  }

  private loadImage(img: HTMLImageElement) {
    const src = img.dataset.src;
    if (!src || this.loadedImages.has(src)) return;

    // Create a new image to preload
    const imageLoader = new Image();
    
    imageLoader.onload = () => {
      img.src = src;
      img.classList.remove('lazy', 'loading');
      img.classList.add('loaded');
      this.loadedImages.add(src);
      
      // Animate in
      img.style.opacity = '1';
    };

    imageLoader.onerror = () => {
      img.classList.remove('lazy', 'loading');
      img.classList.add('error');
    };

    // Start loading
    img.classList.add('loading');
    imageLoader.src = src;
  }

  public observeImage(img: HTMLImageElement) {
    if (this.intersectionObserver) {
      this.intersectionObserver.observe(img);
    } else {
      // Fallback: load immediately
      this.loadImage(img);
    }
  }

  public preloadCriticalImages() {
    this.config.criticalImages.forEach(src => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = this.generateOptimizedImageURL(src, { format: 'webp' });
      document.head.appendChild(link);
    });
  }
}

// Utility functions for image optimization (React components in separate file)

// Astro component helper
export function generateImageProps(src: string, options: {
  width?: number;
  height?: number;
  quality?: number;
  priority?: boolean;
} = {}) {
  const optimizer = new ImageOptimizer();
  const { width, height, quality = 75, priority = false } = options;

  return {
    src: optimizer.generateOptimizedImageURL(src, { width, height, quality }),
    sources: optimizer.generateSources(src),
    priority,
    loading: priority ? 'eager' : 'lazy',
    decoding: priority ? 'sync' : 'async'
  };
}

// Initialize image optimization
export const imageOptimizer = new ImageOptimizer({
  criticalImages: [
    '/images/hero-bg.jpg',
    '/images/hero-tiles.webp',
    '/images/logo.svg'
  ]
});

// Auto-initialize when DOM is ready
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      imageOptimizer.preloadCriticalImages();
      
      // Observe all lazy images
      document.querySelectorAll('img[data-src]').forEach(img => {
        imageOptimizer.observeImage(img as HTMLImageElement);
      });
    });
  } else {
    imageOptimizer.preloadCriticalImages();
    document.querySelectorAll('img[data-src]').forEach(img => {
      imageOptimizer.observeImage(img as HTMLImageElement);
    });
  }
}