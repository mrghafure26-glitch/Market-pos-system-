import React from 'react';

export interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string | React.ReactNode;
  icon?: React.ReactNode;
  accentColor?: string;
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accentColor = 'var(--color-primary)',
  onClick,
  className = '',
}) => {
  return (
    <div
      onClick={onClick}
      className={`stat-card ${onClick ? 'cursor-pointer hover:border-primary' : ''} ${className}`}
      style={{
        borderRight: `4px solid ${accentColor}`,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        {icon && (
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center neo-inset-sm text-sm"
            style={{ color: accentColor }}
          >
            {icon}
          </div>
        )}
      </div>
      <div className="stat-value" style={{ color: accentColor }}>
        {value}
      </div>
      {sublabel && (
        <div className="text-xs text-secondary mt-1 font-semibold flex items-center gap-1">
          {sublabel}
        </div>
      )}
    </div>
  );
};

export default StatCard;
