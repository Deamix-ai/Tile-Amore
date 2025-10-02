import type { TileProduct } from './types';

const SITE_URL = import.meta.env.PUBLIC_SITE_URL || 'https://tile-amore.com';
const SITE_TITLE = import.meta.env.PUBLIC_SITE_TITLE || 'Tile Amore - Premium Tiles & Natural Stone';
const SITE_DESCRIPTION = import.meta.env.PUBLIC_SITE_DESCRIPTION || 
  'Discover luxury tiles and natural stone for your home. Premium quality, expert curation, fast UK delivery.';

export interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
  nofollow?: boolean;
  type?: 'website' | 'product' | 'article';
}

/**
 * Generate HTML meta tags for SEO
 */
export function generateSEOTags(props: SEOProps): string {
  const {
    title = SITE_TITLE,
    description = SITE_DESCRIPTION,
    canonical,
    image,
    imageAlt = title,
    noindex = false,
    nofollow = false,
    type = 'website',
  } = props;

  const fullTitle = title === SITE_TITLE ? title : `${title} | ${SITE_TITLE.split(' - ')[0]}`;
  const canonicalUrl = canonical ? `${SITE_URL}${canonical}` : SITE_URL;
  const imageUrl = image ? (image.startsWith('http') ? image : `${SITE_URL}${image}`) : `${SITE_URL}/og-default.jpg`;
  
  const robotsContent = [
    noindex ? 'noindex' : 'index',
    nofollow ? 'nofollow' : 'follow'
  ].join(', ');

  return `
    <!-- Primary Meta Tags -->
    <title>${fullTitle}</title>
    <meta name="title" content="${fullTitle}">
    <meta name="description" content="${description}">
    <meta name="robots" content="${robotsContent}">
    <link rel="canonical" href="${canonicalUrl}">
    
    <!-- Open Graph / Facebook -->
    <meta property="og:type" content="${type}">
    <meta property="og:url" content="${canonicalUrl}">
    <meta property="og:title" content="${fullTitle}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${imageUrl}">
    <meta property="og:image:alt" content="${imageAlt}">
    <meta property="og:site_name" content="${SITE_TITLE.split(' - ')[0]}">
    
    <!-- Twitter -->
    <meta property="twitter:card" content="summary_large_image">
    <meta property="twitter:url" content="${canonicalUrl}">
    <meta property="twitter:title" content="${fullTitle}">
    <meta property="twitter:description" content="${description}">
    <meta property="twitter:image" content="${imageUrl}">
    <meta property="twitter:image:alt" content="${imageAlt}">
  `.trim();
}

/**
 * Generate JSON-LD structured data for products
 */
export function generateProductJsonLd(product: TileProduct): string {
  const jsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.title,
    description: product.seo.description,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    category: product.style.join(', '),
    image: product.images.map(img => img.url),
    sku: product.variants[0]?.sku || product.handle,
    mpn: product.handle,
    offers: {
      '@type': 'Offer',
      price: product.pricePerM2GBP.toFixed(2),
      priceCurrency: 'GBP',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: product.pricePerM2GBP.toFixed(2),
        priceCurrency: 'GBP',
        unitCode: 'MTK', // Square meter
        unitText: 'per m²',
      },
      availability: product.stockStatus === 'in_stock' 
        ? 'https://schema.org/InStock'
        : product.stockStatus === 'backorder'
          ? 'https://schema.org/BackOrder'
          : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: SITE_TITLE.split(' - ')[0],
        url: SITE_URL,
      },
    },
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'Size',
        value: product.size,
      },
      {
        '@type': 'PropertyValue',
        name: 'Finish',
        value: product.finish,
      },
      product.material && {
        '@type': 'PropertyValue',
        name: 'Material',
        value: product.material,
      },
      product.thicknessMm && {
        '@type': 'PropertyValue',
        name: 'Thickness',
        value: `${product.thicknessMm}mm`,
      },
    ].filter(Boolean),
  };

  return `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
}

/**
 * Generate JSON-LD for breadcrumb navigation
 */
export function generateBreadcrumbJsonLd(breadcrumbs: Array<{ name: string; url: string }>): string {
  const breadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": crumb.name,
      "item": crumb.url.startsWith('http') ? crumb.url : `${SITE_URL}${crumb.url}`
    }))
  };

  return `<script type="application/ld+json">${JSON.stringify(breadcrumbList)}</script>`;
}



/**
 * Generate LocalBusiness JSON-LD schema
 */
export function generateLocalBusinessJsonLd(): string {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "Tile Amore",
    "image": `${SITE_URL}/images/logo.jpg`,
    "@id": SITE_URL,
    "url": SITE_URL,
    "telephone": "+44-20-1234-5678",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "123 Tile Street",
      "addressLocality": "London",
      "postalCode": "W1A 0AA",
      "addressCountry": "GB"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": 51.5074,
      "longitude": -0.1278
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "opens": "09:00",
        "closes": "17:30"
      },
      {
        "@type": "OpeningHoursSpecification", 
        "dayOfWeek": "Saturday",
        "opens": "09:00",
        "closes": "16:00"
      }
    ],
    "sameAs": [
      "https://www.facebook.com/tileamore",
      "https://www.instagram.com/tileamore",
      "https://www.linkedin.com/company/tileamore"
    ]
  };

  return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

/**
 * Generate JSON-LD for collection/category pages
 */
export function generateCollectionJsonLd(
  name: string,
  description: string,
  products: TileProduct[],
  currentPath: string
): string {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: `${SITE_URL}${currentPath}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.slice(0, 10).map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: product.title,
          url: `${SITE_URL}/tiles/${product.style[0]?.toLowerCase()}/${product.handle}`,
          image: product.images[0]?.url,
          offers: {
            '@type': 'Offer',
            price: product.pricePerM2GBP.toFixed(2),
            priceCurrency: 'GBP',
          },
        },
      })),
    },
  };

  return `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
}

/**
 * Generate JSON-LD for organization (site-wide)
 */
export function generateOrganizationJsonLd(): string {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_TITLE.split(' - ')[0],
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      areaServed: 'GB',
      availableLanguage: 'English',
    },
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'GB',
    },
    sameAs: [
      // Add social media URLs here
    ],
  };

  return `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
}

/**
 * Generate JSON-LD for articles/guides
 */
export function generateArticleJsonLd(
  title: string,
  description: string,
  datePublished: string,
  dateModified: string,
  currentPath: string,
  image?: string
): string {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    datePublished,
    dateModified,
    url: `${SITE_URL}${currentPath}`,
    image: image ? `${SITE_URL}${image}` : `${SITE_URL}/og-default.jpg`,
    author: {
      '@type': 'Organization',
      name: SITE_TITLE.split(' - ')[0],
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_TITLE.split(' - ')[0],
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
    },
  };

  return `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
}

/**
 * Helper to generate path from breadcrumb array
 */
function getPathFromBreadcrumb(breadcrumbs: string[]): string {
  if (breadcrumbs.length <= 1) return '/';
  
  // Simple mapping - in production you'd have a more sophisticated routing map
  const pathMap: { [key: string]: string } = {
    'Home': '/',
    'Tiles': '/tiles',
    'Brands': '/brands',
    'Guides': '/guides',
    'Samples': '/samples',
  };
  
  const lastSegment = breadcrumbs[breadcrumbs.length - 1];
  return pathMap[lastSegment] || `/${lastSegment.toLowerCase().replace(/\s+/g, '-')}`;
}

/**
 * Sanitize text for HTML attributes
 */
export function sanitizeForAttribute(text: string): string {
  return text
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}