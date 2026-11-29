import {
  CORE_CATEGORIES,
  DEFAULT_EDITION_SECTIONS,
  type FeedConfig,
} from './sources';
import { cleanHeadline, extractKeywords } from './text-utils';
import type {
  CoreCategory,
  EditionSection,
  InterestKeyword,
  InterestProfile,
  InterestTopic,
  StorySummary,
} from './types';

export const INTEREST_HALF_LIFE_DAYS = 45;
const FRESHNESS_WINDOW_DAYS = 10;
const FRESHNESS_HALF_LIFE_DAYS = 3.5;

const CORE_CATEGORY_SET = new Set<string>(CORE_CATEGORIES);
const RESERVED_SLUGS = new Set<string>([
  'front',
  'environment',
  ...CORE_CATEGORIES,
]);

const GENERIC_FILLER_TOKENS = new Set([
  'says',
  'said',
  'say',
  'amid',
  'after',
  'before',
  'over',
  'under',
  'into',
  'from',
  'with',
  'about',
  'faces',
  'face',
  'warns',
  'warn',
  'calls',
  'call',
  'vows',
  'vow',
  'report',
  'reports',
  'reported',
  'latest',
  'update',
  'updates',
  'year',
  'years',
  'month',
  'months',
  'week',
  'weeks',
  'day',
  'days',
  'today',
  'tonight',
  'live',
  'news',
  'story',
  'stories',
  'data',
  'shows',
  'show',
  'makes',
  'make',
  'made',
  'takes',
  'take',
  'set',
  'sets',
  'new',
  'first',
  'high',
  'record',
  'rises',
  'rise',
  'falls',
  'fall',
]);

export interface ExtractedKeywordEntry {
  keyword: string;
  displayTerm: string;
  isProperNoun: boolean;
}

export interface ExtractedStoryInterest {
  topicSlug: string;
  topicLabel: string;
  searchQuery: string;
  keywords: ExtractedKeywordEntry[];
}

interface BeatPreset {
  slug: string;
  label: string;
  defaultQuery: string;
  pattern: RegExp;
}

const BEAT_PRESETS: BeatPreset[] = [
  {
    slug: 'football',
    label: 'Football',
    defaultQuery: 'Premier League football',
    pattern:
      /\b(football|soccer|premier league|champions league|europa league|fa cup|carabao cup|world cup|fifa|uefa|arsenal|liverpool|manchester united|manchester city|chelsea|tottenham|aston villa|newcastle|everton|west ham|striker|goalkeeper)\b/i,
  },
  {
    slug: 'motorsport',
    label: 'Motorsport',
    defaultQuery: 'Formula 1 Grand Prix',
    pattern:
      /\b(formula 1|formula one|\bf1\b|grand prix|verstappen|leclerc|norris|hamilton|ferrari|mclaren|red bull racing|motogp|indycar)\b/i,
  },
  {
    slug: 'cricket',
    label: 'Cricket',
    defaultQuery: 'cricket Test match',
    pattern: /\b(cricket|ashes|test match|ipl|county championship|twenty20)\b/i,
  },
  {
    slug: 'rugby',
    label: 'Rugby',
    defaultQuery: 'Six Nations rugby',
    pattern: /\b(rugby|six nations|premiership rugby|lions tour)\b/i,
  },
  {
    slug: 'tennis',
    label: 'Tennis',
    defaultQuery: 'tennis ATP WTA',
    pattern:
      /\b(tennis|wimbledon|roland garros|french open|australian open|\batp\b|\bwta\b|grand slam)\b/i,
  },
  {
    slug: 'ai-chips',
    label: 'AI & Chips',
    defaultQuery: 'artificial intelligence semiconductors',
    pattern:
      /\b(artificial intelligence|\bai\b|openai|gemini|chatgpt|anthropic|claude|nvidia|semiconductors?|microchips?|llm|generative ai)\b/i,
  },
  {
    slug: 'rates-inflation',
    label: 'Rates & Inflation',
    defaultQuery: 'central bank interest rates inflation',
    pattern:
      /\b(bank of england|federal reserve|\becb\b|interest rates?|inflation|gilts|treasury yields|central bank|monetary policy|cpi)\b/i,
  },
  {
    slug: 'uk-retail',
    label: 'UK Retail',
    defaultQuery: 'UK high street retail',
    pattern:
      /\b(high street|poundland|retailers?|supermarkets?|tesco|sainsbury|marks & spencer|administration|shop closures|consumer spending)\b/i,
  },
  {
    slug: 'aviation',
    label: 'Aviation',
    defaultQuery: 'airlines aviation airports',
    pattern:
      /\b(airline|airlines|aviation|heathrow|gatwick|boeing|airbus|airport|flights|norse atlantic|easyjet|ryanair|british airways)\b/i,
  },
  {
    slug: 'housing',
    label: 'Housing',
    defaultQuery: 'UK housing mortgage market',
    pattern:
      /\b(housing market|mortgage|mortgages|house prices|landlord|tenants|rent controls?|first-time buyers)\b/i,
  },
  {
    slug: 'space',
    label: 'Space',
    defaultQuery: 'space NASA mission astronomy',
    pattern:
      /\b(spacecraft|nasa|spacex|rocket launch|astronomy|lunar|mars mission|satellites?|james webb|orbit)\b/i,
  },
  {
    slug: 'health-medicine',
    label: 'Health',
    defaultQuery: 'NHS medicine healthcare research',
    pattern:
      /\b(\bnhs\b|hospitals?|cancer|vaccines?|clinical trial|medical research|pharma|weight-loss drug|antibiotic)\b/i,
  },
  {
    slug: 'cybersecurity',
    label: 'Cybersecurity',
    defaultQuery: 'cybersecurity ransomware data breach',
    pattern:
      /\b(cybersecurity|cyberattack|cyber-attack|ransomware|hackers?|data breach|espionage)\b/i,
  },
  {
    slug: 'energy',
    label: 'Energy',
    defaultQuery: 'oil gas energy markets',
    pattern:
      /\b(oil prices|\bopec\b|crude oil|natural gas|nuclear power|power grid|energy bills|strait of hormuz)\b/i,
  },
  {
    slug: 'arts-culture',
    label: 'Culture',
    defaultQuery: 'cinema books theatre arts',
    pattern:
      /\b(cinema|oscar|bafta|theatre|west end|booker prize|museum|exhibition|symphony)\b/i,
  },
  {
    slug: 'uk-politics',
    label: 'UK Politics',
    defaultQuery: 'UK Westminster Parliament politics',
    pattern:
      /\b(starmer|downing street|westminster|house of commons|parliament|chancellor|rachel reeves|budget|labour|conservative|reform uk|lib dems)\b/i,
  },
  {
    slug: 'us-politics',
    label: 'US Politics',
    defaultQuery: 'White House US Congress',
    pattern:
      /\b(white house|congress|senate|trump|washington|pentagon|supreme court|republicans?|democrats?)\b/i,
  },
  {
    slug: 'europe-nato',
    label: 'Europe & NATO',
    defaultQuery: 'European Union NATO diplomacy',
    pattern:
      /\b(european union|\beu\b|brussels|macron|merz|scholz|nato|ukraine|kyiv|moscow)\b/i,
  },
  {
    slug: 'middle-east',
    label: 'Middle East',
    defaultQuery: 'Middle East diplomacy security',
    pattern:
      /\b(israel|gaza|iran|tehran|lebanon|syria|yemen|houthis|saudi arabia|west bank)\b/i,
  },
];

/**
 * Computes live prominence with a 45-day half-life plus a short freshness boost.
 * Over 3 years (~1,095 days) with no reinforcement, older interests decay by >2^24x,
 * ensuring newly liked topics immediately dominate future sourcing and ranking.
 */
export function computeEffectiveWeight(
  cumulativeScore: number,
  lastLikedAtIso: string,
  nowMs = Date.now(),
  freshnessPeak = 0.65
): number {
  const parsedMs = Date.parse(lastLikedAtIso);
  const ageDays = Number.isNaN(parsedMs)
    ? 0
    : Math.max(0, (nowMs - parsedMs) / 86_400_000);
  const decayed =
    Math.max(0, cumulativeScore) * Math.pow(2, -ageDays / INTEREST_HALF_LIFE_DAYS);
  const freshnessBoost =
    ageDays <= FRESHNESS_WINDOW_DAYS
      ? freshnessPeak * Math.pow(2, -ageDays / FRESHNESS_HALF_LIFE_DAYS)
      : 0;
  return decayed + freshnessBoost;
}

export function normalizeTopicSlug(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  if (!clean) return 'general-interest';
  if (RESERVED_SLUGS.has(clean)) {
    return `${clean}-focus`;
  }
  return clean;
}

function toDisplayTitleCase(term: string): string {
  if (/^[A-Z0-9]{2,}$/.test(term)) return term;
  return term.charAt(0).toUpperCase() + term.slice(1);
}

function extractCleanKeywordEntries(
  title: string,
  summary = '',
  maxCount = 7
): ExtractedKeywordEntry[] {
  const titleClean = cleanHeadline(title);
  const titleKw = extractKeywords(titleClean);
  const fullKw = extractKeywords(`${titleClean} ${summary}`);

  const properSet = new Set(fullKw.properNouns);
  const orderedRaw = [
    ...titleKw.properNouns,
    ...titleKw.tokens,
    ...fullKw.properNouns,
    ...fullKw.tokens,
  ];

  // Match original capitalization from the headline/summary for readable badges
  const originalWords = `${titleClean} ${summary}`.match(/[A-Za-z0-9£$€'-]{3,}/g) ?? [];
  const capitalizationMap = new Map<string, string>();
  for (const w of originalWords) {
    const cleanW = w.replace(/^'+|'+$/g, '');
    const lower = cleanW.toLowerCase();
    if (!capitalizationMap.has(lower) || /^[A-Z]/.test(cleanW)) {
      capitalizationMap.set(lower, cleanW);
    }
  }

  const seen = new Set<string>();
  const entries: ExtractedKeywordEntry[] = [];

  for (const token of orderedRaw) {
    if (entries.length >= maxCount) break;
    if (token.length < 3 || seen.has(token) || GENERIC_FILLER_TOKENS.has(token)) {
      continue;
    }
    if (/^\d+$/.test(token)) continue;
    seen.add(token);

    const isProperNoun = properSet.has(token);
    const displayTerm =
      capitalizationMap.get(token) ??
      (isProperNoun ? toDisplayTitleCase(token) : token);

    entries.push({
      keyword: token,
      displayTerm,
      isProperNoun,
    });
  }

  return entries;
}

export function extractStoryInterestFallback(
  story: { title: string; summary?: string; section?: string },
  existingTopics: Array<{ slug: string; label: string; keywords?: string[] }> = []
): ExtractedStoryInterest {
  const combinedText = `${cleanHeadline(story.title)} ${story.summary ?? ''}`;
  const keywords = extractCleanKeywordEntries(story.title, story.summary ?? '', 7);

  for (const preset of BEAT_PRESETS) {
    if (preset.pattern.test(combinedText)) {
      const topSpecific = keywords
        .filter((k) => k.isProperNoun || k.keyword.length >= 5)
        .slice(0, 2)
        .map((k) => k.displayTerm);
      const searchQuery =
        topSpecific.length >= 2 &&
        !preset.defaultQuery
          .toLowerCase()
          .includes(topSpecific[0].toLowerCase())
          ? `${preset.defaultQuery.split(' ').slice(0, 2).join(' ')} ${topSpecific[0]}`
          : preset.defaultQuery;

      return {
        topicSlug: preset.slug,
        topicLabel: preset.label,
        searchQuery,
        keywords,
      };
    }
  }

  // Reuse an existing topic if >= 2 keywords align cleanly
  const keywordSet = new Set(keywords.map((k) => k.keyword));
  for (const existing of existingTopics) {
    const existingList = existing.keywords ?? [];
    const overlap = existingList.filter((k) => keywordSet.has(k.toLowerCase())).length;
    if (overlap >= 2) {
      return {
        topicSlug: existing.slug,
        topicLabel: existing.label,
        searchQuery: keywords
          .slice(0, 3)
          .map((k) => k.displayTerm)
          .join(' '),
        keywords,
      };
    }
  }

  const labelTokens = (
    keywords.filter((k) => k.isProperNoun).length > 0
      ? keywords.filter((k) => k.isProperNoun)
      : keywords
  ).slice(0, 2);

  const rawLabel =
    labelTokens.map((k) => toDisplayTitleCase(k.displayTerm)).join(' ') ||
    'Saved Beat';
  const topicLabel = rawLabel.slice(0, 24).trim();
  const topicSlug = normalizeTopicSlug(topicLabel);
  const searchQuery =
    keywords
      .slice(0, 4)
      .map((k) => k.displayTerm)
      .join(' ') || cleanHeadline(story.title).slice(0, 50);

  return {
    topicSlug,
    topicLabel,
    searchQuery,
    keywords,
  };
}

const GEMINI_INTEREST_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest',
];

function stripMarkdownFences(raw: string): string {
  return raw
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();
}

export async function extractStoryInterest(
  story: { title: string; summary?: string; section?: string },
  existingTopics: Array<{ slug: string; label: string; keywords?: string[] }> = []
): Promise<ExtractedStoryInterest> {
  const fallback = extractStoryInterestFallback(story, existingTopics);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return fallback;
  }

  const existingListText =
    existingTopics.length > 0
      ? existingTopics
          .slice(0, 20)
          .map((t) => `${t.slug} ("${t.label}")`)
          .join(', ')
      : 'none yet';

  const prompt = `Classify this liked news headline for a personalised broadsheet newspaper reader so future editions can search reputable news wires for related stories.

Existing reader topics: ${existingListText}

Rules:
1. Reuse an existing topicSlug and topicLabel above if this story belongs to the same ongoing news beat (for example Premier League / soccer -> football / "Football"). Do NOT use core section slugs: uk, world, business, tech, front, environment.
2. Keep topicLabel crisp newspaper style (1 to 3 words, max 22 chars, e.g. "Football", "AI & Chips", "UK Retail", "Aviation", "Middle East", "Interest Rates").
3. keywords: 4 to 7 specific topical nouns/entities (lowercase, single words or short names, excluding filler verbs like says/report/amid/after).
4. searchQuery: a concise 2 to 4 word news search query for Google/Bing News RSS to find future articles on this topic.

Return ONLY valid JSON:
{"topicSlug":"slug-here","topicLabel":"Short Label","searchQuery":"2 to 4 word query","keywords":["term1","term2","term3","term4"]}

Headline: ${cleanHeadline(story.title)}
Summary: ${story.summary ?? ''}`;

  for (const model of GEMINI_INTEREST_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 300,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(3200),
        }
      );

      if (!res.ok) continue;

      const payload = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string; thought?: boolean }> };
        }>;
      };
      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      const rawText = [...parts]
        .reverse()
        .find((p) => typeof p.text === 'string' && !p.thought)?.text;
      if (!rawText) continue;

      const parsed = JSON.parse(stripMarkdownFences(rawText)) as {
        topicSlug?: string;
        topicLabel?: string;
        searchQuery?: string;
        keywords?: string[];
      };

      const label =
        typeof parsed.topicLabel === 'string' &&
        parsed.topicLabel.trim().length >= 2
          ? parsed.topicLabel.trim().slice(0, 24)
          : fallback.topicLabel;
      const slug = normalizeTopicSlug(
        typeof parsed.topicSlug === 'string' && parsed.topicSlug.trim()
          ? parsed.topicSlug
          : label
      );
      const searchQuery =
        typeof parsed.searchQuery === 'string' &&
        parsed.searchQuery.trim().length >= 3
          ? parsed.searchQuery.trim().slice(0, 70)
          : fallback.searchQuery;

      const fallbackByKw = new Map(
        fallback.keywords.map((entry) => [entry.keyword, entry])
      );
      const mergedKeywords: ExtractedKeywordEntry[] = [];
      const seen = new Set<string>();

      for (const rawKw of Array.isArray(parsed.keywords) ? parsed.keywords : []) {
        if (typeof rawKw !== 'string') continue;
        const norm = rawKw.trim().toLowerCase();
        if (
          norm.length < 3 ||
          seen.has(norm) ||
          GENERIC_FILLER_TOKENS.has(norm)
        ) {
          continue;
        }
        seen.add(norm);
        const existing = fallbackByKw.get(norm);
        mergedKeywords.push(
          existing ?? {
            keyword: norm,
            displayTerm: rawKw.trim(),
            isProperNoun: /^[A-Z]/.test(rawKw.trim()),
          }
        );
      }

      for (const entry of fallback.keywords) {
        if (mergedKeywords.length >= 7) break;
        if (!seen.has(entry.keyword)) {
          seen.add(entry.keyword);
          mergedKeywords.push(entry);
        }
      }

      return {
        topicSlug: slug,
        topicLabel: label,
        searchQuery,
        keywords: mergedKeywords.slice(0, 7),
      };
    } catch {
      // Try next fallback model or deterministic extractor
    }
  }

  return fallback;
}

export function buildDynamicInterestFeeds(
  profile: InterestProfile
): FeedConfig[] {
  if (!profile.topics || profile.topics.length === 0) return [];

  const activeTopics = [...profile.topics]
    .filter((t) => t.effectiveWeight >= 0.15)
    .sort((a, b) => b.effectiveWeight - a.effectiveWeight)
    .slice(0, 8);

  const feeds: FeedConfig[] = [];

  activeTopics.forEach((topic, idx) => {
    const query =
      topic.searchQueries[0] ||
      topic.keywords.slice(0, 3).join(' ') ||
      topic.label;
    if (!query || query.trim().length < 2) return;

    feeds.push({
      name: `Google Topic (${topic.label})`,
      domain: 'news.google.com',
      region: 'Personalised Wire',
      type: 'Topic Search Wire',
      section: topic.slug,
      url: `https://news.google.com/rss/search?q=${encodeURIComponent(
        `${query} when:3d`
      )}&hl=en-GB&gl=GB&ceid=GB:en`,
      isGoogleProxy: true,
      isTopicSearch: true,
      topicSlug: topic.slug,
      topicLabel: topic.label,
    });

    if (idx < 4) {
      feeds.push({
        name: `Bing Topic (${topic.label})`,
        domain: 'bing.com',
        region: 'Personalised Wire',
        type: 'Topic Search Wire',
        section: topic.slug,
        url: `https://www.bing.com/news/search?q=${encodeURIComponent(
          query
        )}&format=rss`,
        isBingSearch: true,
        isTopicSearch: true,
        topicSlug: topic.slug,
        topicLabel: topic.label,
      });
    }
  });

  return feeds;
}

function inferFallbackCoreSection(story: StorySummary): CoreCategory {
  if (CORE_CATEGORY_SET.has(story.section)) {
    return story.section as CoreCategory;
  }
  const hasUkSource = story.sources.some((s) =>
    s.region.toLowerCase().includes('united kingdom')
  );
  return hasUkSource ? 'uk' : 'world';
}

export function applyInterestCuration(
  stories: StorySummary[],
  profile: InterestProfile
): { stories: StorySummary[]; sections: EditionSection[] } {
  const sortedTopics = [...(profile.topics ?? [])].sort(
    (a, b) => b.effectiveWeight - a.effectiveWeight
  );

  if (sortedTopics.length === 0) {
    const normalizedStories = stories.map((story) => ({
      ...story,
      section: inferFallbackCoreSection(story),
    }));
    return { stories: normalizedStories, sections: DEFAULT_EDITION_SECTIONS };
  }

  const keywordMap = new Map<string, InterestKeyword>();
  for (const kw of profile.keywords ?? []) {
    keywordMap.set(kw.keyword.toLowerCase(), kw);
  }

  const topicTokenSets = new Map<string, Set<string>>();
  for (const topic of sortedTopics) {
    const set = new Set<string>(topic.keywords.map((k) => k.toLowerCase()));
    const labelKw = extractKeywords(
      `${topic.label} ${topic.searchQueries.join(' ')}`
    );
    labelKw.tokens.forEach((t) => set.add(t));
    topicTokenSets.set(topic.slug, set);
  }

  const topicBySlug = new Map<string, InterestTopic>(
    sortedTopics.map((t) => [t.slug, t])
  );

  const curatedStories = stories.map((story) => {
    const titleSummaryKw = extractKeywords(`${story.title} ${story.summary}`);
    const tokenSet = new Set(titleSummaryKw.tokens);
    const properSet = new Set(titleSummaryKw.properNouns);
    const haystackLower = `${story.title} ${story.summary}`.toLowerCase();

    const directTopic =
      (story.matchedTopic?.slug
        ? topicBySlug.get(story.matchedTopic.slug)
        : undefined) ?? topicBySlug.get(story.section);

    let bestTopic: InterestTopic | null = directTopic ?? null;
    let bestScore = directTopic ? directTopic.effectiveWeight * 4.8 : 0;

    for (const topic of sortedTopics) {
      if (topic.effectiveWeight < 0.05) continue;
      const tKeywords = topicTokenSets.get(topic.slug) ?? new Set<string>();
      const isDirect = directTopic?.slug === topic.slug;

      let matchedKwWeight = 0;
      let sharedCount = 0;
      let sharedProper = 0;

      for (const kw of tKeywords) {
        const hitsToken = tokenSet.has(kw);
        const hitsPhrase = !hitsToken && kw.includes(' ') && haystackLower.includes(kw);
        if (hitsToken || hitsPhrase) {
          sharedCount++;
          const kwRecord = keywordMap.get(kw);
          if (properSet.has(kw) || kwRecord?.isProperNoun || hitsPhrase) {
            sharedProper++;
          }
          matchedKwWeight += kwRecord?.effectiveWeight ?? topic.effectiveWeight * 0.6;
        }
      }

      const qualifies =
        isDirect ||
        sharedCount >= 2 ||
        (sharedProper >= 1 && sharedCount >= 1 && haystackLower.includes(topic.label.toLowerCase()));

      if (!qualifies) continue;

      const candidateScore =
        topic.effectiveWeight * (isDirect ? 4.8 : 3.6) + matchedKwWeight * 1.4;

      if (candidateScore > bestScore) {
        bestScore = candidateScore;
        bestTopic = topic;
      }
    }

    if (!bestTopic || bestScore <= 0) {
      return {
        ...story,
        section: inferFallbackCoreSection(story),
      };
    }

    const boost = Math.min(24, bestScore);
    return {
      ...story,
      score: story.score + boost,
      matchedTopic: {
        slug: bestTopic.slug,
        label: bestTopic.label,
      },
    };
  });

  // Promote up to 5 active high-recency topics into dynamic header sections
  const promotedTopics: InterestTopic[] = [];
  for (const topic of sortedTopics) {
    if (promotedTopics.length >= 5) break;
    if (topic.effectiveWeight < 0.3) continue;

    const matchingCount = curatedStories.filter(
      (s) => s.matchedTopic?.slug === topic.slug
    ).length;
    const directWireCount = curatedStories.filter(
      (s) => s.section === topic.slug
    ).length;

    if (matchingCount >= 2 || directWireCount >= 1) {
      promotedTopics.push(topic);
    }
  }

  const promotedSlugs = new Set(promotedTopics.map((t) => t.slug));
  const promotedLabelMap = new Map(
    promotedTopics.map((t) => [t.slug, t.label])
  );

  const finalStories = curatedStories.map((story) => {
    if (story.matchedTopic && promotedSlugs.has(story.matchedTopic.slug)) {
      return {
        ...story,
        section: story.matchedTopic.slug,
        sectionLabel: promotedLabelMap.get(story.matchedTopic.slug),
      };
    }

    if (promotedSlugs.has(story.section)) {
      return {
        ...story,
        sectionLabel: promotedLabelMap.get(story.section),
      };
    }

    return {
      ...story,
      section: inferFallbackCoreSection(story),
    };
  });

  const customSections: EditionSection[] = promotedTopics.map((topic) => ({
    id: topic.slug,
    label: topic.label,
    isCustom: true,
    weight: Number(topic.effectiveWeight.toFixed(3)),
  }));

  return {
    stories: finalStories,
    sections: [...customSections, ...DEFAULT_EDITION_SECTIONS],
  };
}
