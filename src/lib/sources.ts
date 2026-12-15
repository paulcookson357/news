import type { CoreCategory, EditionSection, SourceMeta, StoryCategory } from './types';

export interface FeedConfig extends SourceMeta {
  section: StoryCategory;
  url: string;
  isGoogleProxy?: boolean;
  allowedLinkHosts?: string[];
}

export const CORE_CATEGORIES: CoreCategory[] = [
  'uk',
  'world',
  'business',
  'politics',
  'tech',
  'sport',
  'culture',
  'health',
];

export const SECTION_LABELS: Record<string, string> = {
  front: 'Front Page',
  uk: 'UK Affairs',
  world: 'World',
  business: 'Business & Economy',
  politics: 'Politics',
  tech: 'Science & Tech',
  sport: 'Sport',
  culture: 'Culture',
  health: 'Health',
};

export function getSectionLabel(section: string, customLabel?: string): string {
  if (customLabel && customLabel.trim().length > 0) {
    return customLabel.trim();
  }
  if (SECTION_LABELS[section]) {
    return SECTION_LABELS[section];
  }
  if (section === 'environment') {
    return 'Environment';
  }
  return section
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const DEFAULT_EDITION_SECTIONS: EditionSection[] = CORE_CATEGORIES.map(
  (id) => ({
    id,
    label: SECTION_LABELS[id],
  })
);

export const REPUTABLE_DOMAINS: Record<string, SourceMeta> = {
  'bbc.co.uk': {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
  },
  'bbc.com': {
    name: 'BBC News',
    domain: 'bbc.com',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
  },
  'theguardian.com': {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
  },
  'news.sky.com': {
    name: 'Sky News',
    domain: 'news.sky.com',
    region: 'United Kingdom',
    type: 'Broadcast News',
  },
  'apnews.com': {
    name: 'Associated Press',
    domain: 'apnews.com',
    region: 'International',
    type: 'Wire Agency',
  },
  'reuters.com': {
    name: 'Reuters',
    domain: 'reuters.com',
    region: 'International',
    type: 'Wire Agency',
  },
  'npr.org': {
    name: 'NPR',
    domain: 'npr.org',
    region: 'United States',
    type: 'Public Broadcaster',
  },
  'pbs.org': {
    name: 'PBS NewsHour',
    domain: 'pbs.org',
    region: 'United States',
    type: 'Public Broadcaster',
  },
  'dw.com': {
    name: 'Deutsche Welle',
    domain: 'dw.com',
    region: 'Germany / Europe',
    type: 'Public Broadcaster',
  },
  'france24.com': {
    name: 'France 24',
    domain: 'france24.com',
    region: 'France / Europe',
    type: 'Public Broadcaster',
  },
  'aljazeera.com': {
    name: 'Al Jazeera',
    domain: 'aljazeera.com',
    region: 'Global / Doha',
    type: 'International Broadcaster',
  },
  'abc.net.au': {
    name: 'ABC News (AU)',
    domain: 'abc.net.au',
    region: 'Australia / Asia-Pacific',
    type: 'Public Broadcaster',
  },
  'cbc.ca': {
    name: 'CBC News',
    domain: 'cbc.ca',
    region: 'Canada',
    type: 'Public Broadcaster',
  },
  'euronews.com': {
    name: 'Euronews',
    domain: 'euronews.com',
    region: 'Europe',
    type: 'International Broadcaster',
  },
  'arstechnica.com': {
    name: 'Ars Technica',
    domain: 'arstechnica.com',
    region: 'International',
    type: 'Science & Tech Desk',
  },
  'independent.co.uk': {
    name: 'The Independent',
    domain: 'independent.co.uk',
    region: 'United Kingdom',
    type: 'Digital Broadsheet',
  },
  'irishtimes.com': {
    name: 'The Irish Times',
    domain: 'irishtimes.com',
    region: 'Ireland / Europe',
    type: 'Broadsheet Newspaper',
  },
  'channelnewsasia.com': {
    name: 'CNA',
    domain: 'channelnewsasia.com',
    region: 'Singapore / Asia',
    type: 'Broadcast News',
  },
  'sciencedaily.com': {
    name: 'ScienceDaily',
    domain: 'sciencedaily.com',
    region: 'International',
    type: 'Science Wire',
  },
  'cnbc.com': {
    name: 'CNBC',
    domain: 'cnbc.com',
    region: 'United States / Global',
    type: 'Financial & Markets Desk',
  },
  'straitstimes.com': {
    name: 'The Straits Times',
    domain: 'straitstimes.com',
    region: 'Singapore / International',
    type: 'Broadsheet Newspaper',
  },
  'politico.eu': {
    name: 'Politico',
    domain: 'politico.eu',
    region: 'Europe',
    type: 'Political & Policy Desk',
  },
  'politico.com': {
    name: 'Politico',
    domain: 'politico.com',
    region: 'United States',
    type: 'Political & Policy Desk',
  },
  'rte.ie': {
    name: 'RTÉ News',
    domain: 'rte.ie',
    region: 'Ireland / Europe',
    type: 'Public Broadcaster',
  },
  'rnz.co.nz': {
    name: 'RNZ',
    domain: 'rnz.co.nz',
    region: 'New Zealand / Pacific',
    type: 'Public Broadcaster',
  },
  'globalnews.ca': {
    name: 'Global News',
    domain: 'globalnews.ca',
    region: 'Canada',
    type: 'Broadcast News',
  },
  'cbsnews.com': {
    name: 'CBS News',
    domain: 'cbsnews.com',
    region: 'United States',
    type: 'Broadcast News',
  },
  'nbcnews.com': {
    name: 'NBC News',
    domain: 'nbcnews.com',
    region: 'United States',
    type: 'Broadcast News',
  },
  'abcnews.com': {
    name: 'ABC News',
    domain: 'abcnews.com',
    region: 'United States',
    type: 'Broadcast News',
  },
  'abcnews.go.com': {
    name: 'ABC News',
    domain: 'abcnews.go.com',
    region: 'United States',
    type: 'Broadcast News',
  },
  'news.yahoo.com': {
    name: 'Yahoo News',
    domain: 'news.yahoo.com',
    region: 'International',
    type: 'News & Wire Desk',
  },
  'finance.yahoo.com': {
    name: 'Yahoo Finance',
    domain: 'finance.yahoo.com',
    region: 'International',
    type: 'Markets & Wire Desk',
  },
  'skysports.com': {
    name: 'Sky Sports',
    domain: 'skysports.com',
    region: 'United Kingdom',
    type: 'Broadcast Sport Desk',
  },
  'espn.co.uk': {
    name: 'ESPN',
    domain: 'espn.co.uk',
    region: 'UK / International',
    type: 'Sports Desk',
  },
  'espn.com': {
    name: 'ESPN',
    domain: 'espn.com',
    region: 'International',
    type: 'Sports Desk',
  },
};

export const RSS_FEEDS: FeedConfig[] = [
  // United Kingdom
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'uk',
    url: 'https://feeds.bbci.co.uk/news/uk/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'uk',
    url: 'https://www.theguardian.com/uk-news/rss',
  },
  {
    name: 'Sky News',
    domain: 'news.sky.com',
    region: 'United Kingdom',
    type: 'Broadcast News',
    section: 'uk',
    url: 'https://feeds.skynews.com/feeds/rss/uk.xml',
  },
  {
    name: 'The Independent',
    domain: 'independent.co.uk',
    region: 'United Kingdom',
    type: 'Digital Broadsheet',
    section: 'uk',
    url: 'https://www.independent.co.uk/news/uk/rss',
  },

  // World & International
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'world',
    url: 'https://www.theguardian.com/world/rss',
  },
  {
    name: 'Sky News',
    domain: 'news.sky.com',
    region: 'United Kingdom',
    type: 'Broadcast News',
    section: 'world',
    url: 'https://feeds.skynews.com/feeds/rss/world.xml',
  },
  {
    name: 'The Independent',
    domain: 'independent.co.uk',
    region: 'United Kingdom',
    type: 'Digital Broadsheet',
    section: 'world',
    url: 'https://www.independent.co.uk/news/world/rss',
  },
  {
    name: 'The Irish Times',
    domain: 'irishtimes.com',
    region: 'Ireland / Europe',
    type: 'Broadsheet Newspaper',
    section: 'world',
    url: 'https://www.irishtimes.com/arc/outboundfeeds/rss/',
  },
  {
    name: 'RTÉ News',
    domain: 'rte.ie',
    region: 'Ireland / Europe',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.rte.ie/feeds/rss/?index=/news/',
  },
  {
    name: 'Euronews',
    domain: 'euronews.com',
    region: 'Europe',
    type: 'International Broadcaster',
    section: 'world',
    url: 'https://www.euronews.com/rss?format=mrss&level=theme&name=news',
  },
  {
    name: 'CBC News',
    domain: 'cbc.ca',
    region: 'Canada',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.cbc.ca/webfeed/rss/rss-world',
  },
  {
    name: 'CNA',
    domain: 'channelnewsasia.com',
    region: 'Singapore / Asia',
    type: 'Broadcast News',
    section: 'world',
    url: 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml',
  },
  {
    name: 'Reuters',
    domain: 'reuters.com',
    region: 'International',
    type: 'Wire Agency',
    section: 'world',
    url: 'https://news.google.com/rss/search?q=site:reuters.com/world+when:2d&hl=en-GB&gl=GB&ceid=GB:en',
    isGoogleProxy: true,
  },
  {
    name: 'Associated Press',
    domain: 'apnews.com',
    region: 'International',
    type: 'Wire Agency',
    section: 'world',
    url: 'https://news.google.com/rss/search?q=site:apnews.com+when:2d&hl=en-GB&gl=GB&ceid=GB:en',
    isGoogleProxy: true,
  },
  {
    name: 'Deutsche Welle',
    domain: 'dw.com',
    region: 'Germany / Europe',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://rss.dw.com/xml/rss-en-all',
  },
  {
    name: 'France 24',
    domain: 'france24.com',
    region: 'France / Europe',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.france24.com/en/rss',
  },
  {
    name: 'Al Jazeera',
    domain: 'aljazeera.com',
    region: 'Global / Doha',
    type: 'International Broadcaster',
    section: 'world',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
  },
  {
    name: 'NPR',
    domain: 'npr.org',
    region: 'United States',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://feeds.npr.org/1004/rss.xml',
  },
  {
    name: 'PBS NewsHour',
    domain: 'pbs.org',
    region: 'United States',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.pbs.org/newshour/feeds/rss/headlines',
  },
  {
    name: 'ABC News (AU)',
    domain: 'abc.net.au',
    region: 'Australia / Asia-Pacific',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.abc.net.au/news/feed/2942460/rss.xml',
  },
  {
    name: 'ABC News',
    domain: 'abcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'world',
    url: 'https://abcnews.com/abcnews/internationalheadlines',
  },
  {
    name: 'CBS News',
    domain: 'cbsnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'world',
    url: 'https://www.cbsnews.com/latest/rss/world',
  },
  {
    name: 'NBC News',
    domain: 'nbcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'world',
    url: 'https://feeds.nbcnews.com/nbcnews/public/world',
  },
  {
    name: 'Global News',
    domain: 'globalnews.ca',
    region: 'Canada',
    type: 'Broadcast News',
    section: 'world',
    url: 'https://globalnews.ca/world/feed/',
  },
  {
    name: 'RNZ',
    domain: 'rnz.co.nz',
    region: 'New Zealand / Pacific',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.rnz.co.nz/rss/world.xml',
  },
  {
    name: 'RNZ',
    domain: 'rnz.co.nz',
    region: 'New Zealand / Pacific',
    type: 'Public Broadcaster',
    section: 'world',
    url: 'https://www.rnz.co.nz/rss/pacific.xml',
  },
  {
    name: 'The Straits Times',
    domain: 'straitstimes.com',
    region: 'Singapore / International',
    type: 'Broadsheet Newspaper',
    section: 'world',
    url: 'https://www.straitstimes.com/news/world/rss.xml',
  },
  {
    name: 'The Straits Times',
    domain: 'straitstimes.com',
    region: 'Singapore / International',
    type: 'Broadsheet Newspaper',
    section: 'world',
    url: 'https://www.straitstimes.com/news/asia/rss.xml',
  },
  {
    name: 'Yahoo News',
    domain: 'news.yahoo.com',
    region: 'International',
    type: 'News & Wire Desk',
    section: 'world',
    url: 'https://news.yahoo.com/rss/',
    allowedLinkHosts: ['news.yahoo.com', 'yahoo.com'],
  },

  // Business & Economy
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'business',
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'business',
    url: 'https://www.theguardian.com/uk/business/rss',
  },
  {
    name: 'Sky News',
    domain: 'news.sky.com',
    region: 'United Kingdom',
    type: 'Broadcast News',
    section: 'business',
    url: 'https://feeds.skynews.com/feeds/rss/business.xml',
  },
  {
    name: 'NPR',
    domain: 'npr.org',
    region: 'United States',
    type: 'Public Broadcaster',
    section: 'business',
    url: 'https://feeds.npr.org/1001/rss.xml',
  },
  {
    name: 'CNBC',
    domain: 'cnbc.com',
    region: 'United States / Global',
    type: 'Financial & Markets Desk',
    section: 'business',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258',
  },
  {
    name: 'CNBC',
    domain: 'cnbc.com',
    region: 'United States / Global',
    type: 'Financial & Markets Desk',
    section: 'business',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839135',
  },
  {
    name: 'CNBC',
    domain: 'cnbc.com',
    region: 'United States / Global',
    type: 'Financial & Markets Desk',
    section: 'business',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664',
  },
  {
    name: 'CNBC',
    domain: 'cnbc.com',
    region: 'United States / Global',
    type: 'Financial & Markets Desk',
    section: 'world',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362',
  },
  {
    name: 'Deutsche Welle',
    domain: 'dw.com',
    region: 'Germany / Europe',
    type: 'Public Broadcaster',
    section: 'business',
    url: 'https://rss.dw.com/xml/rss-en-bus',
  },
  {
    name: 'France 24',
    domain: 'france24.com',
    region: 'France / Europe',
    type: 'Public Broadcaster',
    section: 'business',
    url: 'https://www.france24.com/en/business-tech/rss',
  },
  {
    name: 'Reuters',
    domain: 'reuters.com',
    region: 'International',
    type: 'Wire Agency',
    section: 'business',
    url: 'https://news.google.com/rss/search?q=site:reuters.com/business+OR+site:reuters.com/markets+when:2d&hl=en-GB&gl=GB&ceid=GB:en',
    isGoogleProxy: true,
  },
  {
    name: 'CBC News',
    domain: 'cbc.ca',
    region: 'Canada',
    type: 'Public Broadcaster',
    section: 'business',
    url: 'https://www.cbc.ca/webfeed/rss/rss-business',
  },
  {
    name: 'ABC News',
    domain: 'abcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'business',
    url: 'https://abcnews.com/abcnews/businessheadlines',
  },
  {
    name: 'CBS News',
    domain: 'cbsnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'business',
    url: 'https://www.cbsnews.com/latest/rss/moneywatch',
  },
  {
    name: 'NBC News',
    domain: 'nbcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'business',
    url: 'https://feeds.nbcnews.com/nbcnews/public/business',
  },
  {
    name: 'Global News',
    domain: 'globalnews.ca',
    region: 'Canada',
    type: 'Broadcast News',
    section: 'business',
    url: 'https://globalnews.ca/money/feed/',
  },
  {
    name: 'RNZ',
    domain: 'rnz.co.nz',
    region: 'New Zealand / Pacific',
    type: 'Public Broadcaster',
    section: 'business',
    url: 'https://www.rnz.co.nz/rss/business.xml',
  },
  {
    name: 'The Straits Times',
    domain: 'straitstimes.com',
    region: 'Singapore / International',
    type: 'Broadsheet Newspaper',
    section: 'business',
    url: 'https://www.straitstimes.com/news/business/rss.xml',
  },
  {
    name: 'Yahoo Finance',
    domain: 'finance.yahoo.com',
    region: 'International',
    type: 'Markets & Wire Desk',
    section: 'business',
    url: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=^GSPC,^DJI,^IXIC&region=US&lang=en-US',
    allowedLinkHosts: ['finance.yahoo.com'],
  },

  // Politics
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'politics',
    url: 'https://feeds.bbci.co.uk/news/politics/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'politics',
    url: 'https://www.theguardian.com/politics/rss',
  },
  {
    name: 'Sky News',
    domain: 'news.sky.com',
    region: 'United Kingdom',
    type: 'Broadcast News',
    section: 'politics',
    url: 'https://feeds.skynews.com/feeds/rss/politics.xml',
  },
  {
    name: 'Politico',
    domain: 'politico.eu',
    region: 'Europe',
    type: 'Political & Policy Desk',
    section: 'politics',
    url: 'https://www.politico.eu/feed/',
  },
  {
    name: 'Politico',
    domain: 'politico.com',
    region: 'United States',
    type: 'Political & Policy Desk',
    section: 'politics',
    url: 'https://rss.politico.com/politics-news.xml',
  },
  {
    name: 'ABC News',
    domain: 'abcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'politics',
    url: 'https://abcnews.com/abcnews/politicsheadlines',
  },
  {
    name: 'CBS News',
    domain: 'cbsnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'politics',
    url: 'https://www.cbsnews.com/latest/rss/politics',
  },
  {
    name: 'NBC News',
    domain: 'nbcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'politics',
    url: 'https://feeds.nbcnews.com/nbcnews/public/politics',
  },
  {
    name: 'Global News',
    domain: 'globalnews.ca',
    region: 'Canada',
    type: 'Broadcast News',
    section: 'politics',
    url: 'https://globalnews.ca/politics/feed/',
  },
  {
    name: 'RNZ',
    domain: 'rnz.co.nz',
    region: 'New Zealand / Pacific',
    type: 'Public Broadcaster',
    section: 'politics',
    url: 'https://www.rnz.co.nz/rss/political.xml',
  },

  // Science & Technology
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'tech',
    url: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'tech',
    url: 'https://www.theguardian.com/uk/technology/rss',
  },
  {
    name: 'Ars Technica',
    domain: 'arstechnica.com',
    region: 'International',
    type: 'Science & Tech Desk',
    section: 'tech',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
  },
  {
    name: 'ScienceDaily',
    domain: 'sciencedaily.com',
    region: 'International',
    type: 'Science Wire',
    section: 'tech',
    url: 'https://www.sciencedaily.com/rss/top/science.xml',
  },
  {
    name: 'Reuters',
    domain: 'reuters.com',
    region: 'International',
    type: 'Wire Agency',
    section: 'tech',
    url: 'https://news.google.com/rss/search?q=site:reuters.com/technology+when:2d&hl=en-GB&gl=GB&ceid=GB:en',
    isGoogleProxy: true,
  },
  {
    name: 'ABC News',
    domain: 'abcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'tech',
    url: 'https://abcnews.com/abcnews/technologyheadlines',
  },
  {
    name: 'CBS News',
    domain: 'cbsnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'tech',
    url: 'https://www.cbsnews.com/latest/rss/technology',
  },
  {
    name: 'NBC News',
    domain: 'nbcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'tech',
    url: 'https://feeds.nbcnews.com/nbcnews/public/tech',
  },
  {
    name: 'Global News',
    domain: 'globalnews.ca',
    region: 'Canada',
    type: 'Broadcast News',
    section: 'tech',
    url: 'https://globalnews.ca/tech/feed/',
  },

  // Sport
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'sport',
    url: 'https://feeds.bbci.co.uk/sport/rss.xml',
  },
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'sport',
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'sport',
    url: 'https://www.theguardian.com/uk/sport/rss',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'sport',
    url: 'https://www.theguardian.com/football/rss',
  },
  {
    name: 'Sky Sports',
    domain: 'skysports.com',
    region: 'United Kingdom',
    type: 'Broadcast Sport Desk',
    section: 'sport',
    url: 'https://www.skysports.com/rss/12040',
  },
  {
    name: 'ESPN',
    domain: 'espn.com',
    region: 'International',
    type: 'Sports Desk',
    section: 'sport',
    url: 'https://www.espn.com/espn/rss/news',
  },

  // Culture & Arts
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'culture',
    url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml',
  },
  {
    name: 'The Guardian',
    domain: 'theguardian.com',
    region: 'United Kingdom',
    type: 'Broadsheet Newspaper',
    section: 'culture',
    url: 'https://www.theguardian.com/uk/culture/rss',
  },
  {
    name: 'NPR',
    domain: 'npr.org',
    region: 'United States',
    type: 'Public Broadcaster',
    section: 'culture',
    url: 'https://feeds.npr.org/1008/rss.xml',
  },

  // Health & Medicine
  {
    name: 'BBC News',
    domain: 'bbc.co.uk',
    region: 'United Kingdom',
    type: 'Public Broadcaster',
    section: 'health',
    url: 'https://feeds.bbci.co.uk/news/health/rss.xml',
  },
  {
    name: 'NPR',
    domain: 'npr.org',
    region: 'United States',
    type: 'Public Broadcaster',
    section: 'health',
    url: 'https://feeds.npr.org/1128/rss.xml',
  },
  {
    name: 'ABC News',
    domain: 'abcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'health',
    url: 'https://abcnews.com/abcnews/healthheadlines',
  },
  {
    name: 'CBS News',
    domain: 'cbsnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'health',
    url: 'https://www.cbsnews.com/latest/rss/health',
  },
  {
    name: 'NBC News',
    domain: 'nbcnews.com',
    region: 'United States',
    type: 'Broadcast News',
    section: 'health',
    url: 'https://feeds.nbcnews.com/nbcnews/public/health',
  },
  {
    name: 'Global News',
    domain: 'globalnews.ca',
    region: 'Canada',
    type: 'Broadcast News',
    section: 'health',
    url: 'https://globalnews.ca/health/feed/',
  },
];

export function getReputableMeta(rawUrl: string): SourceMeta | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (REPUTABLE_DOMAINS[hostname]) {
      return REPUTABLE_DOMAINS[hostname];
    }
    for (const [domain, meta] of Object.entries(REPUTABLE_DOMAINS)) {
      if (hostname.endsWith(`.${domain}`)) {
        return meta;
      }
    }
    return null;
  } catch {
    return null;
  }
}

const EXCLUDED_URL_PATTERNS = [
  /\/opinion\//i,
  /\/commentisfree\//i,
  /\/editorial\//i,
  /\/letters\//i,
  /\/podcasts?\//i,
  /\/videos?\//i,
  /\/audio\//i,
  /\/crosswords?\//i,
  /\/games?\//i,
  /\/quizzes?\//i,
  /\/cartoon/i,
  /\/pictures\//i,
  /\/in-pictures/i,
  /\/thefilter(?:-us)?\//i,
  /\/shopping\//i,
  /\/deals\//i,
  /\/best-deals/i,
  /\/buying-guides?\//i,
  /\/gift-guides?\//i,
  /\/voucher/i,
  /\/coupons?\//i,
  /\/promo-codes?\//i,
  /\/recommends?\//i,
  /\/sports?\/liveblog/i,
  /\/environment\//i,
];

const EXCLUDED_TITLE_PATTERNS = [
  /^opinion[:\s|]/i,
  /^editorial[:\s|]/i,
  /^comment[:\s|]/i,
  /\bpodcast\b/i,
  /\bcrossword\b/i,
  /\bquiz:\b/i,
  /\bin pictures\b/i,
  /\bwatch:\s/i,
  /\blisten:\s/i,
  /\b(?:\d+\s+)?(?:best|cheap|top)\b[^:]*\b(?:deals?|sales?|discounts?|buys?|gifts?|picks?)\b/i,
  /^we found\s+\d+\b.*\bdeals?\b/i,
  /\bdeals?\s+(?:we found|you can|worth buying|to shop|ars could find)\b/i,
  /\bblack friday\s+(?:deals?|sales?\s+live|guide|picks?|bargains?)\b/i,
  /\bcyber monday\s+(?:deals?|sales?\s+live|guide|picks?|bargains?)\b/i,
  /\bamazon prime day\s+(?:deals?|guide|picks?)\b/i,
  /\b(?:buying guide|gift guide|promo code|discount code|coupon code)\b/i,
];

export function isFactualNewsUrl(rawUrl: string, title = ''): boolean {
  if (!rawUrl) return false;
  for (const pattern of EXCLUDED_URL_PATTERNS) {
    if (pattern.test(rawUrl)) return false;
  }
  for (const pattern of EXCLUDED_TITLE_PATTERNS) {
    if (pattern.test(title)) return false;
  }
  return true;
}

export function isLiveBlogUrl(rawUrl: string, title = ''): boolean {
  if (rawUrl && (/\/live(?:-|\/)/i.test(rawUrl) || /liveblog/i.test(rawUrl))) {
    return true;
  }
  if (
    title &&
    (/\b(?:business live|uk politics live|politics live|markets live|live updates)\b/i.test(title) ||
      /(?:–|—|-)\s*(?:[a-z]+\s+){0,2}live$/i.test(title.trim()) ||
      /(?:–|—|-)\s*as it happened$/i.test(title.trim()) ||
      /(?:–|—|-|:)\s*live(?:\s+updates)?$/i.test(title.trim()))
  ) {
    return true;
  }
  return false;
}

export function extractBingTargetUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname.endsWith('bing.com') &&
      parsed.pathname.includes('apiclick.aspx')
    ) {
      const target = parsed.searchParams.get('url');
      if (target) return target;
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}
