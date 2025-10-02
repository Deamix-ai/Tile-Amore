import DOMPurify from 'dompurify';
import { z } from 'zod';

// Security utilities for input sanitization and validation

/**
 * Sanitize HTML content to prevent XSS attacks
 */
export const sanitizeHTML = (dirty: string, options?: any): string => {
  if (typeof window === 'undefined') {
    // Server-side: return plain text
    return dirty.replace(/<[^>]*>/g, '');
  }

  const defaultConfig = {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'i', 'ul', 'ol', 'li', 'a'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    ALLOW_DATA_ATTR: false,
    ...options
  };

  return DOMPurify.sanitize(dirty, defaultConfig) as unknown as string;
};

/**
 * Sanitize plain text input
 */
export const sanitizeInput = (input: string, maxLength: number = 1000): string => {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML
    .replace(/javascript:/gi, '') // Remove javascript: protocols
    .replace(/on\w+=/gi, '') // Remove event handlers
    .slice(0, maxLength);
};

/**
 * Validate and sanitize email addresses
 */
export const sanitizeEmail = (email: string): string => {
  return email
    .toLowerCase()
    .trim()
    .replace(/[^\w@.-]/g, ''); // Only allow word chars, @, ., and -
};

/**
 * Validate phone numbers (basic)
 */
export const sanitizePhone = (phone: string): string => {
  return phone
    .replace(/[^\d+\-\s()]/g, '') // Only allow digits, +, -, spaces, and parentheses
    .trim();
};

/**
 * Rate limiting utility
 */
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  
  constructor(
    private maxRequests: number = 100,
    private windowMs: number = 15 * 60 * 1000 // 15 minutes
  ) {}

  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    if (!this.requests.has(identifier)) {
      this.requests.set(identifier, [now]);
      return true;
    }
    
    const requests = this.requests.get(identifier)!;
    
    // Remove old requests outside the window
    const validRequests = requests.filter(time => time > windowStart);
    
    if (validRequests.length >= this.maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(identifier, validRequests);
    
    return true;
  }
  
  getRemainingRequests(identifier: string): number {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    if (!this.requests.has(identifier)) {
      return this.maxRequests;
    }
    
    const requests = this.requests.get(identifier)!;
    const validRequests = requests.filter(time => time > windowStart);
    
    return Math.max(0, this.maxRequests - validRequests.length);
  }
}

// Global rate limiter instance
export const rateLimiter = new RateLimiter();

/**
 * Validation schemas using Zod
 */
export const validationSchemas = {
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(254, 'Email too long'),
    
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name contains invalid characters'),
    
  phone: z.string()
    .min(1, 'Phone number is required')
    .regex(/^[\d+\-\s()]{7,20}$/, 'Invalid phone number format'),
    
  message: z.string()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message too long'),
    
  postcode: z.string()
    .regex(/^[A-Z]{1,2}[0-9][A-Z0-9]?\s?[0-9][A-Z]{2}$/i, 'Invalid UK postcode'),
    
  url: z.string()
    .url('Invalid URL format')
    .refine(url => {
      try {
        const parsed = new URL(url);
        return ['http:', 'https:'].includes(parsed.protocol);
      } catch {
        return false;
      }
    }, 'Only HTTP(S) URLs are allowed'),
};

/**
 * Form validation utility
 */
export const validateForm = <T>(schema: z.ZodSchema<T>, data: any): {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
} => {
  try {
    const validData = schema.parse(data);
    return { success: true, data: validData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach(err => {
        if (err.path.length > 0) {
          errors[err.path[0].toString()] = err.message;
        }
      });
      return { success: false, errors };
    }
    return { success: false, errors: { general: 'Validation failed' } };
  }
};

/**
 * CSRF token utility
 */
export const generateCSRFToken = (): string => {
  if (typeof window === 'undefined') return '';
  
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

export const validateCSRFToken = (token: string, storedToken: string): boolean => {
  return token === storedToken && token.length === 64;
};

/**
 * Content Security Policy utilities
 */
export const generateNonce = (): string => {
  if (typeof window === 'undefined') return '';
  
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array));
};

/**
 * Secure headers for Astro responses
 */
export const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

/**
 * Environment variable validation
 */
export const validateEnvVars = () => {
  const requiredVars = [
    'PUBLIC_SITE_URL',
    'GA4_MEASUREMENT_ID',
  ];
  
  const missing = requiredVars.filter(varName => !import.meta.env[varName]);
  
  if (missing.length > 0) {
    console.warn('Missing environment variables:', missing);
  }
  
  return missing;
};

/**
 * IP address validation and extraction
 */
export const getClientIP = (request: Request): string => {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  return cfConnectingIP || realIP || forwarded?.split(',')[0] || 'unknown';
};

/**
 * Secure cookie options
 */
export const secureCookieOptions = {
  httpOnly: true,
  secure: import.meta.env.PROD,
  sameSite: 'strict' as const,
  maxAge: 30 * 24 * 60 * 60, // 30 days
  path: '/',
};

/**
 * Password strength validation
 */
export const validatePasswordStrength = (password: string): {
  score: number;
  feedback: string[];
} => {
  const feedback: string[] = [];
  let score = 0;
  
  if (password.length >= 8) score++;
  else feedback.push('Password should be at least 8 characters long');
  
  if (/[a-z]/.test(password)) score++;
  else feedback.push('Password should contain lowercase letters');
  
  if (/[A-Z]/.test(password)) score++;
  else feedback.push('Password should contain uppercase letters');
  
  if (/\d/.test(password)) score++;
  else feedback.push('Password should contain numbers');
  
  if (/[^a-zA-Z\d]/.test(password)) score++;
  else feedback.push('Password should contain special characters');
  
  return { score, feedback };
};