import React from 'react';

export interface NeoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'raised' | 'inset' | 'flat' | 'raised-sm' | 'raised-lg';
  className?: string;
  children: React.ReactNode;
}

export const NeoCard: React.FC<NeoCardProps> = ({
  variant = 'raised',
  className = '',
  children,
  ...props
}) => {
  let shadowClass = 'neo-raised';
  if (variant === 'inset') shadowClass = 'neo-inset-sm';
  else if (variant === 'raised-sm') shadowClass = 'neo-raised-sm';
  else if (variant === 'raised-lg') shadowClass = 'neo-raised-lg';
  else if (variant === 'flat') shadowClass = '';

  return (
    <div
      className={`bg-surface rounded-2xl border border-[rgba(255,255,255,0.7)] ${shadowClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default NeoCard;
