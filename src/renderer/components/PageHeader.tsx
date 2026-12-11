import React from 'react';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
  className = '',
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border ${className}`}>
      <div className="flex items-center gap-3.5">
        {icon && (
          <div className="w-11 h-11 rounded-2xl neo-raised-sm flex items-center justify-center text-primary text-xl border border-[rgba(255,255,255,0.8)] flex-shrink-0">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-text tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs sm:text-sm text-secondary font-medium mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
};

export default PageHeader;
