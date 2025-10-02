// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import compress from 'astro-compress';

// https://astro.build/config
export default defineConfig({
  integrations: [
    react(),
    compress({
      CSS: true,
      HTML: true,
      Image: false, // We'll handle images with our own optimization
      JavaScript: true,
      SVG: true
    })
  ],
  vite: {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react')) {
                return 'vendor';
              }
            }
            if (id.includes('/src/lib/')) {
              return 'utils';
            }
          }
        }
      }
    }
  },
  output: 'static',
  build: {
    inlineStylesheets: 'auto',
    assets: 'assets'
  },
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
      config: {
        limitInputPixels: false,
        formats: ['webp', 'avif', 'jpeg'],
        quality: 85
      }
    },
    domains: ['imagedelivery.net', 'images.unsplash.com'],
    remotePatterns: [{
      protocol: 'https'
    }]
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover'
  }
});
