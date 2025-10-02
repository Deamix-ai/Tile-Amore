#!/usr/bin/env tsx

/**
 * Tile Amore - Integration Validation Script
 * 
 * Tests all critical integrations to ensure production readiness.
 * Run with: npm run test:integrations
 */

import { readFile } from 'fs/promises';
import { join } from 'path';

// Test results interface
interface TestResult {
  name: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
  details?: string;
}

class IntegrationTester {
  private results: TestResult[] = [];
  
  constructor() {
    this.logHeader();
  }

  private logHeader() {
    console.log('\n🚀 Tile Amore - Integration Validation');
    console.log('=====================================\n');
  }

  private addResult(result: TestResult) {
    this.results.push(result);
    const icon = result.status === 'pass' ? '✅' : result.status === 'fail' ? '❌' : '⚠️';
    console.log(`${icon} ${result.name}: ${result.message}`);
    if (result.details) {
      console.log(`   ${result.details}\n`);
    }
  }

  // Test environment variables
  async testEnvironmentVariables() {
    console.log('📋 Testing Environment Variables\n');

    const requiredVars = [
      'PUBLIC_SHOPIFY_STORE_DOMAIN',
      'PUBLIC_SHOPIFY_STOREFRONT_TOKEN', 
      'SHOPIFY_ADMIN_TOKEN',
      'STRIPE_PUBLISHABLE_KEY',
      'STRIPE_SECRET_KEY',
      'PAYPAL_CLIENT_ID',
      'DATABASE_URL',
      'ALGOLIA_APP_ID',
      'PUBLIC_ALGOLIA_SEARCH_KEY',
      'GA4_MEASUREMENT_ID',
      'JWT_SECRET',
      'ENCRYPTION_KEY'
    ];

    const optionalVars = [
      'STRIPE_WEBHOOK_SECRET',
      'PAYPAL_CLIENT_SECRET',
      'RESEND_API_KEY',
      'GA4_PROPERTY_ID'
    ];

    // Check required variables
    for (const varName of requiredVars) {
      const value = process.env[varName];
      if (!value) {
        this.addResult({
          name: `Environment Variable: ${varName}`,
          status: 'fail',
          message: 'Missing required environment variable',
          details: `Set ${varName} in your .env file`
        });
      } else if (value.includes('your_') || value.includes('_here')) {
        this.addResult({
          name: `Environment Variable: ${varName}`,
          status: 'fail',
          message: 'Contains placeholder value',
          details: `Replace placeholder with actual ${varName} credential`
        });
      } else {
        this.addResult({
          name: `Environment Variable: ${varName}`,
          status: 'pass',
          message: 'Configured'
        });
      }
    }

    // Check optional variables
    for (const varName of optionalVars) {
      const value = process.env[varName];
      if (!value) {
        this.addResult({
          name: `Environment Variable: ${varName}`,
          status: 'warning',
          message: 'Optional variable not set',
          details: `Consider setting ${varName} for enhanced functionality`
        });
      } else {
        this.addResult({
          name: `Environment Variable: ${varName}`,
          status: 'pass',
          message: 'Configured'
        });
      }
    }
  }

  // Test Shopify connection
  async testShopifyConnection() {
    console.log('\n🏪 Testing Shopify Integration\n');

    const domain = process.env.PUBLIC_SHOPIFY_STORE_DOMAIN;
    const token = process.env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN;

    if (!domain || !token) {
      this.addResult({
        name: 'Shopify Configuration',
        status: 'fail',
        message: 'Missing Shopify credentials'
      });
      return;
    }

    try {
      // Test GraphQL endpoint
      const response = await fetch(`https://${domain}/api/2024-01/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': token,
        },
        body: JSON.stringify({
          query: `
            {
              shop {
                name
                primaryDomain {
                  host
                }
              }
            }
          `
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.data?.shop) {
          this.addResult({
            name: 'Shopify Storefront API',
            status: 'pass',
            message: `Connected to ${data.data.shop.name}`,
            details: `Domain: ${data.data.shop.primaryDomain.host}`
          });
        } else {
          this.addResult({
            name: 'Shopify Storefront API',
            status: 'fail',
            message: 'Invalid response from Shopify',
            details: JSON.stringify(data.errors || data)
          });
        }
      } else {
        this.addResult({
          name: 'Shopify Storefront API',
          status: 'fail',
          message: `HTTP ${response.status}: ${response.statusText}`,
          details: 'Check your domain and token configuration'
        });
      }
    } catch (error) {
      this.addResult({
        name: 'Shopify Storefront API',
        status: 'fail',
        message: 'Connection failed',
        details: error instanceof Error ? error.message : 'Network error'
      });
    }

    // Test Admin API if token is provided
    const adminToken = process.env.SHOPIFY_ADMIN_TOKEN;
    if (adminToken) {
      try {
        const response = await fetch(`https://${domain}/admin/api/2024-01/shop.json`, {
          headers: {
            'X-Shopify-Access-Token': adminToken,
          },
        });

        if (response.ok) {
          const data = await response.json();
          this.addResult({
            name: 'Shopify Admin API',
            status: 'pass',
            message: 'Admin API connection successful',
            details: `Shop: ${data.shop?.name || 'Unknown'}`
          });
        } else {
          this.addResult({
            name: 'Shopify Admin API',
            status: 'fail',
            message: `HTTP ${response.status}: ${response.statusText}`,
            details: 'Check your admin token permissions'
          });
        }
      } catch (error) {
        this.addResult({
          name: 'Shopify Admin API',
          status: 'fail',
          message: 'Connection failed',
          details: error instanceof Error ? error.message : 'Network error'
        });
      }
    }
  }

  // Test Stripe configuration
  async testStripeConfiguration() {
    console.log('\n💳 Testing Stripe Configuration\n');

    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
    const secretKey = process.env.STRIPE_SECRET_KEY;

    if (!publishableKey || !secretKey) {
      this.addResult({
        name: 'Stripe Configuration',
        status: 'fail',
        message: 'Missing Stripe API keys'
      });
      return;
    }

    // Validate key formats
    const isLivePublishable = publishableKey.startsWith('pk_live_');
    const isLiveSecret = secretKey.startsWith('sk_live_');

    if (!isLivePublishable || !isLiveSecret) {
      this.addResult({
        name: 'Stripe Key Validation',
        status: 'warning',
        message: 'Using test keys instead of live keys',
        details: 'Ensure you have live keys for production deployment'
      });
    } else {
      this.addResult({
        name: 'Stripe Key Validation',
        status: 'pass',
        message: 'Live API keys configured'
      });
    }

    // Test API connection (using a safe endpoint)
    try {
      const response = await fetch('https://api.stripe.com/v1/account', {
        headers: {
          'Authorization': `Bearer ${secretKey}`,
        },
      });

      if (response.ok) {
        const account = await response.json();
        this.addResult({
          name: 'Stripe API Connection',
          status: 'pass',
          message: 'API connection successful',
          details: `Account: ${account.business_profile?.name || account.email || 'Connected'}`
        });
      } else {
        this.addResult({
          name: 'Stripe API Connection',
          status: 'fail',
          message: `HTTP ${response.status}: ${response.statusText}`,
          details: 'Check your secret key'
        });
      }
    } catch (error) {
      this.addResult({
        name: 'Stripe API Connection',
        status: 'fail',
        message: 'Connection failed',
        details: error instanceof Error ? error.message : 'Network error'
      });
    }
  }

  // Test PayPal configuration
  async testPayPalConfiguration() {
    console.log('\n🅿️ Testing PayPal Configuration\n');

    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

    if (!clientId) {
      this.addResult({
        name: 'PayPal Configuration',
        status: 'fail',
        message: 'Missing PayPal Client ID'
      });
      return;
    }

    // Check if using sandbox credentials
    const isSandbox = clientId.includes('sb_');
    if (isSandbox) {
      this.addResult({
        name: 'PayPal Environment',
        status: 'warning',
        message: 'Using sandbox credentials',
        details: 'Switch to live credentials for production'
      });
    } else {
      this.addResult({
        name: 'PayPal Environment',
        status: 'pass',
        message: 'Live credentials configured'
      });
    }

    if (clientSecret) {
      // Test API connection by getting access token
      try {
        const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
        const baseUrl = isSandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
        
        const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: 'grant_type=client_credentials',
        });

        if (response.ok) {
          this.addResult({
            name: 'PayPal API Connection',
            status: 'pass',
            message: 'API connection successful'
          });
        } else {
          this.addResult({
            name: 'PayPal API Connection',
            status: 'fail',
            message: `HTTP ${response.status}: ${response.statusText}`,
            details: 'Check your client credentials'
          });
        }
      } catch (error) {
        this.addResult({
          name: 'PayPal API Connection',
          status: 'fail',
          message: 'Connection failed',
          details: error instanceof Error ? error.message : 'Network error'
        });
      }
    } else {
      this.addResult({
        name: 'PayPal Client Secret',
        status: 'warning',
        message: 'Client secret not provided',
        details: 'PayPal payments may not work without client secret'
      });
    }
  }

  // Test Algolia configuration
  async testAlgoliaConfiguration() {
    console.log('\n🔍 Testing Algolia Search\n');

    const appId = process.env.ALGOLIA_APP_ID;
    const searchKey = process.env.PUBLIC_ALGOLIA_SEARCH_KEY;
    const adminKey = process.env.ALGOLIA_ADMIN_KEY;

    if (!appId || !searchKey) {
      this.addResult({
        name: 'Algolia Configuration',
        status: 'fail',
        message: 'Missing Algolia credentials'
      });
      return;
    }

    // Test search API
    try {
      const response = await fetch(`https://${appId}-dsn.algolia.net/1/indexes/tiles/query`, {
        method: 'POST',
        headers: {
          'X-Algolia-API-Key': searchKey,
          'X-Algolia-Application-Id': appId,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: '', hitsPerPage: 1 }),
      });

      if (response.ok) {
        const data = await response.json();
        this.addResult({
          name: 'Algolia Search API',
          status: 'pass',
          message: 'Search API connection successful',
          details: `Index contains ${data.nbHits || 0} records`
        });
      } else {
        this.addResult({
          name: 'Algolia Search API',
          status: 'fail',
          message: `HTTP ${response.status}: ${response.statusText}`,
          details: 'Check your app ID and search key'
        });
      }
    } catch (error) {
      this.addResult({
        name: 'Algolia Search API',
        status: 'fail',
        message: 'Connection failed',
        details: error instanceof Error ? error.message : 'Network error'
      });
    }

    if (!adminKey) {
      this.addResult({
        name: 'Algolia Admin Key',
        status: 'warning',
        message: 'Admin key not provided',
        details: 'Indexing operations will not work without admin key'
      });
    }
  }

  // Test database connection
  async testDatabaseConnection() {
    console.log('\n🗄️ Testing Database Connection\n');

    const databaseUrl = process.env.DATABASE_URL;
    
    if (!databaseUrl) {
      this.addResult({
        name: 'Database Configuration',
        status: 'fail',
        message: 'Missing DATABASE_URL'
      });
      return;
    }

    // Basic URL validation
    try {
      const url = new URL(databaseUrl);
      
      if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
        this.addResult({
          name: 'Database URL Format',
          status: 'warning',
          message: 'Non-PostgreSQL database detected',
          details: `Protocol: ${url.protocol}`
        });
      } else {
        this.addResult({
          name: 'Database URL Format',
          status: 'pass',
          message: 'Valid PostgreSQL connection string'
        });
      }

      // Note: We don't actually test the connection here to avoid requiring database drivers
      // in the validation script. The application will test the connection on startup.
      this.addResult({
        name: 'Database Connection',
        status: 'warning',
        message: 'Connection will be tested on application startup',
        details: 'Ensure your database server is running and accessible'
      });

    } catch (error) {
      this.addResult({
        name: 'Database URL Format',
        status: 'fail',
        message: 'Invalid database URL format',
        details: error instanceof Error ? error.message : 'URL parsing failed'
      });
    }
  }

  // Test Google Analytics configuration
  async testAnalyticsConfiguration() {
    console.log('\n📊 Testing Analytics Configuration\n');

    const ga4Id = process.env.GA4_MEASUREMENT_ID;
    
    if (!ga4Id) {
      this.addResult({
        name: 'Google Analytics 4',
        status: 'fail',
        message: 'Missing GA4_MEASUREMENT_ID'
      });
      return;
    }

    // Validate GA4 ID format
    if (ga4Id.startsWith('G-')) {
      this.addResult({
        name: 'GA4 ID Format',
        status: 'pass',
        message: 'Valid GA4 Measurement ID format'
      });
    } else {
      this.addResult({
        name: 'GA4 ID Format',
        status: 'fail',
        message: 'Invalid GA4 ID format',
        details: 'GA4 Measurement ID should start with "G-"'
      });
    }

    const propertyId = process.env.GA4_PROPERTY_ID;
    if (propertyId) {
      this.addResult({
        name: 'GA4 Property ID',
        status: 'pass',
        message: 'Property ID configured for reporting API'
      });
    } else {
      this.addResult({
        name: 'GA4 Property ID',
        status: 'warning',
        message: 'Property ID not set',
        details: 'Analytics reporting features may be limited'
      });
    }
  }

  // Test security configuration
  async testSecurityConfiguration() {
    console.log('\n🔐 Testing Security Configuration\n');

    const jwtSecret = process.env.JWT_SECRET;
    const encryptionKey = process.env.ENCRYPTION_KEY;

    // Test JWT secret
    if (!jwtSecret) {
      this.addResult({
        name: 'JWT Secret',
        status: 'fail',
        message: 'Missing JWT_SECRET'
      });
    } else if (jwtSecret.length < 32) {
      this.addResult({
        name: 'JWT Secret',
        status: 'warning',
        message: 'JWT secret should be at least 32 characters long'
      });
    } else {
      this.addResult({
        name: 'JWT Secret',
        status: 'pass',
        message: 'JWT secret configured'
      });
    }

    // Test encryption key
    if (!encryptionKey) {
      this.addResult({
        name: 'Encryption Key',
        status: 'fail',
        message: 'Missing ENCRYPTION_KEY'
      });
    } else if (encryptionKey.length < 32) {
      this.addResult({
        name: 'Encryption Key',
        status: 'warning',
        message: 'Encryption key should be at least 32 characters long'
      });
    } else {
      this.addResult({
        name: 'Encryption Key',
        status: 'pass',
        message: 'Encryption key configured'
      });
    }
  }

  // Test application build
  async testApplicationBuild() {
    console.log('\n🏗️ Testing Application Build\n');

    try {
      // Check if dist folder exists
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);

      // Run build command
      const { stdout, stderr } = await execAsync('npm run build', { 
        timeout: 120000 // 2 minutes timeout
      });

      if (stderr && !stderr.includes('warning')) {
        this.addResult({
          name: 'Application Build',
          status: 'fail',
          message: 'Build completed with errors',
          details: stderr
        });
      } else {
        this.addResult({
          name: 'Application Build',
          status: 'pass',
          message: 'Build completed successfully'
        });
      }
    } catch (error) {
      this.addResult({
        name: 'Application Build',
        status: 'fail',
        message: 'Build failed',
        details: error instanceof Error ? error.message : 'Build process failed'
      });
    }
  }

  // Run all tests
  async runAllTests() {
    try {
      await this.testEnvironmentVariables();
      await this.testShopifyConnection();
      await this.testStripeConfiguration();
      await this.testPayPalConfiguration();
      await this.testAlgoliaConfiguration();
      await this.testDatabaseConnection();
      await this.testAnalyticsConfiguration();
      await this.testSecurityConfiguration();
      await this.testApplicationBuild();

      this.printSummary();
    } catch (error) {
      console.error('\n❌ Test runner failed:', error);
      process.exit(1);
    }
  }

  // Print test summary
  private printSummary() {
    const passed = this.results.filter(r => r.status === 'pass').length;
    const failed = this.results.filter(r => r.status === 'fail').length;
    const warnings = this.results.filter(r => r.status === 'warning').length;

    console.log('\n📋 Test Summary');
    console.log('================');
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⚠️  Warnings: ${warnings}`);
    console.log(`📊 Total: ${this.results.length}\n`);

    if (failed > 0) {
      console.log('❌ Integration validation failed!');
      console.log('Please fix the failed tests before deploying to production.\n');
      process.exit(1);
    } else if (warnings > 0) {
      console.log('⚠️  Integration validation completed with warnings.');
      console.log('Consider addressing warnings for optimal functionality.\n');
    } else {
      console.log('🎉 All integrations validated successfully!');
      console.log('Your Tile Amore platform is ready for production deployment.\n');
    }
  }
}

// Run tests if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new IntegrationTester();
  tester.runAllTests();
}

export { IntegrationTester };