import React from 'react';

interface FormFieldProps {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  helpText?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  required = false,
  children,
  helpText
}) => {
  const fieldId = `field-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = `${fieldId}-error`;
  const helpId = `${fieldId}-help`;
  
  return (
    <div className="form-field mb-4">
      <label htmlFor={fieldId} className="block text-sm font-medium text-text mb-2">
        {label}
        {required && (
          <span className="text-error ml-1" aria-label="required">*</span>
        )}
      </label>
      
      {helpText && (
        <p id={helpId} className="text-sm text-text-secondary mb-2">
          {helpText}
        </p>
      )}
      
{React.cloneElement(children as React.ReactElement<any>, {
        id: fieldId,
        'aria-describedby': [
          error ? errorId : null,
          helpText ? helpId : null
        ].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? 'true' : 'false',
        className: `${(children as React.ReactElement<any>).props.className || ''} ${
          error ? 'border-error focus:border-error focus:ring-error' : 'border-border focus:border-accent focus:ring-accent'
        }`.trim()
      })}
      
      {error && (
        <div id={errorId} className="text-error text-sm mt-1" role="alert">
          <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}
    </div>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: 'default' | 'error';
}

export const Input: React.FC<InputProps> = ({
  variant = 'default',
  className = '',
  ...props
}) => {
  const baseClasses = 'block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors';
  const variantClasses = {
    default: 'border-border focus:border-accent focus:ring-accent',
    error: 'border-error focus:border-error focus:ring-error'
  };
  
  return (
    <input
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  variant?: 'default' | 'error';
}

export const Textarea: React.FC<TextareaProps> = ({
  variant = 'default',
  className = '',
  ...props
}) => {
  const baseClasses = 'block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors resize-vertical';
  const variantClasses = {
    default: 'border-border focus:border-accent focus:ring-accent',
    error: 'border-error focus:border-error focus:ring-error'
  };
  
  return (
    <textarea
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  variant?: 'default' | 'error';
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
}

export const Select: React.FC<SelectProps> = ({
  variant = 'default',
  className = '',
  options,
  placeholder,
  ...props
}) => {
  const baseClasses = 'block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors bg-white';
  const variantClasses = {
    default: 'border-border focus:border-accent focus:ring-accent',
    error: 'border-error focus:border-error focus:ring-error'
  };
  
  return (
    <select
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option 
          key={option.value} 
          value={option.value} 
          disabled={option.disabled}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
};