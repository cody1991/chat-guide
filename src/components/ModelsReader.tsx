import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Languages,
  Loader2,
  PanelLeft,
  Settings,
  X,
} from 'lucide-react';
import manifestJson from '../data/models/manifest.json';
import type {
  ApiSettings,
  ChapterData,
  ChapterManifestItem,
  FontSizeOption,
  ReadingLayout,
  TranslationData,
} from '../types';
import {
  API_PRESETS,
  exportTranslationJson,
  hasCachedTranslation,
  loadApiSettings,
  loadCachedTranslation,
  saveApiSettings,
  translateChapterBatch,
} from '../utils/translator';

const manifest = manifestJson as ChapterManifestItem[];

const chapterModules = import.meta.glob<{ default: ChapterData }>('../data/models/chapters/*.json');
const translationModules = import.meta.glob<{ default: TranslationData }>(
  '../data/models/translations/*.json'
);

const BUILTIN_IDS = new Set(
  Object.keys(translationModules)
    .map((p) => p.match(/\/([^/]+)\.json$/)?.[1] || '')
    .filter(Boolean)
);

const READ_KEY = 'models_read_chapters_v1';
const BOOKMARKS_KEY = 'models_bookmarks_v1';
const ACTIVE_CHAPTER_KEY = 'models_active_chapter_v1';

function loadStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function saveStringSet(key: string, set: Set<string>) {
  localStorage.setItem(key, JSON.stringify(Array.from(set)));
}

export default function ModelsReader() {
  const { chapterId } = useParams<{ chapterId?: string }>();
  const navigate = useNavigate();

  const fallbackId = useMemo(() => {
    const saved = localStorage.getItem(ACTIVE_CHAPTER_KEY);
    if (saved && manifest.some((m) => m.id === saved)) return saved;
    return 'intro';
  }, []);

  const isValidChapter = Boolean(chapterId && manifest.some((m) => m.id === chapterId));
  const activeId = isValidChapter ? (chapterId as string) : fallbackId;

  useEffect(() => {
    if (!isValidChapter) {
      navigate(`/models/${fallbackId}`, { replace: true });
    }
  }, [isValidChapter, fallbackId, navigate]);
  const [chapter, setChapter] = useState<ChapterData | null>(null);
  const [translation, setTranslation] = useState<TranslationData | null>(null);
  const [translationSource, setTranslationSource] = useState<'builtin' | 'cached' | 'none'>('none');
  const [loading, setLoading] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 820);
  const [layout, setLayout] = useState<ReadingLayout>('side-by-side');
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [peekedIds, setPeekedIds] = useState<Set<string>>(new Set());

  const [readChapters, setReadChapters] = useState<Set<string>>(() => loadStringSet(READ_KEY));
  const [bookmarks, setBookmarks] = useState<Set<string>>(() => loadStringSet(BOOKMARKS_KEY));
  const [cachedIds, setCachedIds] = useState<Set<string>>(() => {
    const s = new Set<string>();
    for (const item of manifest) {
      if (hasCachedTranslation(item.id)) s.add(item.id);
    }
    return s;
  });

  // Translation & API settings state
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() => loadApiSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftSettings, setDraftSettings] = useState<ApiSettings>(apiSettings);
  const [translating, setTranslating] = useState(false);
  const [translateProgress, setTranslateProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [translateError, setTranslateError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const currentMeta = useMemo(
    () => manifest.find((m) => m.id === activeId) || manifest[0],
    [activeId]
  );

  const currentIndex = useMemo(
    () => manifest.findIndex((m) => m.id === activeId),
    [activeId]
  );

  const groupedManifest = useMemo(() => {
    const groups: Array<{ part: string; items: ChapterManifestItem[] }> = [];
    for (const item of manifest) {
      let g = groups.find((x) => x.part === item.part);
      if (!g) {
        g = { part: item.part, items: [] };
        groups.push(g);
      }
      g.items.push(item);
    }
    return groups;
  }, []);

  useEffect(() => {
    localStorage.setItem(ACTIVE_CHAPTER_KEY, activeId);
    setSearchQuery('');
    setOnlyBookmarked(false);
    setPeekedIds(new Set());
    setTranslateError(null);
    setTranslateProgress(null);
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setTranslating(false);
    }

    let cancelled = false;
    setLoading(true);

    async function load() {
      const chPath = `../data/models/chapters/${activeId}.json`;
      const trPath = `../data/models/translations/${activeId}.json`;
      const chLoader = chapterModules[chPath];
      const chMod = chLoader ? await chLoader() : null;

      let trData: TranslationData | null = null;
      let trSrc: 'builtin' | 'cached' | 'none' = 'none';

      const trLoader = translationModules[trPath];
      if (trLoader) {
        const trMod = await trLoader();
        trData = trMod.default;
        trSrc = 'builtin';
      } else {
        const cached = loadCachedTranslation(activeId);
        if (cached) {
          trData = cached;
          trSrc = 'cached';
        }
      }

      if (!cancelled) {
        setChapter(chMod ? chMod.default : null);
        setTranslation(trData);
        setTranslationSource(trSrc);
        setLoading(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  const toggleRead = (id: string) => {
    setReadChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveStringSet(READ_KEY, next);
      return next;
    });
  };

  const toggleBookmark = (paraId: string) => {
    const key = `${activeId}:${paraId}`;
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      saveStringSet(BOOKMARKS_KEY, next);
      return next;
    });
  };

  const togglePeek = (paraId: string) => {
    setPeekedIds((prev) => {
      const next = new Set(prev);
      if (next.has(paraId)) next.delete(paraId);
      else next.add(paraId);
      return next;
    });
  };

  const handleSelectChapter = (id: string) => {
    navigate(`/models/${id}`);
    if (window.innerWidth <= 820) {
      setSidebarOpen(false);
    }
  };

  const handleOpenSettings = () => {
    setDraftSettings(apiSettings);
    setSettingsOpen(true);
  };

  const handleSaveSettings = () => {
    saveApiSettings(draftSettings);
    setApiSettings(draftSettings);
    setSettingsOpen(false);
    setTranslateError(null);
  };

  const handleTranslateChapter = async () => {
    if (!chapter || translating) return;
    if (!apiSettings.apiKey.trim()) {
      setDraftSettings(apiSettings);
      setSettingsOpen(true);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setTranslating(true);
    setTranslateError(null);

    try {
      const existing = translationSource === 'cached' ? translation?.paragraphs || {} : {};
      const result = await translateChapterBatch({
        chapterId: chapter.id,
        chapterTitle: `${chapter.enTitle} (${chapter.zhTitle})`,
        paragraphs: chapter.paragraphs,
        settings: apiSettings,
        existing,
        onProgress: (done, total, merged) => {
          setTranslateProgress({ done, total });
          setTranslation({ id: chapter.id, paragraphs: merged });
          setTranslationSource('cached');
          setCachedIds((prev) => {
            const next = new Set(prev);
            next.add(chapter.id);
            return next;
          });
        },
        signal: controller.signal,
      });
      setTranslation(result);
      setTranslationSource('cached');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setTranslateError((err as Error).message || '翻译失败，请稍后重试。');
      }
    } finally {
      setTranslating(false);
      abortRef.current = null;
    }
  };

  const handleStopTranslate = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setTranslating(false);
  };

  const visibleParagraphs = useMemo(() => {
    if (!chapter) return [];
    const q = searchQuery.trim().toLowerCase();
    return chapter.paragraphs.filter((p) => {
      const bKey = `${activeId}:${p.id}`;
      if (onlyBookmarked && !bookmarks.has(bKey)) return false;
      if (!q) return true;
      const zh = translation?.paragraphs[p.id] || '';
      return p.en.toLowerCase().includes(q) || zh.toLowerCase().includes(q);
    });
  }, [chapter, searchQuery, onlyBookmarked, bookmarks, activeId, translation]);

  const translatedCount = useMemo(() => {
    if (!chapter || !translation) return 0;
    return chapter.paragraphs.filter((p) => Boolean(translation.paragraphs[p.id]?.trim())).length;
  }, [chapter, translation]);

  const estMinutes = Math.max(1, Math.round(currentMeta.wordCount / 220));
  const builtinCount = BUILTIN_IDS.size;
  const cachedOnlyCount = Array.from(cachedIds).filter((id) => !BUILTIN_IDS.has(id)).length;

  return (
    <div className="reader-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`reader-sidebar ${sidebarOpen ? '' : 'collapsed'}`} aria-label="章节目录">
        <div className="sidebar-header">
          <span className="sidebar-title">Models 全书目录</span>
          <span className="sidebar-stats">
            {builtinCount + cachedOnlyCount} / {manifest.length} 章含中文
          </span>
        </div>

        {groupedManifest.map((group) => (
          <div className="sidebar-group" key={group.part}>
            <div className="sidebar-group-label">{group.part}</div>
            {group.items.map((item) => {
              const isBuiltin = BUILTIN_IDS.has(item.id);
              const isCached = !isBuiltin && cachedIds.has(item.id);
              const isRead = readChapters.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`chapter-item ${item.id === activeId ? 'active' : ''}`}
                  onClick={() => handleSelectChapter(item.id)}
                >
                  <div className="chapter-item-top">
                    <span className="chapter-item-title">{item.zhTitle}</span>
                    {isRead && <CheckCircle2 size={14} className="read-check" />}
                  </div>
                  <div className="chapter-item-meta">
                    <span
                      className={`status-dot ${isBuiltin ? 'builtin' : isCached ? 'cached' : 'en-only'}`}
                      title={isBuiltin ? '已精翻' : isCached ? '已缓存译文' : '仅英文'}
                    />
                    {isBuiltin && <span className="chapter-badge status-text">已精翻</span>}
                    {isCached && <span className="chapter-badge cached-text">已缓存</span>}
                    {!isBuiltin && !isCached && (
                      <span className="chapter-badge status-text">仅英文</span>
                    )}
                    {item.priority === 'core' && (
                      <span className="chapter-badge core">核心必读</span>
                    )}
                    {item.priority === 'practical' && (
                      <span className="chapter-badge practical">实用</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </aside>

      <div className="reader-main">
        <div className="reader-toolbar">
          <div className="toolbar-group">
            <button
              type="button"
              className="tool-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              title="展开/收起目录"
            >
              <PanelLeft size={14} />
              <span>目录</span>
            </button>

            <div className="segmented" role="group" aria-label="排版模式">
              <button
                type="button"
                className={`seg-btn ${layout === 'side-by-side' ? 'active' : ''}`}
                onClick={() => setLayout('side-by-side')}
              >
                左右对照
              </button>
              <button
                type="button"
                className={`seg-btn ${layout === 'stacked' ? 'active' : ''}`}
                onClick={() => setLayout('stacked')}
              >
                上下对照
              </button>
              <button
                type="button"
                className={`seg-btn ${layout === 'en-only' ? 'active' : ''}`}
                onClick={() => setLayout('en-only')}
              >
                纯英文
              </button>
            </div>

            <div className="segmented" role="group" aria-label="字号">
              <button
                type="button"
                className={`seg-btn ${fontSize === 'sm' ? 'active' : ''}`}
                onClick={() => setFontSize('sm')}
              >
                小
              </button>
              <button
                type="button"
                className={`seg-btn ${fontSize === 'md' ? 'active' : ''}`}
                onClick={() => setFontSize('md')}
              >
                中
              </button>
              <button
                type="button"
                className={`seg-btn ${fontSize === 'lg' ? 'active' : ''}`}
                onClick={() => setFontSize('lg')}
              >
                大
              </button>
            </div>
          </div>

          <div className="toolbar-group">
            <input
              type="search"
              className="reader-search"
              placeholder="章内搜索中/英文…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <button
              type="button"
              className={`tool-btn ${onlyBookmarked ? 'active' : ''}`}
              onClick={() => setOnlyBookmarked((v) => !v)}
              title="只看收藏段落"
            >
              <Bookmark size={14} />
              <span>收藏</span>
            </button>

            <button type="button" className="tool-btn" onClick={handleOpenSettings}>
              <Settings size={14} />
              <span>API 设置</span>
            </button>

            {translationSource !== 'builtin' && (
              <>
                {translating ? (
                  <button type="button" className="tool-btn" onClick={handleStopTranslate}>
                    <Loader2 size={14} />
                    <span>
                      停止 ({translateProgress?.done || 0}/{translateProgress?.total || currentMeta.paragraphCount})
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tool-btn primary"
                    onClick={handleTranslateChapter}
                    disabled={loading || !chapter}
                  >
                    <Languages size={14} />
                    <span>
                      {translationSource === 'cached' && translatedCount < currentMeta.paragraphCount
                        ? '继续翻译'
                        : '一键翻译本章'}
                    </span>
                  </button>
                )}
              </>
            )}

            {translationSource === 'cached' && translation && (
              <button
                type="button"
                className="tool-btn"
                onClick={() => exportTranslationJson(translation)}
                title="导出本章中文译文 JSON"
              >
                <Download size={14} />
                <span>导出</span>
              </button>
            )}
          </div>
        </div>

        <main
          className={`reader-content font-${fontSize} ${layout === 'side-by-side' ? '' : 'narrow'}`}
        >
          <header className="chapter-header">
            <div className="chapter-part-label">{currentMeta.part}</div>
            <h1 className="chapter-zh-title">{currentMeta.zhTitle}</h1>
            <p className="chapter-en-title">{currentMeta.enTitle}</p>
            <div className="chapter-meta-row">
              <span>原书第 {currentMeta.pageStart}–{currentMeta.pageEnd} 页</span>
              <span>约 {currentMeta.wordCount.toLocaleString()} 词</span>
              <span>预计英文阅读 {estMinutes} 分钟</span>
              <span>
                {translationSource === 'builtin'
                  ? `中文精翻已就绪（${translatedCount}/${currentMeta.paragraphCount} 段）`
                  : translationSource === 'cached'
                    ? `浏览器缓存译文（${translatedCount}/${currentMeta.paragraphCount} 段）`
                    : '暂无中文译文'}
              </span>
            </div>
            <div className="summary-card">
              <strong>本章导读：</strong>
              {translation?.summaryZh || currentMeta.summaryZh}
            </div>
          </header>

          {translationSource === 'none' && !loading && (
            <div className="untranslated-banner">
              <p>
                本章目前导入了完整英文原文，尚未内置中文译文。你可以直接<strong>在对话里告诉我“继续翻 {currentMeta.zhTitle}”</strong>让我为你精翻写入本地文件；或者点击右上角 <strong>API 设置 / 一键翻译本章</strong> 用自己的 Key 在浏览器里即时生成并缓存。
              </p>
              <button type="button" className="tool-btn primary" onClick={handleTranslateChapter}>
                <Languages size={14} />
                <span>一键翻译本章</span>
              </button>
            </div>
          )}

          {translateError && <div className="translate-error">{translateError}</div>}

          {loading ? (
            <div className="empty-state">正在加载章节内容…</div>
          ) : visibleParagraphs.length === 0 ? (
            <div className="empty-state">
              {onlyBookmarked ? '这一章还没有收藏的段落。' : '没有匹配关键词的段落。'}
            </div>
          ) : (
            <div className="paragraphs-container">
              {visibleParagraphs.map((p) => {
                const zh = translation?.paragraphs[p.id];
                const isBookmarked = bookmarks.has(`${activeId}:${p.id}`);
                const isHeading = p.type === 'h';
                const isPeeked = peekedIds.has(p.id);

                return (
                  <article
                    key={p.id}
                    className={[
                      'para-row',
                      layout,
                      isHeading ? 'is-heading' : '',
                      isBookmarked ? 'bookmarked' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={layout === 'en-only' ? () => togglePeek(p.id) : undefined}
                  >
                    <p className="para-en">{p.en}</p>

                    {layout !== 'en-only' && (
                      <p className={`para-zh ${zh ? '' : 'missing'}`}>
                        {zh || '（待翻译）'}
                      </p>
                    )}

                    {layout === 'en-only' && (
                      <>
                        {isPeeked ? (
                          <p className={`para-zh ${zh ? '' : 'missing'}`}>
                            {zh || '（本章暂无中文译文，可点击“一键翻译本章”生成）'}
                          </p>
                        ) : (
                          !isHeading && (
                            <div className="peek-hint">点击查看中文译文</div>
                          )
                        )}
                      </>
                    )}

                    {!isHeading && (
                      <>
                        <button
                          type="button"
                          className="bookmark-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBookmark(p.id);
                          }}
                          title={isBookmarked ? '取消收藏' : '收藏这段'}
                          aria-label={isBookmarked ? '取消收藏' : '收藏这段'}
                        >
                          <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
                        </button>
                        <span className="para-id-tag">{p.id}</span>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <footer className="chapter-footer">
            <button
              type="button"
              className="tool-btn"
              disabled={currentIndex <= 0}
              onClick={() => handleSelectChapter(manifest[currentIndex - 1].id)}
            >
              <ChevronLeft size={15} />
              <span>
                {currentIndex > 0 ? manifest[currentIndex - 1].zhTitle : '已是第一章'}
              </span>
            </button>

            <button
              type="button"
              className={`tool-btn ${readChapters.has(activeId) ? 'active' : ''}`}
              onClick={() => toggleRead(activeId)}
            >
              <CheckCircle2 size={15} />
              <span>{readChapters.has(activeId) ? '本章已读' : '标记本章已读'}</span>
            </button>

            <button
              type="button"
              className="tool-btn"
              disabled={currentIndex >= manifest.length - 1}
              onClick={() => handleSelectChapter(manifest[currentIndex + 1].id)}
            >
              <span>
                {currentIndex < manifest.length - 1
                  ? manifest[currentIndex + 1].zhTitle
                  : '已是最后一章'}
              </span>
              <ChevronRight size={15} />
            </button>
          </footer>
        </main>
      </div>

      {settingsOpen && (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>翻译 API 设置（OpenAI 兼容）</h3>
              <button
                type="button"
                className="tool-btn"
                onClick={() => setSettingsOpen(false)}
                aria-label="关闭"
              >
                <X size={14} />
              </button>
            </div>

            <div className="preset-row">
              {API_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="tool-btn"
                  onClick={() =>
                    setDraftSettings((s) => ({
                      ...s,
                      baseUrl: preset.baseUrl,
                      model: preset.model,
                    }))
                  }
                >
                  填入 {preset.label} 预设
                </button>
              ))}
            </div>

            <div className="form-field">
              <label htmlFor="api-base-url">Base URL</label>
              <input
                id="api-base-url"
                type="text"
                value={draftSettings.baseUrl}
                onChange={(e) => setDraftSettings((s) => ({ ...s, baseUrl: e.target.value }))}
                placeholder="https://api.deepseek.com/v1"
              />
            </div>

            <div className="form-field">
              <label htmlFor="api-key">API Key</label>
              <input
                id="api-key"
                type="password"
                value={draftSettings.apiKey}
                onChange={(e) => setDraftSettings((s) => ({ ...s, apiKey: e.target.value }))}
                placeholder="sk-..."
              />
              <p className="form-hint">
                API Key 仅保存在你本机浏览器的 localStorage 中，翻译请求直接从浏览器发往你填写的接口，不经过任何第三方服务器。
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="api-model">模型名称</label>
              <input
                id="api-model"
                type="text"
                value={draftSettings.model}
                onChange={(e) => setDraftSettings((s) => ({ ...s, model: e.target.value }))}
                placeholder="deepseek-chat"
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="tool-btn" onClick={() => setSettingsOpen(false)}>
                取消
              </button>
              <button type="button" className="tool-btn primary" onClick={handleSaveSettings}>
                保存设置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
