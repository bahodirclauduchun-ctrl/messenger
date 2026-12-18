import { Search, X } from 'lucide-react';
import { t } from '../locales';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  autoFocus?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder = t.sidebar.searchPlaceholder,
  label = t.sidebar.searchLabel,
  autoFocus,
}: SearchInputProps) {
  return (
    <div className="relative flex h-11 items-center rounded-xl bg-field transition-shadow duration-150 focus-within:ring-2 focus-within:ring-accent/60">
      <Search size={18} className="pointer-events-none absolute left-3.5 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && value && (e.stopPropagation(), onChange(''))}
        placeholder={placeholder}
        aria-label={label}
        className="h-full w-full rounded-xl bg-transparent pr-10 pl-10 text-sm text-text placeholder:text-subtle focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t.sidebar.clearSearch}
          className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-field-hover hover:text-text"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
