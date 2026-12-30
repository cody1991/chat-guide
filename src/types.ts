export type Priority = 'core' | 'practical' | 'normal';

export interface ChapterManifestItem {
  id: string;
  part: string;
  enTitle: string;
  zhTitle: string;
  priority: Priority;
  summaryZh: string;
  pageStart: number;
  pageEnd: number;
  paragraphCount: number;
  wordCount: number;
}

export interface Paragraph {
  id: string;
  type: 'h' | 'p';
  en: string;
}

export interface ChapterData {
  id: string;
  part: string;
  enTitle: string;
  zhTitle: string;
  paragraphs: Paragraph[];
}

export interface TranslationData {
  id: string;
  summaryZh?: string;
  paragraphs: Record<string, string>;
}

export type ReadingLayout = 'side-by-side' | 'stacked' | 'en-only';
export type FontSizeOption = 'sm' | 'md' | 'lg';

export interface ApiSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ChatScenario {
  id: number;
  cat: 'icebreak' | 'daily' | 'boundary' | 'offline';
  catLabel: string;
  title: string;
  prompt: string;
  bad: string;
  good: string[];
  note: string;
}

export interface PracticeItem {
  context: string;
  prompt: string;
  ref: string;
  tip: string;
}
