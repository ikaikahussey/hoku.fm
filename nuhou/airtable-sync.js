/**
 * nuhou → Airtable sync module
 *
 * This file is intended to be added to the nuhou Express server repository.
 * It syncs clustered story data from nuhou to the Airtable "Stories" table,
 * enabling the editorial workflow: nuhou writes → editors curate → site reads.
 *
 * Usage in nuhou's index.js:
 *
 *   import { syncToAirtable } from './airtable-sync.js';
 *
 *   // Inside refreshFeeds(), after clustering:
 *   await syncToAirtable(clusters);
 *
 * Environment variables:
 *   AIRTABLE_API_KEY  — Airtable personal access token
 *   AIRTABLE_BASE_ID  — Airtable base ID (starts with "app")
 */

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY || '';
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID || '';
const AIRTABLE_ROOT = 'https://api.airtable.com/v0';

const BATCH_SIZE = 10; // Airtable max per request
const RATE_LIMIT_DELAY = 250; // ms between batches (stay under 5 req/s)

function tableUrl(table) {
  return `${AIRTABLE_ROOT}/${AIRTABLE_BASE_ID}/${encodeURIComponent(table)}`;
}

function headers() {
  return {
    Authorization: `Bearer ${AIRTABLE_API_KEY}`,
    'Content-Type': 'application/json',
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Convert a nuhou story cluster to Airtable field values.
 * Only sets fields that come from the feed — never overwrites editorial fields
 * (Status, Featured, Editorial_Note, Related_Stories).
 */
function clusterToFields(cluster) {
  const lead = cluster.lead || {};
  const related = cluster.related || [];
  const allArticles = [lead, ...related];

  // Serialize sources as JSON — compact, essential fields only
  const sourcesJson = JSON.stringify(
    allArticles.slice(0, 15).map((article) => ({
      title: article.title || '',
      url: article.url || '',
      summary: (article.summary || '').slice(0, 300),
      sourceName: article.source?.shortName || article.source?.name || '',
      publishedAt: article.publishedAt || '',
    })),
  );

  return {
    Cluster_ID: cluster.id,
    Auto_Headline: lead.title || '',
    // Only set Headline if it's a new record (handled in upsert logic)
    Category: (cluster.category || 'general').toLowerCase(),
    Sources: sourcesJson,
    Source_Count: cluster.articleCount || allArticles.length,
    Published_At: cluster.latestUpdate || lead.publishedAt || new Date().toISOString(),
    First_Seen: new Date().toISOString(),
  };
}

/**
 * Find existing records by Cluster_ID.
 * Returns a map of Cluster_ID → Airtable record ID.
 */
async function findExistingRecords(clusterIds) {
  const existing = new Map();

  // Airtable formula: OR(Cluster_ID = "id1", Cluster_ID = "id2", ...)
  // Process in chunks to avoid formula length limits
  const chunks = [];
  for (let i = 0; i < clusterIds.length; i += 20) {
    chunks.push(clusterIds.slice(i, i + 20));
  }

  for (const chunk of chunks) {
    const conditions = chunk.map((id) => `{Cluster_ID} = '${id}'`).join(', ');
    const formula = chunk.length === 1 ? conditions : `OR(${conditions})`;

    const params = new URLSearchParams({
      filterByFormula: formula,
      'fields[]': 'Cluster_ID',
    });

    try {
      const res = await fetch(`${tableUrl('Stories')}?${params}`, {
        headers: headers(),
      });

      if (res.ok) {
        const data = await res.json();
        for (const record of data.records || []) {
          existing.set(record.fields.Cluster_ID, record.id);
        }
      }
    } catch (err) {
      console.error(`[airtable-sync] Error looking up records:`, err.message);
    }

    await sleep(RATE_LIMIT_DELAY);
  }

  return existing;
}

/**
 * Batch create new records in Airtable.
 */
async function createRecords(records) {
  const batches = [];
  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    batches.push(records.slice(i, i + BATCH_SIZE));
  }

  let created = 0;
  for (const batch of batches) {
    try {
      const res = await fetch(tableUrl('Stories'), {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          records: batch.map((fields) => ({
            fields: {
              ...fields,
              Headline: fields.Auto_Headline, // Set headline = auto headline for new records
              Status: 'inbox', // New stories start in inbox
            },
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        created += (data.records || []).length;
      } else {
        console.error(`[airtable-sync] Create batch failed: ${res.status}`);
      }
    } catch (err) {
      console.error(`[airtable-sync] Create error:`, err.message);
    }

    await sleep(RATE_LIMIT_DELAY);
  }

  return created;
}

/**
 * Batch update existing records. Only updates feed-sourced fields,
 * never overwrites editorial fields.
 */
async function updateRecords(updates) {
  const batches = [];
  for (let i = 0; i < updates.length; i += BATCH_SIZE) {
    batches.push(updates.slice(i, i + BATCH_SIZE));
  }

  let updated = 0;
  for (const batch of batches) {
    try {
      const res = await fetch(tableUrl('Stories'), {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({
          records: batch.map(({ recordId, fields }) => ({
            id: recordId,
            fields: {
              // Only update feed-sourced fields — never touch Status, Featured,
              // Editorial_Note, Headline (editor may have overridden it)
              Auto_Headline: fields.Auto_Headline,
              Category: fields.Category,
              Sources: fields.Sources,
              Source_Count: fields.Source_Count,
              Published_At: fields.Published_At,
            },
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        updated += (data.records || []).length;
      } else {
        console.error(`[airtable-sync] Update batch failed: ${res.status}`);
      }
    } catch (err) {
      console.error(`[airtable-sync] Update error:`, err.message);
    }

    await sleep(RATE_LIMIT_DELAY);
  }

  return updated;
}

/**
 * Sync an array of nuhou story clusters to Airtable.
 *
 * @param {Array} clusters — story cluster objects from nuhou's clustering engine
 * @returns {{ created: number, updated: number, errors: number }}
 */
export async function syncToAirtable(clusters) {
  if (!AIRTABLE_API_KEY || !AIRTABLE_BASE_ID) {
    console.warn('[airtable-sync] Missing AIRTABLE_API_KEY or AIRTABLE_BASE_ID, skipping sync');
    return { created: 0, updated: 0, errors: 0 };
  }

  console.log(`[airtable-sync] Starting sync of ${clusters.length} clusters...`);

  // 1. Convert clusters to Airtable fields
  const fieldsMap = new Map();
  for (const cluster of clusters) {
    const fields = clusterToFields(cluster);
    fieldsMap.set(fields.Cluster_ID, fields);
  }

  // 2. Check which already exist in Airtable
  const clusterIds = Array.from(fieldsMap.keys());
  const existingMap = await findExistingRecords(clusterIds);

  // 3. Separate into creates and updates
  const toCreate = [];
  const toUpdate = [];

  for (const [clusterId, fields] of fieldsMap) {
    const existingRecordId = existingMap.get(clusterId);
    if (existingRecordId) {
      toUpdate.push({ recordId: existingRecordId, fields });
    } else {
      toCreate.push(fields);
    }
  }

  // 4. Execute creates and updates
  const created = toCreate.length > 0 ? await createRecords(toCreate) : 0;
  const updated = toUpdate.length > 0 ? await updateRecords(toUpdate) : 0;
  const errors = clusters.length - created - updated;

  console.log(
    `[airtable-sync] Done. Created: ${created}, Updated: ${updated}, Errors: ${Math.max(0, errors)}`,
  );

  return { created, updated, errors: Math.max(0, errors) };
}

// CLI entry point: node airtable-sync.js <nuhou-url>
const isMain = process.argv[1]?.endsWith('airtable-sync.js');
if (isMain) {
  const url = process.argv[2] || 'http://localhost:3000/api/stories';
  console.log(`[airtable-sync] Fetching stories from ${url}...`);

  fetch(url)
    .then((res) => res.json())
    .then((data) => syncToAirtable(data.stories || []))
    .then((result) => {
      console.log('[airtable-sync] Result:', result);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[airtable-sync] Fatal:', err.message);
      process.exit(1);
    });
}
