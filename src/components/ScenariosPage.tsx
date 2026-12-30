import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bookmark, Shuffle } from 'lucide-react';
import type { ChatScenario } from '../types';

const scenarioModules = import.meta.glob<{ default: ChatScenario[] }>('../data/scenarios/*.json', {
  eager: true,
});

const ALL_SCENARIOS: ChatScenario[] = Object.values(scenarioModules)
  .flatMap((mod) => (Array.isArray(mod.default) ? mod.default : []))
  .sort((a, b) => a.id - b.id);

const TAB_DEFS = [
  { id: 'all', label: '全部' },
  { id: 'icebreak', label: 'App 开场破冰' },
  { id: 'daily', label: '日常聊天防冷场' },
  { id: 'boundary', label: '坦诚聊自己与边界' },
  { id: 'offline', label: '过渡到线下见面' },
  { id: 'advance', label: '关系推进与相处' },
] as const;

const VALID_CATS = new Set<string>(TAB_DEFS.map((t) => t.id));
const BOOKMARKS_KEY = 'chat_guide_bookmarks_v1';

function loadBookmarks(): Set<number> {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'number')) : new Set();
  } catch {
    return new Set();
  }
}

function saveBookmarks(set: Set<number>) {
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(Array.from(set)));
}

function pickRandomIds(pool: ChatScenario[], count: number): number[] {
  const copy = pool.map((s) => s.id);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export default function ScenariosPage() {
  const { cat } = useParams<{ cat?: string }>();
  const navigate = useNavigate();

  const activeCat = cat && VALID_CATS.has(cat) ? cat : 'all';

  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [bookmarks, setBookmarks] = useState<Set<number>>(() => loadBookmarks());
  const [randomIds, setRandomIds] = useState<number[] | null>(null);

  useEffect(() => {
    setRandomIds(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeCat]);

  const tabsWithCounts = useMemo(
    () =>
      TAB_DEFS.map((t) => ({
        ...t,
        count: t.id === 'all' ? ALL_SCENARIOS.length : ALL_SCENARIOS.filter((s) => s.cat === t.id).length,
      })),
    []
  );

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_SCENARIOS.filter((item) => {
      if (activeCat !== 'all' && item.cat !== activeCat) return false;
      if (onlyBookmarked && !bookmarks.has(item.id)) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.catLabel,
        item.prompt,
        item.bad,
        item.good.join(' '),
        item.note,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCat, searchQuery, onlyBookmarked, bookmarks]);

  const displayedScenarios = useMemo(() => {
    if (randomIds) {
      const idSet = new Set(randomIds);
      return ALL_SCENARIOS.filter((s) => idSet.has(s.id));
    }
    return filteredScenarios;
  }, [randomIds, filteredScenarios]);

  const handleCatChange = (catId: string) => {
    setRandomIds(null);
    if (catId === 'all') {
      navigate('/scenarios');
    } else {
      navigate(`/scenarios/${catId}`);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setRandomIds(null);
  };

  const handleToggleBookmarkedFilter = () => {
    setOnlyBookmarked((v) => !v);
    setRandomIds(null);
  };

  const toggleBookmark = (id: number) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveBookmarks(next);
      return next;
    });
  };

  const handleRandomFive = () => {
    const pool = filteredScenarios.length > 0 ? filteredScenarios : ALL_SCENARIOS;
    setRandomIds(pickRandomIds(pool, 5));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="guide-page scenarios-page">
      <div className="guide-sticky-controls">
        <div className="tabs" role="tablist" aria-label="场景分类">
          {tabsWithCounts.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeCat === tab.id && !randomIds ? 'active' : ''}`}
              onClick={() => handleCatChange(tab.id)}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="search-row guide-toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="搜关键词，比如：海外、加班、咖啡、单身、社恐…"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <button
            type="button"
            className={`tool-btn ${onlyBookmarked ? 'active' : ''}`}
            onClick={handleToggleBookmarkedFilter}
          >
            <Bookmark size={14} />
            <span>只看收藏 ({bookmarks.size})</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${randomIds ? 'active' : ''}`}
            onClick={handleRandomFive}
          >
            <Shuffle size={14} />
            <span>随机看 5 条</span>
          </button>
          {randomIds && (
            <button type="button" className="tool-btn" onClick={() => setRandomIds(null)}>
              返回列表
            </button>
          )}
          <span className="count-label">
            {randomIds ? '当前随机抽取 5 条' : `共 ${displayedScenarios.length} 个场景`}
          </span>
        </div>
      </div>

      {displayedScenarios.length === 0 ? (
        <div className="empty-state">
          {onlyBookmarked
            ? '还没有收藏的场景，点击卡片右上角书签即可收藏。'
            : '没找到匹配的场景，换个关键词或切回“全部”试试。'}
        </div>
      ) : (
        <div className="scenarios-list">
          {displayedScenarios.map((item) => {
            const isBookmarked = bookmarks.has(item.id);
            return (
              <article
                className={`scenario-card ${isBookmarked ? 'bookmarked' : ''}`}
                key={item.id}
              >
                <div className="scenario-top">
                  <h3 className="scenario-title">
                    {item.id}. {item.title}
                  </h3>
                  <div className="scenario-top-right">
                    <span className="scenario-cat">{item.catLabel}</span>
                    <button
                      type="button"
                      className={`scenario-bookmark-btn ${isBookmarked ? 'active' : ''}`}
                      onClick={() => toggleBookmark(item.id)}
                      title={isBookmarked ? '取消收藏' : '收藏这个场景'}
                      aria-label={isBookmarked ? '取消收藏' : '收藏这个场景'}
                    >
                      <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
                <div className="prompt-line">
                  <span className="label">对方说 / 情境：</span>
                  {item.prompt}
                </div>
                <div className="compare-grid">
                  <div className="reply-box bad">
                    <div className="reply-tag">容易冷场的“结案型”</div>
                    <p>{item.bad}</p>
                  </div>
                  <div className="reply-box good">
                    <div className="reply-tag">自然接力示范</div>
                    {item.good.map((text, idx) => (
                      <p key={idx}>
                        {item.good.length > 1 && (
                          <span className="reply-variant-label">参考 {idx + 1}：</span>
                        )}
                        {text}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="analysis-note">
                  <strong>拆解要点：</strong>
                  {item.note}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
