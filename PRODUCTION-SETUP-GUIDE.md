# Tile Amore - Production Credentials Setup Guide

This guide provides step-by-step instructions for obtaining live credentials for all required integrations.

## 🏪 Shopify Store Setup

### 1. Create Shopify Store
1. Visit [shopify.com](https://www.shopify.com/)
2. Sign up for a new store or use existing store
3. Choose UK as your store location for proper VAT handling
4. Complete store setup with your business details

### 2. Generate Storefront Access Token
1. Go to your Shopify Admin: `https://your-store.myshopify.com/admin`
2. Navigate to **Apps** → **Manage private apps**
3. Click **Create private app**
4. Fill in app details:
   - **Private app name**: "Tile Amore Website"
   - **Emergency developer email**: Your email
5. Under **Storefront API**, check **Allow this app to access your storefront data**
6. Select the following permissions:
   - Read products, variants, and collections
   - Read customer tags
   - Read inventory levels and locations
7. Click **Save**
8. Copy the **Storefront access token** (starts with `shpat_`)

### 3. Generate Admin API Token
1. In the same private app, scroll to **Admin API**
2. Select the following permissions:
   - **Products**: Read and write
   - **Inventory**: Read and write
   - **Orders**: Read and write
   - **Customers**: Read
3. Click **Save**
4. Copy the **Admin API access token** (starts with `shpca_`)

### 4. Update .env File
```bash
PUBLIC_SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
PUBLIC_SHOPIFY_STOREFRONT_TOKEN=shpat_your_token_here
SHOPIFY_ADMIN_TOKEN=shpca_your_token_here
```

---

## 💳 Stripe Payment Setup

### 1. Create Stripe Account
1. Visit [stripe.com](https://stripe.com/)
2. Click **Sign up** and complete registration
3. Verify your business details (required for UK businesses)
4. Complete identity verification and bank account setup

### 2. Get Live API Keys
1. Go to Stripe Dashboard: [dashboard.stripe.com](https://dashboard.stripe.com/)
2. Click **Developers** → **API keys**
3. Toggle **View test data** to OFF (shows live keys)
4. Copy your **Publishable key** (starts with `pk_live_`)
5. Click **Reveal** for **Secret key** and copy it (starts with `sk_live_`)

### 3. Set Up Webhooks
1. Go to **Developers** → **Webhooks**
2. Click **Add endpoint**
3. Endpoint URL: `https://your-domain.com/api/webhooks/stripe`
4. Select events:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `charge.dispute.created`
5. Click **Add endpoint**
6. Click on the webhook and copy the **Signing secret** (starts with `whsec_`)

### 4. Update .env File
```bash
STRIPE_PUBLISHABLE_KEY=pk_live_your_key_here
STRIPE_SECRET_KEY=sk_live_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_secret_here
```

---

## 🅿️ PayPal Integration Setup

### 1. Create PayPal Business Account
1. Visit [paypal.com/uk/business](https://www.paypal.com/uk/business)
2. Sign up for a business account
3. Complete business verification (required for UK)
4. Add your bank account for settlements

### 2. Create PayPal App
1. Go to [developer.paypal.com](https://developer.paypal.com/)
2. Log in with your PayPal account
3. Click **Create App**
4. Fill in details:
   - **App Name**: "Tile Amore Checkout"
   - **Merchant**: Select your business account
   - **Platform**: **Web**
   - **Product**: **Checkout**
5. Select **Live** environment
6. Copy your **Client ID** and **Client Secret**

### 3. Configure Webhook (Optional)
1. In your app settings, go to **Webhooks**
2. Add webhook URL: `https://your-domain.com/api/webhooks/paypal`
3. Select relevant events (payment completed, etc.)

### 4. Update .env File
```bash
PAYPAL_CLIENT_ID=your_client_id_here
PAYPAL_CLIENT_SECRET=your_client_secret_here
```

---

## 🔍 Algolia Search Setup

### 1. Create Algolia Account
1. Visit [algolia.com](https://www.algolia.com/)
2. Sign up for a new account
3. Choose the **Build** plan (free tier available)

### 2. Create Application
1. Go to Algolia Dashboard
2. Create a new application: "Tile Amore Search"
3. Select region closest to UK (Europe)

### 3. Get API Keys
1. Go to **Settings** → **API Keys**
2. Copy your **Application ID**
3. Copy your **Admin API Key** (for indexing)
4. Copy your **Search-Only API Key** (for frontend)

### 4. Create Index
1. Go to **Search** → **Index**
2. Create new index named `tiles`
3. Configure searchable attributes and filters (done via code)

### 5. Update .env File
```bash
ALGOLIA_APP_ID=your_app_id_here
ALGOLIA_ADMIN_KEY=your_admin_key_here
PUBLIC_ALGOLIA_SEARCH_KEY=your_search_key_here
PUBLIC_ALGOLIA_INDEX_NAME=tiles
```

---

## 📊 Google Analytics 4 Setup

### 1. Create Google Analytics Account
1. Visit [analytics.google.com](https://analytics.google.com/)
2. Sign in with Google account
3. Click **Start measuring**
4. Create account: "Tile Amore"

### 2. Set Up Property
1. Property name: "Tile Amore Website"
2. Time zone: **United Kingdom**
3. Currency: **Pound Sterling (£)**
4. Industry: **Home & Garden**
5. Business size: Select appropriate size

### 3. Set Up Data Stream
1. Choose **Web** platform
2. Website URL: `https://your-domain.com`
3. Stream name: "Tile Amore Website"
4. Copy the **Measurement ID** (starts with `G-`)

### 4. Enable Enhanced Ecommerce
1. Go to **Admin** → **Data Settings** → **Data collection**
2. Enable **Enhanced measurement**
3. Enable **Ecommerce events**

### 5. Update .env File
```bash
GA4_MEASUREMENT_ID=G-XXXXXXXXXX
GA4_PROPERTY_ID=123456789
```

---

## 🗄️ Database Setup (PostgreSQL)

### Option A: Managed Database (Recommended)

#### Supabase (PostgreSQL)
1. Visit [supabase.com](https://supabase.com/)
2. Create new project: "Tile Amore"
3. Region: **Europe West (London)**
4. Generate strong password
5. Wait for setup completion
6. Go to **Settings** → **Database**
7. Copy **Connection string** under **Connection pooling**

#### Railway
1. Visit [railway.app](https://railway.app/)
2. Create new project
3. Add **PostgreSQL** service
4. Copy connection string from **Connect** tab

#### Render
1. Visit [render.com](https://render.com/)
2. Create **PostgreSQL** database
3. Copy **External Database URL**

### Option B: Self-Hosted

#### Using Docker
1. Install Docker on your server
2. Run PostgreSQL container:
```bash
docker run -d \
  --name tile-amore-db \
  -e POSTGRES_DB=tile_amore \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=your_secure_password \
  -p 5432:5432 \
  postgres:15
```

### Database Schema Setup
The application will create necessary tables automatically on first run.

### Update .env File
```bash
DATABASE_URL=postgresql://username:password@host:5432/tile_amore
```

---

## 📧 Email Service Setup (Resend - Recommended)

### 1. Create Resend Account
1. Visit [resend.com](https://resend.com/)
2. Sign up with your email
3. Verify your account

### 2. Add Domain
1. Go to **Domains**
2. Click **Add Domain**
3. Enter your domain: `tile-amore.com`
4. Add the provided DNS records to your domain
5. Verify domain ownership

### 3. Create API Key
1. Go to **API Keys**
2. Click **Create API Key**
3. Name: "Tile Amore Production"
4. Permission: **Full access**
5. Copy the API key (starts with `re_`)

### 4. Update .env File
```bash
RESEND_API_KEY=re_your_api_key_here
```

---

## 🔐 Security Configuration

### 1. Generate JWT Secret
Use a strong random string (32+ characters):
```bash
# On Mac/Linux
openssl rand -base64 32

# Or use online generator
# https://generate-secret.vercel.app/32
```

### 2. Generate Encryption Key
Use a different strong random string:
```bash
openssl rand -base64 32
```

### 3. Update .env File
```bash
JWT_SECRET=your_secure_jwt_secret_minimum_32_characters_long
ENCRYPTION_KEY=your_secure_encryption_key_minimum_32_characters
```

---

## 🚀 Final Deployment Steps

### 1. Environment Variable Checklist
Ensure all these variables are set in your `.env` file:

**Required for Production:**
- [ ] `PUBLIC_SHOPIFY_STORE_DOMAIN`
- [ ] `PUBLIC_SHOPIFY_STOREFRONT_TOKEN`
- [ ] `SHOPIFY_ADMIN_TOKEN`
- [ ] `STRIPE_PUBLISHABLE_KEY`
- [ ] `STRIPE_SECRET_KEY`
- [ ] `PAYPAL_CLIENT_ID`
- [ ] `PAYPAL_CLIENT_SECRET`
- [ ] `DATABASE_URL`
- [ ] `ALGOLIA_APP_ID`
- [ ] `PUBLIC_ALGOLIA_SEARCH_KEY`
- [ ] `GA4_MEASUREMENT_ID`
- [ ] `RESEND_API_KEY`
- [ ] `JWT_SECRET`
- [ ] `ENCRYPTION_KEY`

### 2. Test Configuration
Run the validation script:
```bash
npm run test:integrations
```

### 3. Deploy to Production
1. Build the application:
```bash
npm run build
```

2. Deploy to your hosting platform (Vercel, Netlify, etc.)
3. Set environment variables in your hosting platform
4. Test all functionality in production

---

## 🆘 Troubleshooting

### Common Issues

#### Shopify API Errors
- Ensure your private app has correct permissions
- Check that tokens are not expired
- Verify store domain format (include `.myshopify.com`)

#### Stripe Payment Failures
- Confirm you're using live keys (not test keys)
- Check webhook endpoint is accessible
- Verify business verification is complete

#### Database Connection Issues
- Test connection string format
- Ensure database allows external connections
- Check firewall settings

#### Search Not Working
- Verify API keys are correct
- Check index exists and is populated
- Test with simple queries first

### Support Resources
- **Shopify**: [help.shopify.com](https://help.shopify.com/)
- **Stripe**: [stripe.com/docs](https://stripe.com/docs)
- **PayPal**: [developer.paypal.com/docs](https://developer.paypal.com/docs)
- **Algolia**: [algolia.com/doc](https://www.algolia.com/doc/)
- **Google Analytics**: [support.google.com/analytics](https://support.google.com/analytics)

---

## 📞 Final Notes

1. **Test in staging first**: Set up a staging environment with test credentials
2. **Monitor after deployment**: Check logs and error tracking
3. **Backup regularly**: Ensure database and configurations are backed up
4. **Keep credentials secure**: Never commit `.env` file to version control
5. **Update regularly**: Keep all services and APIs updated

Your Tile Amore e-commerce platform will be production-ready once all credentials are configured!