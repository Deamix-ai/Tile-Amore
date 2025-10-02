#!/usr/bin/env node

/**
 * Quick Environment Validation Script
 * Checks if all required environment variables are set
 */

console.log('🔍 Tile Amore - Quick Environment Check\n');

const requiredVars = [
  'PUBLIC_SHOPIFY_STORE_DOMAIN',
  'PUBLIC_SHOPIFY_STOREFRONT_TOKEN',
  'STRIPE_PUBLISHABLE_KEY',
  'STRIPE_SECRET_KEY',
  'DATABASE_URL',
  'GA4_MEASUREMENT_ID',
  'JWT_SECRET'
];

const optionalVars = [
  'SHOPIFY_ADMIN_TOKEN',
  'PAYPAL_CLIENT_ID',
  'ALGOLIA_APP_ID',
  'PUBLIC_ALGOLIA_SEARCH_KEY',
  'RESEND_API_KEY'
];

let missingRequired = 0;
let missingOptional = 0;

console.log('Required Variables:');
console.log('==================');

requiredVars.forEach(varName => {
  const value = process.env[varName];
  if (!value) {
    console.log(`❌ ${varName} - MISSING`);
    missingRequired++;
  } else if (value.includes('your_') || value.includes('_here')) {
    console.log(`⚠️  ${varName} - PLACEHOLDER (needs real value)`);
    missingRequired++;
  } else {
    console.log(`✅ ${varName} - SET`);
  }
});

console.log('\nOptional Variables:');
console.log('==================');

optionalVars.forEach(varName => {
  const value = process.env[varName];
  if (!value) {
    console.log(`⚠️  ${varName} - NOT SET`);
    missingOptional++;
  } else if (value.includes('your_') || value.includes('_here')) {
    console.log(`⚠️  ${varName} - PLACEHOLDER`);
    missingOptional++;
  } else {
    console.log(`✅ ${varName} - SET`);
  }
});

console.log('\nSummary:');
console.log('========');

if (missingRequired === 0) {
  console.log('✅ All required variables are configured!');
  
  if (missingOptional > 0) {
    console.log(`⚠️  ${missingOptional} optional variable(s) not set - some features may be limited`);
  }
  
  console.log('\n🚀 Run "npm run test:integrations" for full integration testing');
} else {
  console.log(`❌ ${missingRequired} required variable(s) missing or using placeholders`);
  console.log('\n📋 Next steps:');
  console.log('1. Check PRODUCTION-SETUP-GUIDE.md for credential setup instructions');
  console.log('2. Update your .env file with real values');
  console.log('3. Run this script again to verify');
}

process.exit(missingRequired > 0 ? 1 : 0);