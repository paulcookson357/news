import * as cheerio from 'cheerio';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'has', 'had',
  'are', 'was', 'were', 'will', 'would', 'could', 'should', 'can', 'may',
  'might', 'about', 'after', 'before', 'over', 'under', 'into', 'onto',
  'than', 'then', 'them', 'they', 'their', 'there', 'here', 'what', 'when',
  'where', 'which', 'while', 'who', 'whom', 'why', 'how', 'all', 'any',
  'both', 'each', 'more', 'most', 'other', 'some', 'such', 'only', 'own',
  'same', 'too', 'very', 'just', 'but', 'not', 'now', 'out', 'off', 'one',
  'two', 'new', 'says', 'said', 'say', 'according', 'amid', 'during', 'between',
  'against', 'being', 'been', 'also', 'year', 'years', 'day', 'days', 'week',
  'weeks', 'month', 'months', 'first', 'last', 'next', 'many', 'much', 'even',
  'still', 'back', 'make', 'made', 'take', 'took', 'get', 'got', 'see', 'seen',
  'news', 'live', 'updates', 'report', 'reports', 'bbc', 'guardian', 'sky',
  'reuters', 'associated', 'press', 'npr', 'pbs', 'jazeera', 'france', 'dw',
]);

export function decodeAndStripHtml(raw: string): string {
  if (!raw) return '';
  // Preserve word boundaries when block-level tags separate sentences/headings
  const spaced = raw.replace(
    /<\/?(?:p|div|br|li|h[1-6]|blockquote|tr|td|section|article)\b[^>]*>/gi,
    ' $& '
  );
  // First pass handles escaped HTML entities inside RSS descriptions
  const $ = cheerio.load(`<div>${spaced}</div>`);
  let text = $('div').text();
  // Second pass if raw contained double-encoded entities like &amp;rsquo;
  if (/&[a-zA-Z0-9#]+;/.test(text)) {
    const $2 = cheerio.load(`<div>${text}</div>`);
    text = $2('div').text();
  }
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanHeadline(title: string): string {
  const clean = decodeAndStripHtml(title);
  // Strip leading wire prefixes, trailing outlet attributions, and live-blog tags
  return clean
    .replace(
      /^(?:Analysis|Exclusive|Factbox|Explainer|Insight|Focus|Special Report|Update\s*\d*|Breaking|Watch Live|Watch|Live)\s*[:—–-]\s*/i,
      ''
    )
    .replace(/\s+-\s+(BBC News|BBC|The Guardian|Sky News|Associated Press|AP News|Reuters|NPR|PBS NewsHour|Al Jazeera|Deutsche Welle|DW|France 24|ABC News|Ars Technica|CNBC|FXStreet|Investing\.com)$/i, '')
    .replace(/\s+\|\s+(BBC News|The Guardian|Sky News|AP News|Al Jazeera|DW|CNBC)$/i, '')
    .replace(/\s+(?:–|—|-)\s*(?:[a-z]+\s+){0,2}live$/i, '')
    .replace(/\s+(?:–|—|-)\s*as it happened$/i, '')
    .replace(/\s*(?::|–|—|-)\s*live\s+updates?$/i, '')
    .trim();
}

function stripInlinePromoPhrases(text: string, isLiveBlog = false): string {
  let out = text
    .replace(/\u00a0/g, ' ')
    .replace(/Continue reading\.\.\.?/gi, '')
    .replace(/Read more\.\.\.?/gi, '')
    .replace(/Sign up (for|to)[^.!?]*[.!?]?/gi, '')
    .replace(/Subscribe (for|to)[^.!?]*[.!?]?/gi, '')
    .replace(/Follow us on[^.!?]*[.!?]?/gi, '')
    .replace(/Get the latest[^.!?]*[.!?]?/gi, '')
    .replace(/Full report:\s*[^.!?]*[.!?]?/gi, '');

  if (isLiveBlog) {
    out = out
      .replace(
        /^(?:Business|UK politics|Politics|Markets|World|Europe|Middle East|US politics)\s+live\s*(?:[–—:-]\s*latest updates?)?\.?\s*/i,
        ''
      )
      .replace(/^Rolling coverage of[^.!?]*[.!?]?\s*/gi, '')
      .replace(/^Follow live updates[^.!?]*[.!?]?\s*/gi, '')
      .replace(/\b(?:Business|UK politics)\s+live\s*[–—-]\s*latest updates\b\.?\s*/gi, '')
      .replace(/(?:I['’]ll wrap up the blog|That['’]s all from|Thanks for following)[^.!?]*[.!?:]?/gi, '');
  }

  return out.replace(/\s+/g, ' ').trim();
}

function ensureSentenceEnding(segment: string): string {
  const fixed = segment
    .replace(/([a-z]{3,})([.!?])([A-Z][a-z])/g, '$1$2 $3')
    .replace(/\s+/g, ' ')
    .trim();
  if (!fixed) return '';
  if (/[.!?…:;—–-]["”'’)\]]*$/.test(fixed)) {
    return fixed;
  }
  return `${fixed}.`;
}

export function cleanPromoText(text: string): string {
  if (!text) return '';
  if (/<\/?(?:p|div|br|li|blockquote|h[1-6]|section|article|tr)\b/i.test(text)) {
    return cleanRssDescription(text, false);
  }
  const clean = decodeAndStripHtml(text);
  const stripped = stripInlinePromoPhrases(clean, false);
  return stripped
    .replace(/([a-z]{3,})([.!?])([A-Z][a-z])/g, '$1$2 $3')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanRssDescription(rawHtml: string, isLiveBlog = false): string {
  if (!rawHtml) return '';

  let html = rawHtml;
  if (!/<[a-z]/i.test(html) && /&lt;[a-z]/i.test(html)) {
    try {
      html = cheerio.load(`<div>${html}</div>`)('div').text();
    } catch {
      // Keep original if entity decode fails
    }
  }

  let rawText = '';
  try {
    const $ = cheerio.load(html);
    $('ul, ol, aside, figure, figcaption, script, style, table').remove();
    $('a').each((_, el) => {
      const linkText = $(el).text().trim();
      if (/^(?:continue reading|read more)\b/i.test(linkText)) {
        $(el).remove();
      }
    });
    $('br').replaceWith('\n');
    $('p, div, li, blockquote, h1, h2, h3, h4, h5, h6, section, article, tr').each(
      (_, el) => {
        $(el).prepend('\n').append('\n');
      }
    );
    rawText = $.root().text();
    if (/&[a-zA-Z0-9#]+;/.test(rawText)) {
      rawText = cheerio.load(`<div>${rawText}</div>`)('div').text();
    }
  } catch {
    rawText = decodeAndStripHtml(html);
  }

  const blocks = rawText
    .split(/\n+/)
    .map((block) => ensureSentenceEnding(stripInlinePromoPhrases(block, isLiveBlog)))
    .filter(Boolean);

  return blocks.join(' ').replace(/\s+/g, ' ').trim();
}

function splitIntoSentences(text: string): string[] {
  // Split on sentence-ending punctuation followed optionally by closing quotes/brackets + whitespace,
  // avoiding decimal numbers like 4.2% or abbreviations/initials like Mr. / U.S.
  const sentences: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;

    // Skip decimal points between digits (e.g. 4.2%)
    if (ch === '.' && i > 0 && /\d/.test(text[i - 1]) && /\d/.test(text[i + 1] ?? '')) {
      continue;
    }

    // Skip single-letter initials and common abbreviations
    if (ch === '.') {
      const prefix = text.slice(Math.max(0, i - 6), i + 1);
      if (
        /\b(?:Mr|Mrs|Ms|Dr|St|Prof|No|vs|etc|Jr|Sr|Inc|Ltd|Co|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|U\.S|U\.K)\.$/i.test(
          prefix
        ) ||
        /\b[A-Z]\.$/.test(prefix)
      ) {
        continue;
      }
    }

    let endIdx = i + 1;
    while (endIdx < text.length && /["”'’)\]]/.test(text[endIdx])) {
      endIdx++;
    }

    const next = text[endIdx] ?? '';
    if (next === '' || /\s/.test(next)) {
      const chunk = text.slice(start, endIdx).trim();
      if (chunk) sentences.push(chunk);
      start = endIdx;
      i = endIdx - 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences.length > 0 ? sentences : [text];
}

export function summarizeToConcise(rawText: string, maxChars = 250): string {
  const cleaned = cleanPromoText(rawText);
  if (!cleaned) return '';

  const sentences = splitIntoSentences(cleaned);
  let result = '';

  for (const sentence of sentences) {
    const trimmed = ensureSentenceEnding(sentence);
    if (!trimmed) continue;
    const candidate = result ? `${result} ${trimmed}` : trimmed;
    if (candidate.length <= maxChars) {
      result = candidate;
      // Two crisp sentences are ideal for front-page summaries
      if (result.length >= 135) break;
    } else {
      break;
    }
  }

  if (!result) {
    const sliced = cleaned.slice(0, maxChars - 1);
    const lastSpace = sliced.lastIndexOf(' ');
    result = `${lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced}…`;
  }

  return ensureSentenceEnding(result);
}

export function extractKeywords(text: string): {
  tokens: string[];
  properNouns: string[];
} {
  const clean = decodeAndStripHtml(text);
  // Split on hyphens too so "Analysis-Spain's" yields clean standalone tokens
  const words = clean.match(/[A-Za-z0-9£$€']{2,}/g) ?? [];
  const tokenSet = new Set<string>();
  const properSet = new Set<string>();

  for (let i = 0; i < words.length; i++) {
    const raw = words[i].replace(/^'+|'+$/g, '');
    if (raw.length < 3) continue;
    const lower = raw.toLowerCase();
    if (STOPWORDS.has(lower)) continue;

    tokenSet.add(lower);

    // Track capitalized entities / numbers / acronyms for stronger clustering
    if (
      /^[A-Z][a-zA-Z']{2,}$/.test(raw) ||
      /^[A-Z0-9]{2,}$/.test(raw) ||
      /\d/.test(raw)
    ) {
      properSet.add(lower);
    }
  }

  return {
    tokens: Array.from(tokenSet),
    properNouns: Array.from(properSet),
  };
}

export function computeSimilarity(
  aTokens: string[],
  aProper: string[],
  bTokens: string[],
  bProper: string[]
): number {
  if (aTokens.length === 0 || bTokens.length === 0) return 0;

  const setA = new Set(aTokens);
  const setB = new Set(bTokens);
  let sharedTokens = 0;
  for (const token of setA) {
    if (setB.has(token)) sharedTokens++;
  }
  const unionTokens = setA.size + setB.size - sharedTokens;
  const jaccard = unionTokens > 0 ? sharedTokens / unionTokens : 0;

  let sharedProper = 0;
  if (aProper.length > 0 && bProper.length > 0) {
    const pA = new Set(aProper);
    const pB = new Set(bProper);
    for (const p of pA) {
      if (pB.has(p)) sharedProper++;
    }
  }

  const minLen = Math.min(setA.size, setB.size);
  const overlapRatio = minLen > 0 ? sharedTokens / minLen : 0;

  // Boost when multiple proper nouns or figures align
  const properBonus = sharedProper >= 3 ? 0.18 : sharedProper === 2 ? 0.08 : 0;

  return Math.max(jaccard, overlapRatio * 0.72) + properBonus;
}

export function makeStoryId(title: string): string {
  const clean = cleanHeadline(title).toLowerCase();
  const slug = clean
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 7)
    .join('-');

  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const shortHash = (hash >>> 0).toString(36).slice(0, 6);
  return `${slug || 'story'}-${shortHash}`;
}

export function buildSearchQueries(title: string): string[] {
  const clean = cleanHeadline(title);
  const { tokens, properNouns } = extractKeywords(clean);

  // Prioritise proper nouns & specific words to keep search queries crisp
  const prioritized = Array.from(new Set([...properNouns, ...tokens])).slice(0, 7);
  const mainQuery = prioritized.length >= 3 ? prioritized.join(' ') : clean;

  const focusedTerms = (properNouns.length >= 3 ? properNouns : tokens).slice(0, 5);
  const compactQuery = focusedTerms.join(' ');

  const broadTerms = Array.from(new Set([...properNouns, ...tokens])).slice(0, 4);
  const broadQuery = broadTerms.join(' ');

  const queries = [mainQuery];
  if (compactQuery && compactQuery !== mainQuery) {
    queries.push(compactQuery);
  }
  if (broadQuery && !queries.includes(broadQuery)) {
    queries.push(broadQuery);
  }
  return queries;
}
