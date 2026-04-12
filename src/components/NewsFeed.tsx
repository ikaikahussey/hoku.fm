import { useState, useEffect, useCallback } from 'preact/hooks';
import NewsCard from './NewsCard';
import type { StoryData } from './NewsCard';
import SearchBar from './SearchBar';
import CategoryFilter from './CategoryFilter';
import { CATEGORIES, API } from '../lib/config';

export default function NewsFeed() {
  const [stories, setStories] = useState<StoryData[]>([]);
  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStories = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    setError(null);

    const params = new URLSearchParams({ limit: '30' });
    if (category !== 'all') params.set('category', category);
    if (searchQuery) params.set('q', searchQuery);

    try {
      const res = await fetch(`${API.storiesEndpoint}?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStories(data.stories ?? []);
    } catch (err) {
      setError('Feed temporarily unavailable');
    } finally {
      setLoading(false);
    }
  }, [category, searchQuery]);

  // Fetch on mount and when filters change
  useEffect(() => {
    fetchStories(true);
  }, [fetchStories]);

  // Auto-refresh
  useEffect(() => {
    const timer = setInterval(() => fetchStories(false), API.refreshInterval);
    return () => clearInterval(timer);
  }, [fetchStories]);

  return (
    <div>
      {/* Toolbar */}
      <div class="flex flex-col sm:flex-row gap-4 mb-6">
        <div class="flex-1">
          <CategoryFilter
            categories={CATEGORIES}
            active={category}
            onChange={setCategory}
          />
        </div>
        <div class="sm:w-64">
          <SearchBar value={searchQuery} onChange={setSearchQuery} />
        </div>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} class="bg-white rounded-lg p-5 border border-slate/10 animate-pulse">
              <div class="flex gap-2 mb-3">
                <div class="h-4 w-16 bg-slate/10 rounded" />
                <div class="h-4 w-12 bg-slate/10 rounded" />
              </div>
              <div class="h-5 bg-slate/10 rounded mb-2 w-full" />
              <div class="h-5 bg-slate/10 rounded mb-3 w-3/4" />
              <div class="h-4 bg-slate/10 rounded w-full mb-1" />
              <div class="h-4 bg-slate/10 rounded w-2/3" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div class="text-center py-16">
          <p class="text-slate mb-4">{error}</p>
          <button
            onClick={() => fetchStories(true)}
            class="btn-primary text-sm"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && stories.length === 0 && (
        <div class="text-center py-16">
          <p class="text-slate text-lg mb-2">No stories yet</p>
          <p class="text-slate/60 text-sm">
            {searchQuery
              ? `No results for "${searchQuery}"`
              : 'Check back soon for the latest Hawai\u02BBi news.'}
          </p>
        </div>
      )}

      {/* Stories grid */}
      {!loading && !error && stories.length > 0 && (
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stories.map((story, i) => (
            <div
              key={story.id}
              class={story.featured || i === 0 ? 'md:col-span-2' : ''}
            >
              <NewsCard story={story} featured={story.featured || i === 0} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
