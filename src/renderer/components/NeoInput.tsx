import React, { forwardRef } from 'react';

export interface NeoInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  containerClassName?: string;
}

export const NeoInput = forwardRef<HTMLInputElement, NeoInputProps>(
  ({ label, error, icon, containerClassName = '', className = '', ...props }, ref) => {
    return (
      <div className={`space-y-1 w-full ${containerClassName}`}>
        {label && (
          <label className="block text-xs font-bold text-secondary">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute right-3 text-muted pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={`neo-input ${icon ? 'pr-10' : ''} ${
              error ? 'border-danger focus:border-danger' : ''
            } ${className}`}
            {...props}
          />
        </div>
        {error && <p className="text-xs font-bold text-danger mt-1">{error}</p>}
      </div>
    );
  }
);

NeoInput.displayName = 'NeoInput';

export default NeoInput;
