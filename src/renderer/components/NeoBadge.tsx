import React from 'react';

export interface NeoBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

export const NeoBadge: React.FC<NeoBadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
  children,
  ...props
}) => {
  let variantClass = 'badge-neutral';
  if (variant === 'primary') variantClass = 'badge-primary';
  else if (variant === 'success') variantClass = 'badge-success';
  else if (variant === 'warning') variantClass = 'badge-warning';
  else if (variant === 'danger') variantClass = 'badge-danger';

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`neo-badge ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};

export default NeoBadge;
