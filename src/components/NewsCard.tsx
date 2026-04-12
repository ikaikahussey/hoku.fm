import { useState } from 'preact/hooks';

export interface StoryData {
  id: string;
  headline: string;
  category: string;
  editorialNote: string | null;
  featured: boolean;
  sources: {
    title: string;
    url: string;
    summary: string;
    sourceName: string;
    publishedAt: string;
  }[];
  sourceCount: number;
  publishedAt: string;
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return '';
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;

  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;

  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

const CATEGORY_COLORS: Record<string, string> = {
  politics: 'bg-blue-100 text-blue-800',
  business: 'bg-emerald-100 text-emerald-800',
  environment: 'bg-green-100 text-green-800',
  community: 'bg-purple-100 text-purple-800',
  emergency: 'bg-red-100 text-red-800',
  military: 'bg-gray-100 text-gray-800',
  general: 'bg-gray-100 text-gray-600',
};

interface Props {
  story: StoryData;
  featured?: boolean;
}

export default function NewsCard({ story, featured = false }: Props) {
  const [showSources, setShowSources] = useState(false);
  const primarySource = story.sources[0];
  const primaryUrl = primarySource?.url ?? '#';
  const primarySourceName = primarySource?.sourceName ?? 'Unknown';
  const summary = primarySource?.summary ?? '';
  const categoryColor = CATEGORY_COLORS[story.category] ?? CATEGORY_COLORS.general;

  return (
    <article
      class={`
        bg-white rounded-lg p-5 transition-shadow hover:shadow-md
        ${featured ? 'border-l-4 border-gold' : 'border border-slate/10'}
      `}
    >
      {/* Category + time */}
      <div class="flex items-center gap-2 mb-2">
        <span class={`category-badge ${categoryColor}`}>
          {story.category}
        </span>
        <span class="text-xs text-slate">{timeAgo(story.publishedAt)}</span>
        {story.sourceCount > 1 && (
          <span class="text-xs text-slate bg-sand px-2 py-0.5 rounded-full font-medium">
            {story.sourceCount} sources
          </span>
        )}
      </div>

      {/* Headline */}
      <h3 class={`font-bold text-black leading-snug mb-2 ${featured ? 'text-xl' : 'text-base'}`}>
        <a
          href={primaryUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-gold transition-colors"
        >
          {story.headline}
        </a>
      </h3>

      {/* Summary */}
      {summary && (
        <p class="text-sm text-slate leading-relaxed mb-3 line-clamp-2">
          {summary}
        </p>
      )}

      {/* Editorial note */}
      {story.editorialNote && (
        <p class="text-sm italic text-charcoal/70 border-l-2 border-gold/50 pl-3 mb-3">
          {story.editorialNote}
          <span class="text-xs text-slate ml-1">— Hoku.fm</span>
        </p>
      )}

      {/* Source attribution */}
      <div class="flex items-center justify-between">
        <span class="text-xs text-slate">
          {primarySourceName}
        </span>

        {/* Multi-source expandable list */}
        {story.sourceCount > 1 && (
          <button
            onClick={() => setShowSources(!showSources)}
            class="text-xs text-gold hover:text-yellow-600 font-medium"
          >
            {showSources ? 'Hide sources' : `View all ${story.sourceCount} sources`}
          </button>
        )}
      </div>

      {/* Expanded sources */}
      {showSources && story.sources.length > 1 && (
        <ul class="mt-3 pt-3 border-t border-slate/10 space-y-1.5">
          {story.sources.map((src, i) => (
            <li key={i} class="flex items-center gap-2 text-xs">
              <span class="w-1.5 h-1.5 rounded-full bg-gold flex-shrink-0" />
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                class="text-charcoal hover:text-gold truncate"
              >
                {src.sourceName}: {src.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
