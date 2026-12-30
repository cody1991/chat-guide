import { useMemo, useState } from 'react';
import { PRACTICE_ITEMS, SCENARIOS } from '../data/chatGuideData';

const TAB_DEFS = [
  { id: 'all', label: '全部' },
  { id: 'icebreak', label: 'App 开场破冰' },
  { id: 'daily', label: '日常聊天防冷场' },
  { id: 'boundary', label: '坦诚聊自己与边界' },
  { id: 'offline', label: '过渡到线下见面' },
  { id: 'advance', label: '关系推进与相处' },
] as const;

export default function ChatGuide() {
  const [activeCat, setActiveCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Practice sandbox state
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [draftReply, setDraftReply] = useState('');
  const [checks, setChecks] = useState([false, false, false]);
  const [showRef, setShowRef] = useState(false);

  const tabsWithCounts = useMemo(
    () =>
      TAB_DEFS.map((t) => ({
        ...t,
        count: t.id === 'all' ? SCENARIOS.length : SCENARIOS.filter((s) => s.cat === t.id).length,
      })),
    []
  );

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCENARIOS.filter((item) => {
      const matchCat = activeCat === 'all' || item.cat === activeCat;
      if (!matchCat) return false;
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
  }, [activeCat, searchQuery]);

  const currentPractice = PRACTICE_ITEMS[practiceIdx];

  const switchPractice = (nextIdx: number) => {
    const normalized = (nextIdx + PRACTICE_ITEMS.length) % PRACTICE_ITEMS.length;
    setPracticeIdx(normalized);
    setDraftReply('');
    setChecks([false, false, false]);
    setShowRef(false);
  };

  return (
    <div className="guide-page">
      <header className="guide-hero">
        <div className="eyebrow">给内向理性人的 1对1 聊天备忘录</div>
        <h1>1对1自然聊天手册 · 接力不冷场指南</h1>
        <p>
          不背油腻话术，不演高能量外向，也不搞情绪拉扯。只帮你把“单句结案”的沟通习惯，慢慢换成松弛、真诚、好接话的日常节奏。
        </p>
      </header>

      <section className="guide-section">
        <div className="section-num">01 / READING ORDER</div>
        <h2>先读哪本：先解决“接话”，再稳住“心态”</h2>
        <p className="section-desc">
          两本书分工不同，按这个顺序读，对你目前准备重新开始 1 对 1 相处最顺手。
        </p>
        <div className="books-grid">
          <article className="book-card first">
            <span className="book-badge">第 1 本先读 · 工具性更强</span>
            <h3>《超级沟通者》</h3>
            <div className="book-meta">Supercommunicators · 查尔斯·杜希格</div>
            <p className="book-body">
              专门拆解“为什么有些人容易把天聊死”。它把日常对话分成事实、情绪、身份认同三个频道，逻辑结构非常清晰，很契合偏理性的思维习惯。有中文版，读起来快，当天就能拿来对照自己的回复。
            </p>
            <div className="book-focus">
              <strong>先看什么：</strong>
              重点看“对齐频道”和“怎么用具体问题接住对方”这两部分，能最快改掉“嗯确实”这种单句结案习惯。
            </div>
          </article>

          <article className="book-card second">
            <span className="book-badge">第 2 本再读 · 长期心态锚点</span>
            <h3>《Models》</h3>
            <div className="book-meta">Models: Attract Women Through Honesty · 马克·曼森</div>
            <p className="book-body">
              核心讲的不是“怎么追人”，而是怎么在两性相处里做到不讨好、不怕被拒绝、坦诚筛选同频的人。等你开始有线上聊天和线下见面后，用它来稳住得失心特别管用。本书全文已导入左侧“Models 双语阅读器”。
            </p>
            <div className="book-focus">
              <strong>读的时候记住：</strong>
              它允许你保留内向、允许短暂停顿，甚至鼓励你尽早筛掉不合适的人——这和你的真实状态是一致的。
            </div>
          </article>
        </div>
      </section>

      <section className="guide-section">
        <div className="section-num">02 / CORE PRINCIPLES</div>
        <h2>三条核心心法（发消息前停 3 秒想一下）</h2>
        <p className="section-desc">不用记复杂技巧，只要在按下发送键前，用这三个小念头过滤一遍就够了。</p>
        <div className="principles-grid">
          <div className="principle-card">
            <div className="principle-tag">心法 01</div>
            <h3>从“结案思维”切到“接力思维”</h3>
            <p>
              工作里我们习惯给出准确结论、关闭工单；但聊天需要留一个轻松的“接口”。回复如果只有一句“挺好的”“确实”“辛苦了”，对话就自然停在这里了。
            </p>
          </div>
          <div className="principle-card">
            <div className="principle-tag">心法 02</div>
            <h3>用“具体画面”替代“抽象评价”</h3>
            <p>
              抽象总结很难接，“出国确实需要勇气”是抽象的；“刚去海外工作那会儿天天吃冷三明治差点崩溃”是具体的。人总是更容易顺着一个小画面接下去。
            </p>
          </div>
          <div className="principle-card">
            <div className="principle-tag">心法 03</div>
            <h3>轻抛球，但别变成查户口</h3>
            <p>
              留接口不一定每次都要反问。有时候分享一句你自己的小感受或小经历，对方感兴趣自然会接；提问尽量留给“怎么/什么”，少用一问一答的审讯节奏。
            </p>
          </div>
        </div>
        <div className="formula-bar">
          <strong>三步轻量公式：</strong>
          接住关键词或情绪（让对方知道你在认真听） ＋ 补半句真实的小细节/小体验 ＋ <em>视情况</em>轻抛一个开放问题（不必每句都问）。
        </div>
      </section>

      <section className="guide-section">
        <div className="section-num">03 / SCENARIO LIBRARY</div>
        <h2>{SCENARIOS.length} 个真实 1 对 1 场景对照库</h2>
        <p className="section-desc">
          全部按你的真实处境编写（务实、偏安静、无油腻套路、无刻意讨好）。你可以按阶段筛选，或搜关键词直接对照。
        </p>

        <div className="tabs" role="tablist" aria-label="场景分类">
          {tabsWithCounts.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeCat === tab.id ? 'active' : ''}`}
              onClick={() => setActiveCat(tab.id)}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="search-row">
          <input
            type="search"
            className="search-input"
            placeholder="搜关键词，比如：海外、加班、咖啡、单身、社恐…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span className="count-label">
            显示 {filteredScenarios.length} / {SCENARIOS.length} 个场景
          </span>
        </div>

        {filteredScenarios.length === 0 ? (
          <div className="empty-state">没找到匹配的场景，换个关键词或切回“全部”试试。</div>
        ) : (
          <div className="scenarios-list">
            {filteredScenarios.map((item) => (
              <article className="scenario-card" key={item.id}>
                <div className="scenario-top">
                  <h3 className="scenario-title">
                    {item.id}. {item.title}
                  </h3>
                  <span className="scenario-cat">{item.catLabel}</span>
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
            ))}
          </div>
        )}
      </section>

      <section className="guide-section">
        <div className="section-num">04 / PRACTICE SANDBOX</div>
        <h2>动手练一练：改掉第一反应的“结案回复”</h2>
        <p className="section-desc">
          别急着看参考答案，试着用你自己平时说话的语气敲一句出来，再用下面的三个小勾检查一下手感。
        </p>

        <div className="practice-card">
          <div className="practice-header">
            <span className="practice-step">
              练习 {practiceIdx + 1} / {PRACTICE_ITEMS.length}
            </span>
            <span className="practice-context">{currentPractice.context}</span>
          </div>

          <div className="practice-prompt">{currentPractice.prompt}</div>

          <textarea
            className="practice-textarea"
            value={draftReply}
            onChange={(e) => setDraftReply(e.target.value)}
            placeholder="在这里写下你第一反应会怎么自然回复（不用华丽，像平常发微信一样就行）…"
          />

          <div className="checklist">
            {[
              '有没有具体画面/细节？',
              '有没有脱离单句总结？',
              '是否真实、不端着、不油腻？',
            ].map((label, idx) => (
              <label key={label} className={`check-item ${checks[idx] ? 'checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={checks[idx]}
                  onChange={(e) => {
                    const next = [...checks];
                    next[idx] = e.target.checked;
                    setChecks(next);
                  }}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="practice-actions">
            <button
              type="button"
              className="tool-btn primary"
              onClick={() => setShowRef((v) => !v)}
            >
              {showRef ? '收起参考思路' : '看看参考思路'}
            </button>
            <button
              type="button"
              className="tool-btn"
              onClick={() => switchPractice(practiceIdx - 1)}
            >
              上一题
            </button>
            <button
              type="button"
              className="tool-btn"
              onClick={() => switchPractice(practiceIdx + 1)}
            >
              下一题
            </button>
            <button
              type="button"
              className="tool-btn"
              onClick={() => {
                if (PRACTICE_ITEMS.length <= 1) return;
                let rand = Math.floor(Math.random() * PRACTICE_ITEMS.length);
                if (rand === practiceIdx) rand = (rand + 1) % PRACTICE_ITEMS.length;
                switchPractice(rand);
              }}
            >
              随机一题
            </button>
          </div>

          {showRef && (
            <div className="reference-box">
              <div className="ref-label">一种自然、不油腻的接力参考</div>
              <p style={{ margin: 0 }}>{currentPractice.ref}</p>
              <p className="ref-tip">{currentPractice.tip}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
