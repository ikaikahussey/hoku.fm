/**
 * Netlify serverless function: /.netlify/functions/stories
 *
 * Reads published stories from the Airtable "Stories" table and returns JSON
 * matching the shape expected by the NewsFeed Preact component.
 *
 * Query params:
 *   ?category=politics   Filter by category
 *   ?q=search+term       Search headlines
 *   ?limit=30            Max results (default 30, max 100)
 */

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY || '';
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID || '';
const AIRTABLE_ROOT = 'https://api.airtable.com/v0';

// Simple in-memory cache (persists within a single function instance)
const CACHE = { data: null, timestamp: 0, TTL: 60_000 };

function tableUrl(table) {
  return `${AIRTABLE_ROOT}/${AIRTABLE_BASE_ID}/${encodeURIComponent(table)}`;
}

function recordToStory(record) {
  const f = record.fields || {};
  let sources = [];
  try {
    sources = typeof f.Sources === 'string' ? JSON.parse(f.Sources) : [];
  } catch {
    sources = [];
  }

  return {
    id: f.Cluster_ID || record.id,
    headline: f.Headline || f.Auto_Headline || '',
    autoHeadline: f.Auto_Headline || '',
    category: (f.Category || 'general').toLowerCase(),
    editorialNote: f.Editorial_Note || null,
    featured: Boolean(f.Featured),
    sources,
    sourceCount: f.Source_Count || sources.length,
    publishedAt: f.Published_At || '',
    firstSeen: f.First_Seen || '',
  };
}

async function fetchFromAirtable() {
  if (!AIRTABLE_API_KEY || !AIRTABLE_BASE_ID) {
    return { stories: [], error: 'Airtable not configured' };
  }

  const params = new URLSearchParams({
    filterByFormula: "{Status} = 'published'",
    'sort[0][field]': 'Featured',
    'sort[0][direction]': 'desc',
    'sort[1][field]': 'Published_At',
    'sort[1][direction]': 'desc',
    maxRecords: '100',
  });

  const res = await fetch(`${tableUrl('Stories')}?${params}`, {
    headers: {
      Authorization: `Bearer ${AIRTABLE_API_KEY}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Airtable responded with ${res.status}`);
  }

  const data = await res.json();
  return { stories: (data.records || []).map(recordToStory) };
}

function filterStories(stories, { category, query, limit }) {
  let filtered = stories;

  if (category && category !== 'all') {
    filtered = filtered.filter((s) => s.category === category.toLowerCase());
  }

  if (query) {
    const q = query.toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.headline.toLowerCase().includes(q) ||
        s.sources.some(
          (src) =>
            src.title?.toLowerCase().includes(q) ||
            src.sourceName?.toLowerCase().includes(q),
        ),
    );
  }

  return filtered.slice(0, limit);
}

function buildTags(stories) {
  const tags = new Set(['all']);
  for (const s of stories) {
    if (s.category) tags.add(s.category);
  }
  return Array.from(tags);
}

export default async function handler(req) {
  // Only allow GET
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const url = new URL(req.url);
  const category = url.searchParams.get('category') || 'all';
  const query = url.searchParams.get('q') || '';
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '30', 10), 1), 100);

  const responseHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=120, stale-while-revalidate=300',
  };

  let allStories;

  // Check cache
  if (CACHE.data && Date.now() - CACHE.timestamp < CACHE.TTL) {
    allStories = CACHE.data;
  } else {
    try {
      const result = await fetchFromAirtable();
      if (result.error) {
        return new Response(
          JSON.stringify({
            stories: [],
            tags: ['all'],
            meta: { total: 0, returned: 0, error: result.error },
          }),
          { status: 200, headers: responseHeaders },
        );
      }
      allStories = result.stories;
      CACHE.data = allStories;
      CACHE.timestamp = Date.now();
    } catch (err) {
      // Serve stale cache if available
      if (CACHE.data) {
        allStories = CACHE.data;
      } else {
        return new Response(
          JSON.stringify({
            stories: [],
            tags: ['all'],
            meta: { total: 0, returned: 0, error: err.message },
          }),
          { status: 200, headers: responseHeaders },
        );
      }
    }
  }

  const filtered = filterStories(allStories, { category, query, limit });

  return new Response(
    JSON.stringify({
      stories: filtered,
      tags: buildTags(allStories),
      meta: {
        total: allStories.length,
        returned: filtered.length,
        category,
        lastUpdated: new Date().toISOString(),
      },
    }),
    { status: 200, headers: responseHeaders },
  );
}

export const config = {
  path: '/.netlify/functions/stories',
};
