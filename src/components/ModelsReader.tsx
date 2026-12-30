import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PanelLeft,
} from 'lucide-react';
import manifestJson from '../data/models/manifest.json';
import type {
  ChapterData,
  ChapterManifestItem,
  FontSizeOption,
  ReadingLayout,
  TranslationData,
} from '../types';

const manifest = manifestJson as ChapterManifestItem[];

const chapterModules = import.meta.glob<{ default: ChapterData }>('../data/models/chapters/*.json');
const translationModules = import.meta.glob<{ default: TranslationData }>(
  '../data/models/translations/*.json'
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
  const [loading, setLoading] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 820);
  const [layout, setLayout] = useState<ReadingLayout>('side-by-side');
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [peekedIds, setPeekedIds] = useState<Set<string>>(new Set());

  const [readChapters, setReadChapters] = useState<Set<string>>(() => loadStringSet(READ_KEY));
  const [bookmarks, setBookmarks] = useState<Set<string>>(() => loadStringSet(BOOKMARKS_KEY));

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

    let cancelled = false;
    setLoading(true);

    async function load() {
      const chPath = `../data/models/chapters/${activeId}.json`;
      const trPath = `../data/models/translations/${activeId}.json`;
      const chLoader = chapterModules[chPath];
      const trLoader = translationModules[trPath];
      const [chMod, trMod] = await Promise.all([
        chLoader ? chLoader() : Promise.resolve(null),
        trLoader ? trLoader() : Promise.resolve(null),
      ]);

      if (!cancelled) {
        setChapter(chMod ? chMod.default : null);
        setTranslation(trMod ? trMod.default : null);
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

  const estMinutes = Math.max(1, Math.round(currentMeta.wordCount / 220));

  return (
    <div className="reader-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`reader-sidebar ${sidebarOpen ? '' : 'collapsed'}`} aria-label="章节目录">
        <div className="sidebar-header">
          <span className="sidebar-title">Models 全书目录</span>
          <span className="sidebar-stats">已读 {readChapters.size} / {manifest.length} 章</span>
        </div>

        {groupedManifest.map((group) => (
          <div className="sidebar-group" key={group.part}>
            <div className="sidebar-group-label">{group.part}</div>
            {group.items.map((item) => {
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
                  {(item.priority === 'core' || item.priority === 'practical') && (
                    <div className="chapter-item-meta">
                      {item.priority === 'core' && (
                        <span className="chapter-badge core">核心必读</span>
                      )}
                      {item.priority === 'practical' && (
                        <span className="chapter-badge practical">实用</span>
                      )}
                    </div>
                  )}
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
              <span>全本中英对照</span>
            </div>
            <div className="summary-card">
              <strong>本章导读：</strong>
              {translation?.summaryZh || currentMeta.summaryZh}
            </div>
          </header>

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
                        {zh || '（译文加载中）'}
                      </p>
                    )}

                    {layout === 'en-only' && (
                      <>
                        {isPeeked ? (
                          <p className={`para-zh ${zh ? '' : 'missing'}`}>
                            {zh || '（译文加载中）'}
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
    </div>
  );
}
