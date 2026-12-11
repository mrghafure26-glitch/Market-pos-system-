import React, { forwardRef } from 'react';

export interface NeoSelectOption {
  value: string | number;
  label: string;
}

export interface NeoSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: NeoSelectOption[];
  containerClassName?: string;
}

export const NeoSelect = forwardRef<HTMLSelectElement, NeoSelectProps>(
  ({ label, error, options, children, containerClassName = '', className = '', ...props }, ref) => {
    return (
      <div className={`space-y-1 w-full ${containerClassName}`}>
        {label && (
          <label className="block text-xs font-bold text-secondary">
            {label}
          </label>
        )}
        <select
          ref={ref}
          className={`neo-select ${
            error ? 'border-danger' : ''
          } ${className}`}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        {error && <p className="text-xs font-bold text-danger mt-1">{error}</p>}
      </div>
    );
  }
);

NeoSelect.displayName = 'NeoSelect';

export default NeoSelect;
