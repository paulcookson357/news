export type CoreCategory =
  | 'uk'
  | 'world'
  | 'business'
  | 'politics'
  | 'tech'
  | 'sport'
  | 'culture'
  | 'health';
export type StoryCategory = CoreCategory | (string & {});
export type NewsSection = 'front' | StoryCategory;
export type EditionSlot = 'morning' | 'midday' | 'evening';

export interface MatchedTopic {
  slug: string;
  label: string;
}

export interface EditionSection {
  id: StoryCategory;
  label: string;
  isCustom?: boolean;
  weight?: number;
}

export interface InterestTopic {
  slug: string;
  label: string;
  searchQueries: string[];
  keywords: string[];
  cumulativeScore: number;
  effectiveWeight: number;
  likeCount: number;
  lastLikedAt: string;
}

export interface InterestKeyword {
  keyword: string;
  displayTerm: string;
  isProperNoun: boolean;
  topicSlug: string;
  cumulativeScore: number;
  effectiveWeight: number;
  hitCount: number;
  lastLikedAt: string;
}

export interface InterestProfile {
  likedStoryIds: string[];
  topics: InterestTopic[];
  keywords: InterestKeyword[];
}

export interface SourceMeta {
  name: string;
  domain: string;
  region: string;
  type: string;
}

export interface StorySource extends SourceMeta {
  url: string;
  title: string;
  publishedAt: string;
  snippet?: string;
}

export interface StorySummary {
  id: string;
  title: string;
  summary: string;
  section: StoryCategory;
  sectionLabel?: string;
  matchedTopic?: MatchedTopic;
  publishedAt: string;
  sources: StorySource[];
  primarySource: string;
  score: number;
  imageUrl?: string;
  imageSource?: string;
}

export interface RawArticle extends SourceMeta {
  id: string;
  title: string;
  snippet: string;
  url: string;
  publishedAt: string;
  section: StoryCategory;
  topicSlug?: string;
  topicLabel?: string;
  tokens: string[];
  properNouns: string[];
  imageUrl?: string;
  imageWidth?: number;
}

export interface Edition {
  id?: string;
  updatedAt: string;
  editionDate: string;
  editionDay?: string;
  editionSlot?: EditionSlot;
  stories: StorySummary[];
  sections?: EditionSection[];
  sourcesChecked: number;
  sourcesSucceeded: number;
  activeSourceNames: string[];
}

export interface EditionArchiveItem {
  id: string;
  editionDay: string;
  editionDate: string;
  editionSlot: EditionSlot;
  updatedAt: string;
  sourcesChecked: number;
  sourcesSucceeded: number;
  storyCount: number;
}

export interface UpdateStats {
  newStoriesCount: number;
  totalStoriesCount: number;
  sourcesChecked: number;
  sourcesSucceeded: number;
  durationMs: number;
}

export interface DeepDiveSection {
  heading: string;
  paragraphs: string[];
}

export interface DeepDiveSourceDetail extends SourceMeta {
  title: string;
  url: string;
  publishedAt: string;
  wordCount: number;
  excerpt: string;
  fetchStatus: 'extracted' | 'snippet';
}

export interface DeepDiveArticle {
  id: string;
  title: string;
  section: StoryCategory;
  standfirst: string;
  keyFacts: string[];
  sections: DeepDiveSection[];
  sources: DeepDiveSourceDetail[];
  editorialNote: string;
  synthesisMode: 'ai' | 'algorithmic';
  generatedAt: string;
  searchQueriesUsed: string[];
}
