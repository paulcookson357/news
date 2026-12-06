import fs from 'node:fs';
import path from 'node:path';
import {
  applyInterestCuration,
  computeEffectiveWeight,
  type ExtractedKeywordEntry,
} from './interests';
import {
  DEFAULT_EDITION_SECTIONS,
  getSectionLabel,
  REPUTABLE_DOMAINS,
} from './sources';
import type {
  DeepDiveArticle,
  DeepDiveSection,
  DeepDiveSourceDetail,
  Edition,
  EditionArchiveItem,
  EditionSection,
  EditionSlot,
  InterestKeyword,
  InterestProfile,
  InterestTopic,
  MatchedTopic,
  RawArticle,
  StoryCategory,
  StorySource,
  StorySummary,
} from './types';

interface LocalLikedStoryRecord {
  storyId: string;
  title: string;
  summary: string;
  section: string;
  topicSlug: string;
  topicLabel: string;
  keywords: string[];
  searchQuery: string;
  likedAt: string;
}

interface MeridianInterestCache {
  profile: InterestProfile | null;
  fetchedAt: number;
  likedRecords: Record<string, LocalLikedStoryRecord>;
  topicsBySlug: Record<string, Omit<InterestTopic, 'effectiveWeight'>>;
  keywordsByTerm: Record<string, Omit<InterestKeyword, 'effectiveWeight'>>;
}

interface MeridianCacheStore {
  edition: Edition | null;
  rawArticles: RawArticle[];
  deepDives: Record<string, DeepDiveArticle>;
  interests: MeridianInterestCache;
  hydratedFromDisk: boolean;
}

declare global {
  var __meridianCache: MeridianCacheStore | undefined;
}

const EDITION_MEMORY_TTL_MS = 10 * 60 * 1000;
const INTEREST_MEMORY_TTL_MS = 60 * 1000;

function getCacheFilePath(): string {
  if (process.env.VERCEL) {
    return '/tmp/meridian-cache.json';
  }
  return path.join(process.cwd(), '.data', 'meridian-cache.json');
}

function getStore(): MeridianCacheStore {
  if (!globalThis.__meridianCache) {
    globalThis.__meridianCache = {
      edition: null,
      rawArticles: [],
      deepDives: {},
      interests: {
        profile: null,
        fetchedAt: 0,
        likedRecords: {},
        topicsBySlug: {},
        keywordsByTerm: {},
      },
      hydratedFromDisk: false,
    };
  }

  if (!globalThis.__meridianCache.hydratedFromDisk) {
    globalThis.__meridianCache.hydratedFromDisk = true;
    try {
      const filePath = getCacheFilePath();
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<MeridianCacheStore>;
        if (parsed.edition) {
          globalThis.__meridianCache.edition = parsed.edition;
        }
        if (Array.isArray(parsed.rawArticles)) {
          globalThis.__meridianCache.rawArticles = parsed.rawArticles;
        }
        if (parsed.deepDives && typeof parsed.deepDives === 'object') {
          globalThis.__meridianCache.deepDives = parsed.deepDives;
        }
        if (parsed.interests && typeof parsed.interests === 'object') {
          globalThis.__meridianCache.interests = {
            profile: null,
            fetchedAt: 0,
            likedRecords: parsed.interests.likedRecords ?? {},
            topicsBySlug: parsed.interests.topicsBySlug ?? {},
            keywordsByTerm: parsed.interests.keywordsByTerm ?? {},
          };
        }
      }
    } catch {
      // Ignore read errors on ephemeral/serverless filesystems
    }
  }

  return globalThis.__meridianCache;
}

function pruneDeepDives(
  dives: Record<string, DeepDiveArticle>,
  limit: number
): Record<string, DeepDiveArticle> {
  const entries = Object.entries(dives).sort((a, b) =>
    b[1].generatedAt.localeCompare(a[1].generatedAt)
  );
  return Object.fromEntries(entries.slice(0, limit));
}

function persistStore(store: MeridianCacheStore): void {
  try {
    const filePath = getCacheFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const payload = {
      edition: store.edition,
      rawArticles: store.rawArticles.slice(0, 400),
      deepDives: pruneDeepDives(store.deepDives, 40),
      interests: {
        likedRecords: store.interests.likedRecords,
        topicsBySlug: store.interests.topicsBySlug,
        keywordsByTerm: store.interests.keywordsByTerm,
      },
    };
    fs.writeFileSync(filePath, JSON.stringify(payload), 'utf-8');
  } catch {
    // Serverless environments may restrict filesystem writes outside /tmp
  }
}

function getSupabaseConfig(): {
  url: string;
  key: string;
  writeSecret: string;
} | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const writeSecret = process.env.MERIDIAN_WRITE_SECRET?.trim() ?? '';
  if (!url || !key) return null;
  return { url, key, writeSecret };
}

function buildSupabaseHeaders(
  key: string,
  includeJson = false
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
  };
  if (!key.startsWith('sb_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

interface SupabaseEditionRow {
  id: string;
  updated_at: string;
  edition_date: string;
  edition_day?: string | null;
  edition_slot?: EditionSlot | null;
  sources_checked: number;
  sources_succeeded: number;
  active_source_names: string[];
  story_ids: string[];
  sections?: EditionSection[] | null;
}

function normalizeEditionSlot(raw: unknown): EditionSlot | null {
  if (raw === 'morning' || raw === 'midday' || raw === 'evening') {
    return raw;
  }
  return null;
}

function deriveDayAndSlot(
  updatedAt: string,
  explicitDay?: string | null,
  explicitSlot?: string | null
): { editionDay: string; editionSlot: EditionSlot } {
  const parsed = new Date(updatedAt);
  const validDate = !Number.isNaN(parsed.getTime());
  const editionDay =
    explicitDay && /^\d{4}-\d{2}-\d{2}$/.test(explicitDay)
      ? explicitDay
      : validDate
        ? parsed.toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

  const normalizedSlot = normalizeEditionSlot(explicitSlot);
  if (normalizedSlot) {
    return { editionDay, editionSlot: normalizedSlot };
  }

  const mins = validDate ? parsed.getUTCHours() * 60 + parsed.getUTCMinutes() : 12 * 60;
  const editionSlot: EditionSlot =
    mins < 11 * 60 + 30 ? 'morning' : mins < 17 * 60 ? 'midday' : 'evening';
  return { editionDay, editionSlot };
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  timeoutMs = 8000
): Promise<Response> {
  try {
    const res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
    if (res.status < 500) return res;
  } catch {
    // Fall through to single retry
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
  return fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    cache: 'no-store',
  });
}

interface SupabaseStoryRow {
  id: string;
  title: string;
  summary: string;
  section: StoryCategory;
  published_at: string;
  primary_source: string;
  score: number;
  sources: StorySource[];
  image_url?: string | null;
  image_source?: string | null;
  matched_topic?: MatchedTopic | null;
}

interface SupabaseDeepDiveRow {
  id: string;
  title: string;
  section: StoryCategory;
  standfirst: string;
  key_facts: string[];
  sections: DeepDiveSection[];
  sources: DeepDiveSourceDetail[];
  editorial_note: string;
  synthesis_mode: 'ai' | 'algorithmic';
  search_queries_used: string[];
  generated_at: string;
}

function mapStoryRow(row: SupabaseStoryRow): StorySummary {
  const matchedTopic =
    row.matched_topic &&
    typeof row.matched_topic === 'object' &&
    typeof row.matched_topic.slug === 'string' &&
    typeof row.matched_topic.label === 'string'
      ? row.matched_topic
      : undefined;

  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    section: row.section,
    sectionLabel:
      matchedTopic && matchedTopic.slug === row.section
        ? matchedTopic.label
        : getSectionLabel(row.section),
    matchedTopic,
    publishedAt: row.published_at,
    primarySource: row.primary_source,
    score: row.score,
    sources: Array.isArray(row.sources) ? row.sources : [],
    imageUrl: row.image_url ?? undefined,
    imageSource: row.image_source ?? undefined,
  };
}

function mapDeepDiveRow(row: SupabaseDeepDiveRow): DeepDiveArticle {
  return {
    id: row.id,
    title: row.title,
    section: row.section,
    standfirst: row.standfirst,
    keyFacts: Array.isArray(row.key_facts) ? row.key_facts : [],
    sections: Array.isArray(row.sections) ? row.sections : [],
    sources: Array.isArray(row.sources) ? row.sources : [],
    editorialNote: row.editorial_note,
    synthesisMode: row.synthesis_mode,
    searchQueriesUsed: Array.isArray(row.search_queries_used)
      ? row.search_queries_used
      : [],
    generatedAt: row.generated_at,
  };
}

export async function loadEdition(editionId?: string): Promise<Edition | null> {
  const store = getStore();
  if (!editionId && store.edition && store.edition.stories.length > 0) {
    const ageMs = Date.now() - Date.parse(store.edition.updatedAt);
    if (!Number.isNaN(ageMs) && ageMs < EDITION_MEMORY_TTL_MS) {
      return {
        ...store.edition,
        stories: store.edition.stories.filter((s) => s.section !== 'environment'),
        sections: (store.edition.sections && store.edition.sections.length > 0
          ? store.edition.sections
          : DEFAULT_EDITION_SECTIONS
        ).filter((sec) => sec.id !== 'environment'),
      };
    }
  }

  if (editionId && store.edition?.id === editionId && store.edition.stories.length > 0) {
    return store.edition;
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const editionQuery = editionId
        ? `${cfg.url}/rest/v1/meridian_editions?select=id,updated_at,edition_date,edition_day,edition_slot,sources_checked,sources_succeeded,active_source_names,story_ids,sections&id=eq.${encodeURIComponent(
            editionId
          )}&limit=1`
        : `${cfg.url}/rest/v1/meridian_editions?select=id,updated_at,edition_date,edition_day,edition_slot,sources_checked,sources_succeeded,active_source_names,story_ids,sections&order=updated_at.desc&limit=1`;

      const editionRes = await fetchWithRetry(editionQuery, {
        headers: buildSupabaseHeaders(cfg.key),
      });

      if (editionRes.ok) {
        const rows = (await editionRes.json()) as SupabaseEditionRow[];
        const latest = rows[0];
        if (latest && Array.isArray(latest.story_ids) && latest.story_ids.length > 0) {
          const chunks: string[][] = [];
          for (let i = 0; i < latest.story_ids.length; i += 50) {
            chunks.push(latest.story_ids.slice(i, i + 50));
          }

          const storyResponses = await Promise.all(
            chunks.map((chunk) => {
              const idFilter = chunk
                .map((id) => `"${id.replace(/"/g, '')}"`)
                .join(',');
              return fetchWithRetry(
                `${cfg.url}/rest/v1/meridian_stories?select=id,title,summary,section,published_at,primary_source,score,sources,image_url,image_source,matched_topic&id=in.(${encodeURIComponent(
                  idFilter
                )})`,
                {
                  headers: buildSupabaseHeaders(cfg.key),
                }
              );
            })
          );

          const storyRows: SupabaseStoryRow[] = [];
          for (const storiesRes of storyResponses) {
            if (storiesRes.ok) {
              const batch = (await storiesRes.json()) as SupabaseStoryRow[];
              if (Array.isArray(batch)) {
                storyRows.push(...batch);
              }
            }
          }

          if (storyRows.length > 0) {
            const byId = new Map(storyRows.map((r) => [r.id, mapStoryRow(r)]));
            const rawOrderedStories = latest.story_ids
              .map((id) => byId.get(id))
              .filter((s): s is StorySummary => Boolean(s));
            const orderedStories = editionId
              ? rawOrderedStories
              : rawOrderedStories.filter((s) => s.section !== 'environment');

            const rawSections =
              Array.isArray(latest.sections) && latest.sections.length > 0
                ? latest.sections
                : DEFAULT_EDITION_SECTIONS;
            const sections = editionId
              ? rawSections
              : rawSections.filter((sec) => sec.id !== 'environment');

            if (orderedStories.length > 0) {
              const { editionDay, editionSlot } = deriveDayAndSlot(
                latest.updated_at,
                latest.edition_day,
                latest.edition_slot
              );
              const edition: Edition = {
                id: latest.id,
                updatedAt: latest.updated_at,
                editionDate: latest.edition_date,
                editionDay,
                editionSlot,
                stories: orderedStories,
                sections,
                sourcesChecked: latest.sources_checked,
                sourcesSucceeded: latest.sources_succeeded,
                activeSourceNames: latest.active_source_names ?? [],
              };
              if (!editionId) {
                store.edition = edition;
                persistStore(store);
              }
              return edition;
            }
          }
        }
      }
    } catch {
      // Fall back to local cache if Supabase is temporarily unreachable
    }
  }

  return editionId ? null : store.edition;
}

const SLOT_SORT_WEIGHT: Record<EditionSlot, number> = {
  evening: 3,
  midday: 2,
  morning: 1,
};

export async function listEditionArchive(): Promise<EditionArchiveItem[]> {
  const store = getStore();
  const cfg = getSupabaseConfig();

  if (cfg) {
    try {
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/meridian_editions?select=id,updated_at,edition_date,edition_day,edition_slot,sources_checked,sources_succeeded,story_ids&order=updated_at.desc&limit=60`,
        {
          headers: buildSupabaseHeaders(cfg.key),
        }
      );

      if (res.ok) {
        const rows = (await res.json()) as SupabaseEditionRow[];
        const seenDaySlot = new Set<string>();
        const items: EditionArchiveItem[] = [];

        for (const row of rows) {
          if (!Array.isArray(row.story_ids) || row.story_ids.length === 0) {
            continue;
          }
          const { editionDay, editionSlot } = deriveDayAndSlot(
            row.updated_at,
            row.edition_day,
            row.edition_slot
          );
          const key = `${editionDay}_${editionSlot}`;
          if (seenDaySlot.has(key)) continue;
          seenDaySlot.add(key);

          items.push({
            id: row.id,
            editionDay,
            editionDate: row.edition_date,
            editionSlot,
            updatedAt: row.updated_at,
            sourcesChecked: row.sources_checked,
            sourcesSucceeded: row.sources_succeeded,
            storyCount: row.story_ids.length,
          });
        }

        items.sort((a, b) => {
          if (a.editionDay !== b.editionDay) {
            return b.editionDay.localeCompare(a.editionDay);
          }
          return SLOT_SORT_WEIGHT[b.editionSlot] - SLOT_SORT_WEIGHT[a.editionSlot];
        });

        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to local fallback
    }
  }

  if (store.edition) {
    const { editionDay, editionSlot } = deriveDayAndSlot(
      store.edition.updatedAt,
      store.edition.editionDay,
      store.edition.editionSlot
    );
    return [
      {
        id: store.edition.id ?? store.edition.updatedAt,
        editionDay,
        editionDate: store.edition.editionDate,
        editionSlot,
        updatedAt: store.edition.updatedAt,
        sourcesChecked: store.edition.sourcesChecked,
        sourcesSucceeded: store.edition.sourcesSucceeded,
        storyCount: store.edition.stories.length,
      },
    ];
  }

  return [];
}

export async function saveEdition(
  edition: Edition,
  rawArticles?: RawArticle[]
): Promise<void> {
  const store = getStore();
  store.edition = edition;
  if (rawArticles) {
    store.rawArticles = rawArticles;
  }
  persistStore(store);

  const cfg = getSupabaseConfig();
  if (cfg && cfg.writeSecret) {
    try {
      const { editionDay, editionSlot } = deriveDayAndSlot(
        edition.updatedAt,
        edition.editionDay,
        edition.editionSlot
      );
      await fetchWithRetry(`${cfg.url}/rest/v1/rpc/save_meridian_edition`, {
        method: 'POST',
        headers: buildSupabaseHeaders(cfg.key, true),
        body: JSON.stringify({
          p_secret: cfg.writeSecret,
          p_edition: {
            id: edition.id ?? edition.updatedAt,
            updatedAt: edition.updatedAt,
            editionDate: edition.editionDate,
            editionDay,
            editionSlot,
            sourcesChecked: edition.sourcesChecked,
            sourcesSucceeded: edition.sourcesSucceeded,
            activeSourceNames: edition.activeSourceNames,
            storyIds: edition.stories.map((s) => s.id),
            sections: edition.sections ?? DEFAULT_EDITION_SECTIONS,
          },
          p_stories: edition.stories,
        }),
      });
    } catch (err) {
      console.error('Supabase saveEdition warning:', err);
    }
  }
}

export function getCachedRawArticles(): RawArticle[] {
  return getStore().rawArticles;
}

export async function loadStoryById(id: string): Promise<StorySummary | null> {
  const store = getStore();
  const localMatch = store.edition?.stories.find((story) => story.id === id);
  if (localMatch) return localMatch;

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/meridian_stories?select=id,title,summary,section,published_at,primary_source,score,sources,image_url,image_source,matched_topic&id=eq.${encodeURIComponent(
          id
        )}&limit=1`,
        {
          headers: buildSupabaseHeaders(cfg.key),
          signal: AbortSignal.timeout(5000),
          cache: 'no-store',
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseStoryRow[];
        if (rows[0]) {
          return mapStoryRow(rows[0]);
        }
      }
    } catch {
      // Fall through to null
    }
  }

  return null;
}

export async function loadRelatedStories(
  section: StoryCategory,
  excludeId: string,
  limit = 3
): Promise<StorySummary[]> {
  const store = getStore();
  const cfg = getSupabaseConfig();

  if (cfg) {
    try {
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/meridian_stories?select=id,title,summary,section,published_at,primary_source,score,sources,image_url,image_source,matched_topic&section=eq.${encodeURIComponent(
          section
        )}&id=neq.${encodeURIComponent(
          excludeId
        )}&order=published_at.desc&limit=${limit}`,
        {
          headers: buildSupabaseHeaders(cfg.key),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseStoryRow[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map(mapStoryRow);
        }
      }
    } catch {
      // Fall back to local cache
    }
  }

  return (store.edition?.stories ?? [])
    .filter((s) => s.section === section && s.id !== excludeId)
    .slice(0, limit);
}

export async function searchArchiveStories(
  query: string,
  limit = 24
): Promise<StorySummary[]> {
  const sanitized = query
    .trim()
    .replace(/[%,()*"'\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (sanitized.length < 2) return [];

  const store = getStore();
  const cfg = getSupabaseConfig();

  if (cfg) {
    try {
      const pattern = `*${sanitized}*`;
      const orFilter = `(${[
        `title.ilike.${pattern}`,
        `summary.ilike.${pattern}`,
        `primary_source.ilike.${pattern}`,
      ].join(',')})`;
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/meridian_stories?select=id,title,summary,section,published_at,primary_source,score,sources,image_url,image_source,matched_topic&section=neq.environment&or=${encodeURIComponent(
          orFilter
        )}&order=published_at.desc&limit=${limit}`,
        {
          headers: buildSupabaseHeaders(cfg.key),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseStoryRow[];
        return rows.map(mapStoryRow);
      }
    } catch {
      // Fall back to local edition search
    }
  }

  const lower = sanitized.toLowerCase();
  return (store.edition?.stories ?? [])
    .filter(
      (s) =>
        s.section !== 'environment' &&
        (s.title.toLowerCase().includes(lower) ||
          s.summary.toLowerCase().includes(lower) ||
          s.sources.some((src) => src.name.toLowerCase().includes(lower)))
    )
    .slice(0, limit);
}

export async function loadLatestDispatches(
  limit = 200
): Promise<StorySummary[]> {
  const currentEdition = await loadEdition();
  const cfg = getSupabaseConfig();
  let dbStories: StorySummary[] = [];

  if (cfg) {
    try {
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/meridian_stories?select=id,title,summary,section,published_at,primary_source,score,sources,image_url,image_source,matched_topic&section=neq.environment&order=published_at.desc&limit=${limit}`,
        {
          headers: buildSupabaseHeaders(cfg.key),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseStoryRow[];
        dbStories = rows.map(mapStoryRow);
      }
    } catch {
      // Fall back to current edition stories if Supabase is temporarily unreachable
    }
  }

  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const combined: StorySummary[] = [];

  for (const story of [...(currentEdition?.stories ?? []), ...dbStories]) {
    if (story.section === 'environment') continue;
    const normTitle = story.title.trim().toLowerCase();
    if (seenIds.has(story.id) || seenTitles.has(normTitle)) continue;
    seenIds.add(story.id);
    seenTitles.add(normTitle);
    combined.push(story);
  }

  return combined
    .sort(
      (a, b) =>
        (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0)
    )
    .slice(0, limit);
}

export async function loadSectionStories(
  section: string,
  limit = 60
): Promise<StorySummary[]> {
  const normalizedSection = section.trim().toLowerCase();
  if (!normalizedSection) return [];

  const currentEdition = await loadEdition();
  const editionMatches = (currentEdition?.stories ?? []).filter(
    (s) => s.section === normalizedSection
  );

  const cfg = getSupabaseConfig();
  let dbStories: StorySummary[] = [];

  if (cfg) {
    try {
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/meridian_stories?select=id,title,summary,section,published_at,primary_source,score,sources,image_url,image_source,matched_topic&section=eq.${encodeURIComponent(
          normalizedSection
        )}&order=published_at.desc&limit=${limit}`,
        {
          headers: buildSupabaseHeaders(cfg.key),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseStoryRow[];
        dbStories = rows.map(mapStoryRow);
      }
    } catch {
      // Fall back to current edition stories
    }
  }

  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const combined: StorySummary[] = [];

  for (const story of [...editionMatches, ...dbStories]) {
    const normTitle = story.title.trim().toLowerCase();
    if (seenIds.has(story.id) || seenTitles.has(normTitle)) continue;
    seenIds.add(story.id);
    seenTitles.add(normTitle);
    combined.push(story);
  }

  const ranked = [...combined].sort((a, b) => b.score - a.score);
  const topFourIds = new Set(ranked.slice(0, 4).map((s) => s.id));
  const topFour = ranked.slice(0, 4);
  const rest = combined
    .filter((s) => !topFourIds.has(s.id))
    .sort(
      (a, b) =>
        (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0)
    );

  return [...topFour, ...rest].slice(0, limit);
}

export async function loadStoriesByDomain(
  domain: string,
  limit = 60
): Promise<StorySummary[]> {
  const normalizedDomain = domain.trim().toLowerCase().replace(/^www\./, '');
  if (!normalizedDomain) return [];

  const meta = REPUTABLE_DOMAINS[normalizedDomain];
  const pool = await loadLatestDispatches(250);

  return pool
    .filter((story) => {
      const domainMatch = story.sources.some(
        (src) => src.domain.toLowerCase().replace(/^www\./, '') === normalizedDomain
      );
      if (domainMatch) return true;
      if (meta) {
        return (
          story.primarySource.toLowerCase() === meta.name.toLowerCase() ||
          story.sources.some(
            (src) => src.name.toLowerCase() === meta.name.toLowerCase()
          )
        );
      }
      return false;
    })
    .sort(
      (a, b) =>
        (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0)
    )
    .slice(0, limit);
}

export async function loadInterestMatchedStories(
  profile: InterestProfile,
  limit = 60
): Promise<StorySummary[]> {
  if (!profile.topics || profile.topics.length === 0) return [];
  const pool = await loadLatestDispatches(200);
  const activeSlugs = new Set(profile.topics.map((t) => t.slug));
  const { stories: curated } = applyInterestCuration(pool, profile);

  return curated
    .filter((s) => s.matchedTopic && activeSlugs.has(s.matchedTopic.slug))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function loadDeepDive(
  id: string
): Promise<DeepDiveArticle | null> {
  const store = getStore();
  if (store.deepDives[id]) {
    return store.deepDives[id];
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/meridian_deep_dives?select=id,title,section,standfirst,key_facts,sections,sources,editorial_note,synthesis_mode,search_queries_used,generated_at&id=eq.${encodeURIComponent(
          id
        )}&limit=1`,
        {
          headers: buildSupabaseHeaders(cfg.key),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as SupabaseDeepDiveRow[];
        if (rows[0]) {
          const mapped = mapDeepDiveRow(rows[0]);
          store.deepDives[id] = mapped;
          persistStore(store);
          return mapped;
        }
      }
    } catch {
      // Fall through to null
    }
  }

  return null;
}

export async function saveDeepDive(article: DeepDiveArticle): Promise<void> {
  const store = getStore();
  store.deepDives[article.id] = article;
  store.deepDives = pruneDeepDives(store.deepDives, 40);
  persistStore(store);

  const cfg = getSupabaseConfig();
  if (cfg && cfg.writeSecret) {
    try {
      const res = await fetchWithRetry(
        `${cfg.url}/rest/v1/rpc/save_meridian_deep_dive`,
        {
          method: 'POST',
          headers: buildSupabaseHeaders(cfg.key, true),
          body: JSON.stringify({
            p_secret: cfg.writeSecret,
            p_article: article,
          }),
        }
      );
      if (!res.ok) {
        console.error(`Supabase saveDeepDive returned HTTP ${res.status}`);
      }
    } catch (err) {
      console.error('Supabase saveDeepDive warning:', err);
    }
  }
}

interface SupabaseLikedStoryRow {
  story_id: string;
}

interface SupabaseInterestTopicRow {
  slug: string;
  label: string;
  search_queries: string[];
  keywords: string[];
  cumulative_score: number;
  like_count: number;
  last_liked_at: string;
}

interface SupabaseInterestKeywordRow {
  keyword: string;
  display_term: string;
  is_proper_noun: boolean;
  topic_slug: string;
  cumulative_score: number;
  hit_count: number;
  last_liked_at: string;
}

function buildLocalInterestProfile(store: MeridianCacheStore): InterestProfile {
  const nowMs = Date.now();
  const likedStoryIds = Object.keys(store.interests.likedRecords);
  const topics: InterestTopic[] = Object.values(store.interests.topicsBySlug)
    .map((t) => ({
      ...t,
      effectiveWeight: computeEffectiveWeight(t.cumulativeScore, t.lastLikedAt, nowMs, 0.65),
    }))
    .sort((a, b) => b.effectiveWeight - a.effectiveWeight);

  const keywords: InterestKeyword[] = Object.values(store.interests.keywordsByTerm)
    .map((k) => ({
      ...k,
      effectiveWeight: computeEffectiveWeight(k.cumulativeScore, k.lastLikedAt, nowMs, 0.25),
    }))
    .sort((a, b) => b.effectiveWeight - a.effectiveWeight);

  return { likedStoryIds, topics, keywords };
}

export async function loadInterestProfile(
  forceFresh = false
): Promise<InterestProfile> {
  const store = getStore();
  if (
    !forceFresh &&
    store.interests.profile &&
    Date.now() - store.interests.fetchedAt < INTEREST_MEMORY_TTL_MS
  ) {
    return store.interests.profile;
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const headers = buildSupabaseHeaders(cfg.key);
      const [likedRes, topicsRes, kwRes] = await Promise.all([
        fetchWithRetry(
          `${cfg.url}/rest/v1/meridian_liked_stories?select=story_id&order=liked_at.desc&limit=500`,
          { headers }
        ),
        fetchWithRetry(
          `${cfg.url}/rest/v1/meridian_interest_topics?select=slug,label,search_queries,keywords,cumulative_score,like_count,last_liked_at&order=last_liked_at.desc&limit=100`,
          { headers }
        ),
        fetchWithRetry(
          `${cfg.url}/rest/v1/meridian_interest_keywords?select=keyword,display_term,is_proper_noun,topic_slug,cumulative_score,hit_count,last_liked_at&order=last_liked_at.desc&limit=250`,
          { headers }
        ),
      ]);

      if (likedRes.ok && topicsRes.ok && kwRes.ok) {
        const likedRows = (await likedRes.json()) as SupabaseLikedStoryRow[];
        const topicRows = (await topicsRes.json()) as SupabaseInterestTopicRow[];
        const kwRows = (await kwRes.json()) as SupabaseInterestKeywordRow[];
        const nowMs = Date.now();

        const topics: InterestTopic[] = topicRows
          .map((r) => ({
            slug: r.slug,
            label: r.label,
            searchQueries: Array.isArray(r.search_queries) ? r.search_queries : [],
            keywords: Array.isArray(r.keywords) ? r.keywords : [],
            cumulativeScore: Number(r.cumulative_score) || 1,
            effectiveWeight: computeEffectiveWeight(
              Number(r.cumulative_score) || 1,
              r.last_liked_at,
              nowMs,
              0.65
            ),
            likeCount: Number(r.like_count) || 1,
            lastLikedAt: r.last_liked_at,
          }))
          .sort((a, b) => b.effectiveWeight - a.effectiveWeight);

        const keywords: InterestKeyword[] = kwRows
          .map((r) => ({
            keyword: r.keyword,
            displayTerm: r.display_term,
            isProperNoun: Boolean(r.is_proper_noun),
            topicSlug: r.topic_slug,
            cumulativeScore: Number(r.cumulative_score) || 1,
            effectiveWeight: computeEffectiveWeight(
              Number(r.cumulative_score) || 1,
              r.last_liked_at,
              nowMs,
              0.25
            ),
            hitCount: Number(r.hit_count) || 1,
            lastLikedAt: r.last_liked_at,
          }))
          .sort((a, b) => b.effectiveWeight - a.effectiveWeight);

        const profile: InterestProfile = {
          likedStoryIds: likedRows.map((r) => r.story_id),
          topics,
          keywords,
        };
        store.interests.profile = profile;
        store.interests.fetchedAt = Date.now();
        return profile;
      }
    } catch {
      // Fall back to local cache if Supabase is temporarily unreachable
    }
  }

  return buildLocalInterestProfile(store);
}

export interface RecordStoryLikeInput {
  storyId: string;
  title: string;
  summary: string;
  section: string;
  topicSlug: string;
  topicLabel: string;
  searchQuery: string;
  keywords: ExtractedKeywordEntry[];
}

export async function recordStoryLike(
  input: RecordStoryLikeInput
): Promise<InterestProfile> {
  const store = getStore();
  const nowIso = new Date().toISOString();
  const alreadyLiked = Boolean(store.interests.likedRecords[input.storyId]);
  const kwTerms = input.keywords.map((k) => k.keyword);

  store.interests.likedRecords[input.storyId] = {
    storyId: input.storyId,
    title: input.title,
    summary: input.summary,
    section: input.section,
    topicSlug: input.topicSlug,
    topicLabel: input.topicLabel,
    keywords: kwTerms,
    searchQuery: input.searchQuery,
    likedAt: nowIso,
  };

  if (!alreadyLiked) {
    const prevTopic = store.interests.topicsBySlug[input.topicSlug];
    if (prevTopic) {
      const prevWeight = computeEffectiveWeight(
        prevTopic.cumulativeScore,
        prevTopic.lastLikedAt,
        Date.now(),
        0
      );
      store.interests.topicsBySlug[input.topicSlug] = {
        slug: input.topicSlug,
        label: input.topicLabel,
        searchQueries: Array.from(
          new Set([input.searchQuery, ...prevTopic.searchQueries].filter(Boolean))
        ).slice(0, 6),
        keywords: Array.from(new Set([...kwTerms, ...prevTopic.keywords])).slice(0, 20),
        cumulativeScore: prevWeight + 1,
        likeCount: prevTopic.likeCount + 1,
        lastLikedAt: nowIso,
      };
    } else {
      store.interests.topicsBySlug[input.topicSlug] = {
        slug: input.topicSlug,
        label: input.topicLabel,
        searchQueries: input.searchQuery ? [input.searchQuery] : [],
        keywords: kwTerms.slice(0, 20),
        cumulativeScore: 1,
        likeCount: 1,
        lastLikedAt: nowIso,
      };
    }

    for (const kw of input.keywords) {
      const prevKw = store.interests.keywordsByTerm[kw.keyword];
      if (prevKw) {
        const decayed = computeEffectiveWeight(
          prevKw.cumulativeScore,
          prevKw.lastLikedAt,
          Date.now(),
          0
        );
        store.interests.keywordsByTerm[kw.keyword] = {
          ...prevKw,
          displayTerm: kw.displayTerm,
          isProperNoun: prevKw.isProperNoun || kw.isProperNoun,
          topicSlug: input.topicSlug,
          cumulativeScore: decayed + 1,
          hitCount: prevKw.hitCount + 1,
          lastLikedAt: nowIso,
        };
      } else {
        store.interests.keywordsByTerm[kw.keyword] = {
          keyword: kw.keyword,
          displayTerm: kw.displayTerm,
          isProperNoun: kw.isProperNoun,
          topicSlug: input.topicSlug,
          cumulativeScore: 1,
          hitCount: 1,
          lastLikedAt: nowIso,
        };
      }
    }
  }

  store.interests.profile = null;
  store.interests.fetchedAt = 0;
  persistStore(store);

  const cfg = getSupabaseConfig();
  if (cfg && cfg.writeSecret) {
    const res = await fetchWithRetry(
      `${cfg.url}/rest/v1/rpc/record_meridian_story_like`,
      {
        method: 'POST',
        headers: buildSupabaseHeaders(cfg.key, true),
        body: JSON.stringify({
          p_secret: cfg.writeSecret,
          p_like: {
            storyId: input.storyId,
            title: input.title,
            summary: input.summary,
            section: input.section,
            topicSlug: input.topicSlug,
            topicLabel: input.topicLabel,
            keywords: kwTerms,
            searchQuery: input.searchQuery,
          },
          p_keywords: input.keywords.map((kw) => ({
            keyword: kw.keyword,
            displayTerm: kw.displayTerm,
            isProperNoun: kw.isProperNoun,
            topicSlug: input.topicSlug,
          })),
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase record_meridian_story_like returned HTTP ${res.status}`);
    }
  }

  return loadInterestProfile(true);
}

export async function removeStoryLike(storyId: string): Promise<InterestProfile> {
  const store = getStore();
  const existing = store.interests.likedRecords[storyId];
  if (existing) {
    delete store.interests.likedRecords[storyId];
    const remainingForTopic = Object.values(store.interests.likedRecords).filter(
      (r) => r.topicSlug === existing.topicSlug
    );
    if (remainingForTopic.length === 0) {
      delete store.interests.topicsBySlug[existing.topicSlug];
    } else if (store.interests.topicsBySlug[existing.topicSlug]) {
      store.interests.topicsBySlug[existing.topicSlug].likeCount =
        remainingForTopic.length;
      store.interests.topicsBySlug[existing.topicSlug].cumulativeScore = Math.max(
        0.5,
        store.interests.topicsBySlug[existing.topicSlug].cumulativeScore - 1
      );
    }
    for (const kw of existing.keywords) {
      const prev = store.interests.keywordsByTerm[kw];
      if (!prev) continue;
      if (prev.hitCount <= 1) {
        delete store.interests.keywordsByTerm[kw];
      } else {
        prev.hitCount -= 1;
        prev.cumulativeScore = Math.max(0.25, prev.cumulativeScore - 1);
      }
    }
  }

  store.interests.profile = null;
  store.interests.fetchedAt = 0;
  persistStore(store);

  const cfg = getSupabaseConfig();
  if (cfg && cfg.writeSecret) {
    const res = await fetchWithRetry(
      `${cfg.url}/rest/v1/rpc/remove_meridian_story_like`,
      {
        method: 'POST',
        headers: buildSupabaseHeaders(cfg.key, true),
        body: JSON.stringify({
          p_secret: cfg.writeSecret,
          p_story_id: storyId,
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase remove_meridian_story_like returned HTTP ${res.status}`);
    }
  }

  return loadInterestProfile(true);
}

export async function deleteInterestTopic(
  topicSlug: string
): Promise<InterestProfile> {
  const store = getStore();
  delete store.interests.topicsBySlug[topicSlug];
  for (const [id, rec] of Object.entries(store.interests.likedRecords)) {
    if (rec.topicSlug === topicSlug) {
      delete store.interests.likedRecords[id];
    }
  }
  for (const [term, kw] of Object.entries(store.interests.keywordsByTerm)) {
    if (kw.topicSlug === topicSlug) {
      delete store.interests.keywordsByTerm[term];
    }
  }

  store.interests.profile = null;
  store.interests.fetchedAt = 0;
  persistStore(store);

  const cfg = getSupabaseConfig();
  if (cfg && cfg.writeSecret) {
    const res = await fetchWithRetry(
      `${cfg.url}/rest/v1/rpc/delete_meridian_interest_topic`,
      {
        method: 'POST',
        headers: buildSupabaseHeaders(cfg.key, true),
        body: JSON.stringify({
          p_secret: cfg.writeSecret,
          p_topic_slug: topicSlug,
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase delete_meridian_interest_topic returned HTTP ${res.status}`);
    }
  }

  return loadInterestProfile(true);
}
