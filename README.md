# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

# Tile Amore - Premium Tiles E-Commerce Platform

A lightning-fast, premium tiles e-commerce platform built with Astro 5, Tailwind CSS v4, and React islands architecture. Optimized for performance with headless Shopify integration and advanced search capabilities.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

Visit [http://localhost:4321](http://localhost:4321) to see the site.

## 🏗️ Architecture Overview

### Tech Stack
- **Framework**: Astro 5 with React islands
- **Styling**: Tailwind CSS v4 with custom design system
- **E-commerce**: Headless Shopify Storefront API
- **Search**: Algolia/Meilisearch adapters
- **Deployment**: Optimized for Cloudflare Pages
- **Images**: Cloudflare Images integration
- **TypeScript**: Strict mode with comprehensive types

### Performance Targets ✅
- **JavaScript Bundle**: ≤70KB on PDP
- **Core Web Vitals**: 
  - LCP < 1.7s (mobile 3G Fast)
  - CLS < 0.03
  - FID < 100ms

### Key Features
- 🏝️ **React Islands**: Interactive components only where needed
- 🛒 **Headless Commerce**: Shopify Storefront API integration
- 🔍 **Advanced Search**: Faceted filtering with multiple providers
- 📱 **Responsive**: Mobile-first design with accessibility (WCAG AA+)
- 🎨 **Design System**: Luxury-focused with CSS custom properties
- 🚀 **Performance**: Static-first with minimal hydration
- 📊 **Analytics**: GDPR-compliant GA4 integration
- 🇬🇧 **Localization**: UK English with regional compliance

## 📁 Project Structure

```
src/
├── components/          # Astro components
│   ├── calculator/      # Room calculation tools
│   ├── cart/           # Shopping cart components
│   ├── filters/        # Search and filter components
│   └── ...
├── layouts/            # Page layouts
│   └── BaseLayout.astro
├── lib/               # Core business logic
│   ├── types.ts       # TypeScript definitions
│   ├── shopify.ts     # Shopify API integration
│   ├── search/        # Search provider adapters
│   └── utils/         # Helper functions
├── pages/             # File-based routing
│   ├── index.astro    # Homepage
│   └── tiles/         # Product pages
├── styles/            # Global styles and design tokens
└── scripts/           # Build-time scripts
```

## 🛍️ E-Commerce Integration

### Shopify Setup
1. Create a Shopify store with the following:
   - Products tagged with room types (`kitchen`, `bathroom`)
   - Collections for tile styles (`metro`, `marble`, `porcelain`)
   - Proper SEO optimization
   - UK pricing in GBP

2. Configure environment variables:
```bash
# .env.local
SHOPIFY_STOREFRONT_URL=https://your-store.myshopify.com
SHOPIFY_STOREFRONT_TOKEN=your_storefront_access_token
ALGOLIA_APP_ID=your_algolia_app_id
ALGOLIA_API_KEY=your_algolia_api_key
MEILISEARCH_URL=your_meilisearch_url
MEILISEARCH_KEY=your_meilisearch_key
```

### Data Pipeline
```bash
# Fetch and cache products from Shopify
npm run build:data

# Index products in search engines
npm run build:search

# Complete build with fresh data
npm run build:full
```

## 🎨 Design System

### CSS Custom Properties
The design system uses CSS custom properties for consistent theming:

```css
:root {
  --color-primary: #2c1810;
  --color-accent: #d4af37;
  --color-background: #fefdfb;
  --spacing-xs: 0.25rem;
  --typography-serif: 'Playfair Display', serif;
}
```

### Tailwind Configuration
Tailwind v4 is configured via Vite plugin with custom design tokens extending the base theme for luxury aesthetics.

## 🔍 Search & Filtering

### Supported Providers
- **Algolia**: Full-featured with analytics
- **Meilisearch**: Open-source alternative

### Faceted Search Features
- Material filtering (ceramic, porcelain, natural stone)
- Color and finish options
- Size and format filtering
- Room-based categorization
- Price range filtering
- Availability status

## 🧮 Interactive Features

### React Islands
- **MiniCart**: Shopping cart with local storage persistence
- **FacetedFilters**: Real-time search and filtering
- **RoomCalculator**: Tile quantity calculator with wastage
- **CompareBar**: Product comparison tool

### Calculator Features
- Room dimension input (metric/imperial)
- Automatic wastage calculation (10% default)
- Tile coverage estimation
- Cost calculation per room
- Multiple room support

## 📈 Performance & SEO

### Optimization Strategies
- **Static Generation**: Pre-render all category and product pages
- **Image Optimization**: Cloudflare Images with responsive loading
- **Code Splitting**: Island-based hydration
- **Caching**: Aggressive static asset caching
- **Bundle Analysis**: Regular size monitoring

### SEO Features
- Comprehensive meta tags and structured data
- Automatic sitemap generation
- Semantic HTML with proper headings
- Internal linking strategy
- Page speed optimization

## 🚀 Deployment

### Cloudflare Pages
Optimized for Cloudflare Pages with:
- Automatic deployments from Git
- Edge computing capabilities
- Image optimization integration
- Header configuration for caching

### Build Process
```bash
# Production build
npm run build

# Deploy to Cloudflare Pages
# (Automatic via Git integration)
```

### Environment Setup
```bash
# Required for production
SHOPIFY_STOREFRONT_URL=
SHOPIFY_STOREFRONT_TOKEN=
SEARCH_PROVIDER=algolia|meilisearch
# ... search provider configs
```

## 🎯 Development Workflow

### Getting Started
1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables (copy `.env.example`)
4. Start development: `npm run dev`
5. Build sample data: `npm run build:data`

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:data` - Fetch Shopify products
- `npm run build:search` - Index search data
- `npm run preview` - Preview production build
- `npm run type-check` - TypeScript validation

## 🔧 Configuration

### Astro Configuration
- React integration with islands architecture
- Tailwind CSS v4 via Vite plugin
- TypeScript strict mode
- SEO and sitemap generation

### Key Configuration Files
- `astro.config.mjs` - Main Astro configuration
- `tailwind.config.ts` - Design system configuration
- `tsconfig.json` - TypeScript settings
- `package.json` - Dependencies and scripts

## 📱 Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari 14+, Chrome Mobile 90+)

## 🧪 Testing Strategy
- Component testing with React Testing Library
- E2E testing with Playwright
- Performance testing with Lighthouse
- Accessibility testing with axe-core

## 📚 Additional Resources

### Documentation
- [Astro Documentation](https://docs.astro.build/)
- [Shopify Storefront API](https://shopify.dev/docs/storefront-api)
- [Tailwind CSS v4 Alpha](https://tailwindcss.com/blog/tailwindcss-v4-alpha)

### Performance Tools
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)
- [Web Vitals](https://web.dev/vitals/)
- [Bundle Analyzer](https://bundlephobia.com/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly (build, type-check, lint)
5. Submit a pull request

## 📄 License

This project is proprietary software. All rights reserved.

## 🇪🇸 Spanish Tile Import System

### Ready-to-Use Spanish Manufacturer Data
The project includes comprehensive product import system with sample data from premium Spanish tile manufacturers:

- **Porcelanosa**: 6 premium tile products with variants
- **Roca**: 3 metropolitan and contemporary designs
- **Complete UK compliance**: 20% VAT, UKCA compliance, metric measurements

### Import Files
- `shopify-import-template.md` - Complete CSV field documentation
- `sample-tile-products.csv` - 9 ready-to-import products with full variants
- `SHOPIFY-IMPORT-INSTRUCTIONS.md` - Step-by-step import guide

### Key Features
✅ **Tile-specific metafields**: R-rating, slip resistance, room suitability  
✅ **UK market ready**: VAT included, UKCA compliance flags  
✅ **Multi-variant support**: Size, finish, and color variations  
✅ **SEO optimized**: Product titles and meta descriptions  
✅ **Real pricing**: Market-accurate UK tile pricing  

### Quick Import
```bash
# Test Shopify connection
npm run test:shopify

# Validate product sync
npm run test:integrations
```

**Import Process**:
1. Upload `sample-tile-products.csv` to Shopify Admin → Products → Import
2. Run `npm run test:shopify` to verify sync
3. Check frontend at `/tiles` route

---

**Tile Amore** - Premium tiles for discerning customers 🏺✨

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
