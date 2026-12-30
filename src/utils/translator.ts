import type { ApiSettings, Paragraph, TranslationData } from '../types';

const SETTINGS_KEY = 'models_api_settings_v1';
const CACHE_PREFIX = 'models_zh_cache_';

export const DEFAULT_API_SETTINGS: ApiSettings = {
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
};

export const API_PRESETS: Array<{ label: string; baseUrl: string; model: string }> = [
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
];

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_API_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ApiSettings>;
    return {
      baseUrl: parsed.baseUrl || DEFAULT_API_SETTINGS.baseUrl,
      apiKey: parsed.apiKey || '',
      model: parsed.model || DEFAULT_API_SETTINGS.model,
    };
  } catch {
    return DEFAULT_API_SETTINGS;
  }
}

export function saveApiSettings(settings: ApiSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadCachedTranslation(chapterId: string): TranslationData | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + chapterId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TranslationData;
    if (parsed && typeof parsed.paragraphs === 'object') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedTranslation(data: TranslationData): void {
  localStorage.setItem(CACHE_PREFIX + data.id, JSON.stringify(data));
}

export function hasCachedTranslation(chapterId: string): boolean {
  try {
    return Boolean(localStorage.getItem(CACHE_PREFIX + chapterId));
  } catch {
    return false;
  }
}

export function exportTranslationJson(data: TranslationData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${data.id}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function extractJsonObject(text: string): Record<string, string> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as Record<string, string>;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as Record<string, string>;
    }
    throw new Error('模型返回的内容不是有效的 JSON 对象，请重试或更换模型。');
  }
}

export async function translateChapterBatch(params: {
  chapterId: string;
  chapterTitle: string;
  paragraphs: Paragraph[];
  settings: ApiSettings;
  existing?: Record<string, string>;
  batchSize?: number;
  onProgress?: (done: number, total: number, merged: Record<string, string>) => void;
  signal?: AbortSignal;
}): Promise<TranslationData> {
  const {
    chapterId,
    chapterTitle,
    paragraphs,
    settings,
    existing = {},
    batchSize = 8,
    onProgress,
    signal,
  } = params;

  const baseUrl = settings.baseUrl.replace(/\/+$/, '');
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('请先在“API 设置”中填入有效的 API Key。');
  }

  const merged: Record<string, string> = { ...existing };
  const pending = paragraphs.filter((p) => !merged[p.id]?.trim());
  const total = paragraphs.length;
  let done = total - pending.length;
  onProgress?.(done, total, { ...merged });

  for (let i = 0; i < pending.length; i += batchSize) {
    const batch = pending.slice(i, i + batchSize);
    const payload: Record<string, string> = {};
    for (const item of batch) {
      payload[item.id] = item.en;
    }

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || DEFAULT_API_SETTINGS.model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              '你是一位优秀的英译中书籍译者。请将马克·曼森（Mark Manson）的《Models: Attract Women Through Honesty》段落翻译成自然、真诚、口语化但不油腻的简体中文。保留原意与直率语气，不要遗漏。只输出一个合法 JSON 对象，键名与输入段落 id 完全一致，值为对应的中文译文，不要添加任何解释或额外字段。',
          },
          {
            role: 'user',
            content: `章节：${chapterTitle}\n请翻译以下 JSON 中的每个段落：\n${JSON.stringify(payload)}`,
          },
        ],
      }),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`翻译请求失败 (${res.status})：${errText.slice(0, 180) || res.statusText}`);
    }

    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new Error('接口返回为空，请检查模型名称与 API 配置。');
    }

    const translatedBatch = extractJsonObject(content);
    for (const item of batch) {
      const val = translatedBatch[item.id];
      if (typeof val === 'string' && val.trim()) {
        merged[item.id] = val.trim();
      }
    }

    done = paragraphs.filter((p) => Boolean(merged[p.id]?.trim())).length;
    saveCachedTranslation({ id: chapterId, paragraphs: merged });
    onProgress?.(done, total, { ...merged });
  }

  const finalData: TranslationData = { id: chapterId, paragraphs: merged };
  saveCachedTranslation(finalData);
  return finalData;
}
