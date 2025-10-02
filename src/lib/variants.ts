import { cva, type VariantProps } from 'class-variance-authority';
import { clsx, type ClassValue } from 'clsx';

// Utility function to merge classes
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

// Button component variants - UNIFIED DESIGN SYSTEM
export const buttonVariants = cva(
  'inline-flex items-center justify-center font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        // Primary - Main brand actions (Add to Cart, Submit, etc.)
        primary: 'bg-accent text-white hover:bg-accent-hover shadow-sm hover:shadow-md',
        
        // Secondary - Supporting actions (View Details, Cancel, etc.)
        secondary: 'bg-surface border border-border text-text hover:bg-surface-secondary hover:border-accent',
        
        // Outline - Sample buttons, optional actions
        outline: 'border border-accent text-accent bg-background hover:bg-ink hover:text-white hover:border-ink',
        
        // Ghost - Subtle actions (Clear, Reset, etc.)
        ghost: 'text-accent hover:bg-accent/10 hover:text-accent-hover',
        
        // Destructive - Delete, Remove actions
        destructive: 'bg-error text-white hover:bg-error/90 shadow-sm',
        
        // Link - Text-like buttons
        link: 'text-accent underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        sm: 'h-8 px-3 text-sm rounded-md',
        md: 'h-10 px-4 py-2 rounded-lg',
        lg: 'h-12 px-6 py-3 text-lg rounded-lg',
        xl: 'h-14 px-8 py-4 text-xl rounded-lg',
        icon: 'h-10 w-10 rounded-full p-2',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;

// Card component variants
export const cardVariants = cva(
  'rounded-lg border bg-background text-text shadow-sm',
  {
    variants: {
      variant: {
        default: 'border-border',
        outlined: 'border-2 border-accent',
        elevated: 'shadow-lg border-border',
        flat: 'shadow-none border-transparent bg-surface',
      },
      padding: {
        none: 'p-0',
        sm: 'p-3',
        default: 'p-6',
        lg: 'p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'default',
    },
  }
);

export type CardVariants = VariantProps<typeof cardVariants>;

// Input component variants
export const inputVariants = cva(
  'flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-border focus-visible:border-accent',
        error: 'border-error focus-visible:border-error focus-visible:ring-error',
        success: 'border-success focus-visible:border-success focus-visible:ring-success',
      },
      size: {
        sm: 'h-8 px-2 text-xs',
        default: 'h-10 px-3',
        lg: 'h-12 px-4 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export type InputVariants = VariantProps<typeof inputVariants>;

// Badge component variants
export const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-accent text-white',
        secondary: 'border-transparent bg-surface text-text-secondary',
        destructive: 'border-transparent bg-error text-white',
        success: 'border-transparent bg-success text-white',
        warning: 'border-transparent bg-warning text-white',
        outline: 'text-text border-border',
      },
      size: {
        sm: 'text-xs px-2 py-0.5',
        default: 'text-sm px-2.5 py-0.5',
        lg: 'text-base px-3 py-1',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;

// Alert component variants
export const alertVariants = cva(
  'relative w-full rounded-lg border p-4',
  {
    variants: {
      variant: {
        default: 'bg-background text-text border-border',
        destructive: 'border-error/50 text-error bg-error/5',
        success: 'border-success/50 text-success bg-success/5',
        warning: 'border-warning/50 text-warning bg-warning/5',
        info: 'border-info/50 text-info bg-info/5',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export type AlertVariants = VariantProps<typeof alertVariants>;

// Typography variants
export const headingVariants = cva(
  'font-serif font-bold text-text',
  {
    variants: {
      size: {
        h1: 'text-4xl sm:text-5xl lg:text-6xl',
        h2: 'text-3xl sm:text-4xl lg:text-5xl',
        h3: 'text-2xl sm:text-3xl lg:text-4xl',
        h4: 'text-xl sm:text-2xl lg:text-3xl',
        h5: 'text-lg sm:text-xl lg:text-2xl',
        h6: 'text-base sm:text-lg lg:text-xl',
      },
      variant: {
        default: 'text-text',
        accent: 'text-accent',
        muted: 'text-text-secondary',
      },
    },
    defaultVariants: {
      size: 'h1',
      variant: 'default',
    },
  }
);

export type HeadingVariants = VariantProps<typeof headingVariants>;

// Text variants
export const textVariants = cva(
  'font-sans',
  {
    variants: {
      size: {
        xs: 'text-xs',
        sm: 'text-sm',
        base: 'text-base',
        lg: 'text-lg',
        xl: 'text-xl',
        '2xl': 'text-2xl',
      },
      variant: {
        default: 'text-text',
        secondary: 'text-text-secondary',
        muted: 'text-text-muted',
        accent: 'text-accent',
        error: 'text-error',
        success: 'text-success',
        warning: 'text-warning',
      },
      weight: {
        normal: 'font-normal',
        medium: 'font-medium',
        semibold: 'font-semibold',
        bold: 'font-bold',
      },
    },
    defaultVariants: {
      size: 'base',
      variant: 'default',
      weight: 'normal',
    },
  }
);

export type TextVariants = VariantProps<typeof textVariants>;

// Container variants
export const containerVariants = cva(
  'mx-auto px-4',
  {
    variants: {
      size: {
        sm: 'max-w-2xl',
        md: 'max-w-4xl',
        lg: 'max-w-6xl',
        xl: 'max-w-7xl',
        full: 'max-w-full',
      },
      padding: {
        none: 'px-0',
        sm: 'px-2',
        default: 'px-4',
        lg: 'px-6',
        xl: 'px-8',
      },
    },
    defaultVariants: {
      size: 'xl',
      padding: 'default',
    },
  }
);

export type ContainerVariants = VariantProps<typeof containerVariants>;

// Grid variants
export const gridVariants = cva(
  'grid gap-4',
  {
    variants: {
      cols: {
        1: 'grid-cols-1',
        2: 'grid-cols-1 md:grid-cols-2',
        3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
        5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
        6: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
      },
      gap: {
        sm: 'gap-2',
        default: 'gap-4',
        lg: 'gap-6',
        xl: 'gap-8',
      },
    },
    defaultVariants: {
      cols: 3,
      gap: 'default',
    },
  }
);

export type GridVariants = VariantProps<typeof gridVariants>;