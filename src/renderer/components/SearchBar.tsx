import React from 'react';

export interface SearchBarProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'گەڕان...',
  onClear,
  className = '',
  autoFocus = false,
}) => {
  return (
    <div className={`relative flex items-center ${className}`}>
      <span className="absolute right-3.5 text-muted pointer-events-none text-sm select-none">
        🔍
      </span>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="neo-input pr-10 pl-9 py-2 text-sm w-full"
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute left-3 text-muted hover:text-danger text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center neo-raised-xs"
          title="سڕینەوەی دەق"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default SearchBar;
