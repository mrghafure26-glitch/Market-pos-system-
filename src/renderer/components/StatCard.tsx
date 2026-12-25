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
      className={`stat-card ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="stat-label">{label}</span>
        {icon && (
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#FFFFFF',
            }}
          >
            {icon}
          </div>
        )}
      </div>
      <div className="stat-value tabular-nums">
        {value}
      </div>
      {sublabel && (
        <div
          className="text-xs mt-1.5 font-medium flex items-center gap-1"
          style={{ color: '#CBD5E1' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: accentColor === 'var(--color-primary)' ? '#FFFFFF' : accentColor }}
          />
          <span>{sublabel}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
