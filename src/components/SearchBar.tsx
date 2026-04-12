import { useRef, useEffect, useCallback } from 'preact/hooks';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBar({ value, onChange }: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInput = useCallback(
    (e: Event) => {
      const val = (e.target as HTMLInputElement).value;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onChange(val), 300);
    },
    [onChange],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div class="relative">
      {/* Search icon */}
      <svg
        class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>

      <input
        ref={inputRef}
        type="text"
        defaultValue={value}
        onInput={handleInput}
        placeholder="Search stories..."
        class="w-full pl-10 pr-10 py-2.5 rounded-lg bg-white border border-slate/20 text-charcoal text-sm
               placeholder:text-slate/50 focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold"
        aria-label="Search stories"
      />

      {/* Clear button */}
      {value && (
        <button
          onClick={() => {
            onChange('');
            if (inputRef.current) inputRef.current.value = '';
          }}
          class="absolute right-3 top-1/2 -translate-y-1/2 text-slate hover:text-charcoal"
          aria-label="Clear search"
        >
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
