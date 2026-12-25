import React from 'react';

export interface NeoButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'inset';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
  loading?: boolean;
}

export const NeoButton: React.FC<NeoButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  icon,
  iconPosition = 'start',
  loading = false,
  className = '',
  disabled,
  children,
  ...props
}) => {
  let variantClass = 'neo-btn-secondary';
  if (variant === 'primary') variantClass = 'neo-btn-primary';
  else if (variant === 'success') variantClass = 'neo-btn-success';
  else if (variant === 'danger') variantClass = 'neo-btn-danger';
  else if (variant === 'ghost') variantClass = 'bg-transparent text-secondary hover:bg-surface-hover';
  else if (variant === 'inset') variantClass = 'bg-surface neo-inset-sm text-primary';

  let sizeClass = 'px-4 py-2 text-sm min-h-[42px]';
  if (size === 'sm') sizeClass = 'px-3 py-1.5 text-xs min-h-[40px]';
  else if (size === 'lg') sizeClass = 'px-6 py-3 text-base min-h-[48px]';

  return (
    <button
      disabled={disabled || loading}
      className={`neo-btn ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="inline-block animate-spin">⏳</span>
      ) : (
        icon && iconPosition === 'start' && <span className="flex-shrink-0">{icon}</span>
      )}
      {children && <span>{children}</span>}
      {!loading && icon && iconPosition === 'end' && <span className="flex-shrink-0">{icon}</span>}
    </button>
  );
};

export default NeoButton;
