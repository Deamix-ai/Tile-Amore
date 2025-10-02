/**
 * Cloudflare Images utility for optimized image delivery
 * Generates responsive srcsets with AVIF/WebP support
 */

const ACCOUNT_HASH = import.meta.env.PUBLIC_CLOUDFLARE_IMAGES_ACCOUNT_HASH;
const DELIVERY_URL = import.meta.env.PUBLIC_CLOUDFLARE_IMAGES_DELIVERY_URL;

// Fallback if Cloudflare Images not configured
const DEFAULT_DELIVERY_URL = 'https://imagedelivery.net/demo';

export interface ImageOptions {
  width?: number;
  height?: number;
  fit?: 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad';
  gravity?: 'auto' | 'side' | 'center' | 'top' | 'bottom' | 'left' | 'right';
  quality?: number;
  format?: 'auto' | 'avif' | 'webp' | 'jpeg' | 'png';
  dpr?: number;
  sharpen?: number;
  blur?: number;
}

/**
 * Generate Cloudflare Images URL with transformations
 */
export function getCloudflareImageUrl(
  imageId: string,
  options: ImageOptions = {}
): string {
  const baseUrl = DELIVERY_URL || DEFAULT_DELIVERY_URL;
  
  if (!imageId) {
    return `${baseUrl}/placeholder/400x400`;
  }
  
  const {
    width,
    height,
    fit = 'scale-down',
    gravity = 'auto',
    quality = 85,
    format = 'auto',
    dpr = 1,
    sharpen,
    blur,
  } = options;
  
  const params = new URLSearchParams();
  
  if (width) params.set('w', width.toString());
  if (height) params.set('h', height.toString());
  params.set('fit', fit);
  params.set('gravity', gravity);
  params.set('quality', quality.toString());
  params.set('format', format);
  if (dpr > 1) params.set('dpr', dpr.toString());
  if (sharpen) params.set('sharpen', sharpen.toString());
  if (blur) params.set('blur', blur.toString());
  
  return `${baseUrl}/${imageId}?${params.toString()}`;
}

/**
 * Generate responsive srcset for an image
 */
export function getResponsiveSrcSet(
  imageId: string,
  baseWidth: number,
  options: Omit<ImageOptions, 'width' | 'dpr'> = {}
): string {
  const breakpoints = [320, 640, 768, 1024, 1280, 1536];
  const densities = [1, 2];
  
  const srcsetEntries: string[] = [];
  
  // Generate entries for different viewport widths and densities
  breakpoints.forEach(breakpoint => {
    if (breakpoint <= baseWidth * 2) {
      densities.forEach(dpr => {
        const width = Math.min(breakpoint, baseWidth * dpr);
        const url = getCloudflareImageUrl(imageId, {
          ...options,
          width,
          dpr,
        });
        srcsetEntries.push(`${url} ${width}w`);
      });
    }
  });
  
  return srcsetEntries.join(', ');
}

/**
 * Generate sizes attribute for responsive images
 */
export function getResponsiveSizes(
  baseSize: string = '100vw',
  breakpoints: Array<{ breakpoint: string; size: string }> = []
): string {
  if (breakpoints.length === 0) {
    return baseSize;
  }
  
  const mediaQueries = breakpoints
    .map(({ breakpoint, size }) => `(max-width: ${breakpoint}) ${size}`)
    .join(', ');
  
  return `${mediaQueries}, ${baseSize}`;
}

/**
 * Extract Cloudflare Images ID from URL
 */
export function extractImageId(url: string): string {
  // Handle Shopify URLs
  if (url.includes('shopify.com') || url.includes('cdn.shopify.com')) {
    // For now, return a placeholder - in production you'd upload to Cloudflare Images
    return 'shopify-placeholder';
  }
  
  // Handle Cloudflare Images URLs
  const match = url.match(/\/([^\/?]+)(?:\?|$)/);
  return match?.[1] || 'placeholder';
}

/**
 * Generate picture element with multiple formats and sizes
 */
export function generatePictureElement(
  imageId: string,
  alt: string,
  baseWidth: number,
  aspectRatio: number = 1,
  className: string = '',
  loading: 'lazy' | 'eager' = 'lazy'
): string {
  const baseHeight = Math.round(baseWidth / aspectRatio);
  
  // WebP srcset
  const webpSrcSet = getResponsiveSrcSet(imageId, baseWidth, { format: 'webp' });
  
  // AVIF srcset
  const avifSrcSet = getResponsiveSrcSet(imageId, baseWidth, { format: 'avif' });
  
  // Fallback JPEG srcset
  const jpegSrcSet = getResponsiveSrcSet(imageId, baseWidth, { format: 'jpeg' });
  
  // Default image for fallback
  const defaultSrc = getCloudflareImageUrl(imageId, {
    width: baseWidth,
    height: baseHeight,
    format: 'jpeg',
  });
  
  const sizes = getResponsiveSizes('100vw', [
    { breakpoint: '768px', size: '50vw' },
    { breakpoint: '1024px', size: '33vw' },
  ]);
  
  return `
    <picture>
      <source srcset="${avifSrcSet}" sizes="${sizes}" type="image/avif">
      <source srcset="${webpSrcSet}" sizes="${sizes}" type="image/webp">
      <source srcset="${jpegSrcSet}" sizes="${sizes}" type="image/jpeg">
      <img 
        src="${defaultSrc}" 
        alt="${alt}" 
        width="${baseWidth}" 
        height="${baseHeight}"
        class="${className}"
        loading="${loading}"
        decoding="async"
      >
    </picture>
  `;
}

/**
 * Preload critical images
 */
export function preloadImage(
  imageId: string,
  options: ImageOptions = {},
  as: 'image' | 'fetch' = 'image'
): string {
  const url = getCloudflareImageUrl(imageId, options);
  return `<link rel="preload" as="${as}" href="${url}">`;
}