// Centralized configuration management with environment validation

// Validation helper for required environment variables
function requireEnv(key: string, fallback?: string): string {
  const value = import.meta.env[key] || fallback;
  if (!value) {
    console.error(`❌ Missing required environment variable: ${key}`);
    if (import.meta.env.NODE_ENV === 'production') {
      throw new Error(`Production deployment requires ${key} environment variable`);
    }
  }
  return value || '';
}

// Validation helper for optional environment variables with warnings
function optionalEnv(key: string, fallback?: string): string {
  const value = import.meta.env[key] || fallback;
  if (!value && import.meta.env.NODE_ENV === 'production') {
    console.warn(`⚠️ Optional environment variable not set: ${key}`);
  }
  return value || '';
}

export const config = {
  site: {
    url: requireEnv('PUBLIC_SITE_URL', 'https://tile-amore.com'),
    title: requireEnv('PUBLIC_SITE_TITLE', 'Tile Amore - Premium Tiles & Natural Stone'),
    description: requireEnv('PUBLIC_SITE_DESCRIPTION', 'Discover luxury tiles and natural stone for your home. Premium quality, expert curation, fast UK delivery.'),
    domain: 'tile-amore.com',
    email: requireEnv('PUBLIC_BUSINESS_EMAIL', 'hello@tile-amore.com'),
    phone: requireEnv('PUBLIC_BUSINESS_PHONE', '+44 20 8544 1234'),
    address: {
      street: requireEnv('PUBLIC_BUSINESS_STREET', 'Unit 15, Meridian Trading Estate'),
      city: requireEnv('PUBLIC_BUSINESS_CITY', 'London'),
      postcode: requireEnv('PUBLIC_BUSINESS_POSTCODE', 'SW19 3AZ'),
      country: requireEnv('PUBLIC_BUSINESS_COUNTRY', 'United Kingdom')
    }
  },
  business: {
    legalName: requireEnv('PUBLIC_BUSINESS_LEGAL_NAME', 'Tile Amore Limited'),
    companyNumber: requireEnv('PUBLIC_COMPANY_NUMBER'),
    vatNumber: requireEnv('PUBLIC_VAT_NUMBER'),
    supportEmail: requireEnv('PUBLIC_SUPPORT_EMAIL', 'support@tile-amore.com'),
    ordersEmail: requireEnv('PUBLIC_ORDERS_EMAIL', 'orders@tile-amore.com')
  },
  analytics: {
    ga4Id: requireEnv('GA4_MEASUREMENT_ID'),
    ga4PropertyId: optionalEnv('GA4_PROPERTY_ID'),
    gtmId: optionalEnv('GTM_ID'),
  },
  api: {
    shopifyDomain: requireEnv('PUBLIC_SHOPIFY_STORE_DOMAIN'),
    shopifyStorefrontToken: requireEnv('PUBLIC_SHOPIFY_STOREFRONT_TOKEN'),
    shopifyAdminToken: requireEnv('SHOPIFY_ADMIN_TOKEN'),
    baseUrl: import.meta.env.PUBLIC_API_URL || '/api',
  },
  features: {
    search: {
      provider: 'algolia', // 'algolia' | 'meilisearch' | 'local'
      algolia: {
        appId: import.meta.env.ALGOLIA_APP_ID,
        searchKey: import.meta.env.PUBLIC_ALGOLIA_SEARCH_KEY,
        indexName: import.meta.env.ALGOLIA_INDEX_NAME || 'tiles',
      },
      meilisearch: {
        host: import.meta.env.MEILISEARCH_HOST || 'http://localhost:7700',
        apiKey: import.meta.env.MEILISEARCH_API_KEY,
      }
    },
    images: {
      provider: 'cloudinary', // 'cloudinary' | 'imagekit' | 'local'
      cloudinary: {
        cloudName: import.meta.env.CLOUDINARY_CLOUD_NAME,
      },
      quality: 80,
      formats: ['webp', 'avif', 'jpg'],
    },
    email: {
      provider: 'resend', // 'resend' | 'sendgrid' | 'nodemailer'
      from: 'noreply@tile-amore.com',
      replyTo: 'hello@tile-amore.com',
    }
  },
  cache: {
    ttl: {
      products: 3600, // 1 hour
      categories: 7200, // 2 hours
      static: 31536000, // 1 year
    }
  },
  limits: {
    maxSamples: 3,
    maxCompareItems: 4,
    maxImageSize: 10 * 1024 * 1024, // 10MB
    rateLimit: {
      requests: 100,
      window: 15 * 60 * 1000, // 15 minutes
    }
  },
  delivery: {
    // Default delivery rules
    default: {
      cost: 9.99,
      freeThreshold: 50.00,
      currency: 'GBP'
    },
    // Brand-specific delivery rules
    brands: {
      'Ca\' Pietra': {
        cost: 79.97,
        freeThreshold: 500.00, // High threshold due to expensive delivery
        currency: 'GBP',
        note: 'Premium natural stone delivery'
      },
      'Fired Earth': {
        cost: 29.99,
        freeThreshold: 150.00,
        currency: 'GBP'
      },
      'Original Style': {
        cost: 19.99,
        freeThreshold: 100.00,
        currency: 'GBP'
      }
    },
    // Region-specific rules (if needed later)
    regions: {
      'UK Mainland': {
        multiplier: 1.0
      },
      'Scottish Highlands': {
        multiplier: 1.5,
        note: 'Remote area surcharge applies'
      },
      'Northern Ireland': {
        multiplier: 1.3
      }
    }
  }
} as const;

export type Config = typeof config;