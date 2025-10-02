import React from 'react';
import { ImageOptimizer } from '../../lib/image-optimization';
import type { OptimizedImageProps } from '../../lib/image-optimization';

// React component for optimized images
export function OptimizedImage({
  src,
  alt,
  width,
  height,
  priority = false,
  className = '',
  sizes = '100vw',
  quality = 75,
  blurDataURL
}: OptimizedImageProps) {
  const optimizer = new ImageOptimizer();
  const sources = optimizer.generateSources(src);

  // Generate responsive sizes attribute
  const responsiveSizes = width 
    ? `(max-width: 768px) 100vw, (max-width: 1200px) 50vw, ${width}px`
    : sizes;

  if (priority) {
    // Critical images: load immediately with full optimization
    return (
      <picture className={className}>
        {sources.map((source, index) => (
          <source
            key={index}
            srcSet={source.srcset}
            type={source.type}
            sizes={responsiveSizes}
          />
        ))}
        <img
          src={optimizer.generateOptimizedImageURL(src, { width, height, quality })}
          alt={alt}
          width={width}
          height={height}
          loading="eager"
          decoding="sync"
          style={{
            backgroundImage: blurDataURL ? `url(${blurDataURL})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        />
      </picture>
    );
  }

  // Non-critical images: lazy load
  return (
    <picture className={`${className} lazy`}>
      {sources.map((source, index) => (
        <source
          key={index}
          data-srcset={source.srcset}
          type={source.type}
          sizes={responsiveSizes}
        />
      ))}
      <img
        data-src={optimizer.generateOptimizedImageURL(src, { width, height, quality })}
        src={blurDataURL || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjRjNGNEY2Ii8+Cjwvc3ZnPg=='}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        style={{
          opacity: 0,
          transition: 'opacity 0.3s ease-in-out'
        }}
      />
    </picture>
  );
}

// Performance-optimized product image component
interface ProductImageProps {
  product: {
    id: string;
    title: string;
    images: string[];
  };
  priority?: boolean;
  className?: string;
  sizes?: string;
}

export function ProductImage({ 
  product, 
  priority = false, 
  className = '',
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
}: ProductImageProps) {
  const mainImage = product.images[0];
  
  if (!mainImage) {
    return (
      <div className={`bg-gray-200 flex items-center justify-center ${className}`}>
        <span className="text-gray-400 text-sm">No image available</span>
      </div>
    );
  }

  return (
    <OptimizedImage
      src={mainImage}
      alt={product.title}
      priority={priority}
      className={className}
      sizes={sizes}
      width={400}
      height={400}
    />
  );
}

// Hero image component with advanced optimization
interface HeroImageProps {
  src: string;
  alt: string;
  className?: string;
  overlay?: boolean;
}

export function HeroImage({ 
  src, 
  alt, 
  className = '',
  overlay = false 
}: HeroImageProps) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <OptimizedImage
        src={src}
        alt={alt}
        priority={true}
        className="w-full h-full object-cover"
        sizes="100vw"
        width={1920}
        height={800}
        quality={85}
      />
      {overlay && (
        <div className="absolute inset-0 bg-black bg-opacity-30" />
      )}
    </div>
  );
}

// Gallery component with lazy loading
interface ImageGalleryProps {
  images: Array<{
    src: string;
    alt: string;
    caption?: string;
  }>;
  className?: string;
  columns?: number;
}

export function ImageGallery({ 
  images, 
  className = '',
  columns = 3 
}: ImageGalleryProps) {
  return (
    <div 
      className={`grid gap-4 ${className}`}
      style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
    >
      {images.map((image, index) => (
        <div key={index} className="group cursor-pointer">
          <OptimizedImage
            src={image.src}
            alt={image.alt}
            priority={index < 6} // Prioritize first 6 images
            className="w-full h-64 object-cover rounded-lg transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            width={300}
            height={200}
          />
          {image.caption && (
            <p className="mt-2 text-sm text-gray-600">{image.caption}</p>
          )}
        </div>
      ))}
    </div>
  );
}