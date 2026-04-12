import type { Category } from '../lib/config';

interface Props {
  categories: readonly string[];
  active: string;
  onChange: (category: string) => void;
}

export default function CategoryFilter({ categories, active, onChange }: Props) {
  return (
    <div class="flex gap-2 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          class={`
            flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium capitalize transition-colors
            ${
              active === cat
                ? 'bg-gold text-black'
                : 'bg-white text-slate hover:bg-sand hover:text-charcoal border border-slate/20'
            }
          `}
        >
          {cat === 'all' ? 'All' : cat}
        </button>
      ))}
    </div>
  );
}
