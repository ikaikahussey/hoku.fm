/**
 * Airtable REST API client.
 *
 * Used by the Netlify serverless function and (optionally) at Astro build time.
 * All functions degrade gracefully when credentials are missing or Airtable is
 * unreachable — they return empty results, never throw.
 */

const AIRTABLE_API_KEY = import.meta.env.AIRTABLE_API_KEY ?? process.env.AIRTABLE_API_KEY ?? '';
const AIRTABLE_BASE_ID = import.meta.env.AIRTABLE_BASE_ID ?? process.env.AIRTABLE_BASE_ID ?? '';
const AIRTABLE_ROOT = 'https://api.airtable.com/v0';

function headers() {
  return {
    Authorization: `Bearer ${AIRTABLE_API_KEY}`,
    'Content-Type': 'application/json',
  };
}

function tableUrl(table: string) {
  return `${AIRTABLE_ROOT}/${AIRTABLE_BASE_ID}/${encodeURIComponent(table)}`;
}

function isConfigured(): boolean {
  return AIRTABLE_API_KEY.length > 0 && AIRTABLE_BASE_ID.length > 0;
}

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

export interface Story {
  id: string;
  headline: string;
  autoHeadline: string;
  category: string;
  editorialNote: string | null;
  featured: boolean;
  sources: SourceArticle[];
  sourceCount: number;
  publishedAt: string;
  firstSeen: string;
}

export interface SourceArticle {
  title: string;
  url: string;
  summary: string;
  sourceName: string;
  publishedAt: string;
}

interface FetchStoriesOptions {
  category?: string;
  query?: string;
  limit?: number;
}

export async function fetchPublishedStories(
  options: FetchStoriesOptions = {},
): Promise<{ stories: Story[]; error?: string }> {
  if (!isConfigured()) {
    return { stories: [], error: 'Airtable not configured' };
  }

  const { category, query, limit = 30 } = options;

  let formula = "{Status} = 'published'";
  if (category && category !== 'all') {
    formula = `AND({Status} = 'published', {Category} = '${category}')`;
  }
  if (query) {
    const safe = query.replace(/'/g, "\\'");
    formula = `AND({Status} = 'published', FIND(LOWER('${safe}'), LOWER({Headline})))`;
  }

  const params = new URLSearchParams({
    filterByFormula: formula,
    'sort[0][field]': 'Featured',
    'sort[0][direction]': 'desc',
    'sort[1][field]': 'Published_At',
    'sort[1][direction]': 'desc',
    maxRecords: String(limit),
  });

  try {
    const res = await fetch(`${tableUrl('Stories')}?${params}`, { headers: headers() });
    if (!res.ok) {
      return { stories: [], error: `Airtable ${res.status}` };
    }

    const data = await res.json();
    const stories: Story[] = (data.records ?? []).map(recordToStory);
    return { stories };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { stories: [], error: msg };
  }
}

function recordToStory(record: Record<string, unknown>): Story {
  const f = record.fields as Record<string, unknown>;
  let sources: SourceArticle[] = [];
  try {
    sources = typeof f.Sources === 'string' ? JSON.parse(f.Sources) : [];
  } catch {
    sources = [];
  }

  return {
    id: (f.Cluster_ID as string) ?? (record.id as string),
    headline: (f.Headline as string) ?? (f.Auto_Headline as string) ?? '',
    autoHeadline: (f.Auto_Headline as string) ?? '',
    category: (f.Category as string) ?? 'general',
    editorialNote: (f.Editorial_Note as string) ?? null,
    featured: Boolean(f.Featured),
    sources,
    sourceCount: (f.Source_Count as number) ?? sources.length,
    publishedAt: (f.Published_At as string) ?? '',
    firstSeen: (f.First_Seen as string) ?? '',
  };
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export interface TeamMember {
  name: string;
  title: string;
  bio: string;
  photoUrl: string | null;
  order: number;
}

export async function fetchTeam(): Promise<TeamMember[]> {
  if (!isConfigured()) return [];
  try {
    const params = new URLSearchParams({
      'sort[0][field]': 'Order',
      'sort[0][direction]': 'asc',
    });
    const res = await fetch(`${tableUrl('Team')}?${params}`, { headers: headers() });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.records ?? []).map((r: Record<string, unknown>) => {
      const f = r.fields as Record<string, unknown>;
      const photos = f.Photo as Array<{ url: string }> | undefined;
      return {
        name: (f.Name as string) ?? '',
        title: (f.Title as string) ?? '',
        bio: (f.Bio as string) ?? '',
        photoUrl: photos?.[0]?.url ?? null,
        order: (f.Order as number) ?? 0,
      };
    });
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Contact form submissions
// ---------------------------------------------------------------------------

export async function submitContactForm(data: {
  name: string;
  company: string;
  email: string;
  message: string;
}): Promise<boolean> {
  if (!isConfigured()) return false;
  try {
    const res = await fetch(tableUrl('Contact_Submissions'), {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        records: [
          {
            fields: {
              Name: data.name,
              Company: data.company,
              Email: data.email,
              Message: data.message,
              Date: new Date().toISOString(),
            },
          },
        ],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
