import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, MessageSquareText } from 'lucide-react';
import type { ChatScenario } from '../types';

const scenarioModules = import.meta.glob<{ default: ChatScenario[] }>('../data/scenarios/*.json', {
  eager: true,
});

const ALL_SCENARIOS: ChatScenario[] = Object.values(scenarioModules).flatMap((mod) =>
  Array.isArray(mod.default) ? mod.default : []
);

const CATEGORIES = [
  { id: 'icebreak', label: 'App 开场破冰' },
  { id: 'daily', label: '日常聊天防冷场' },
  { id: 'boundary', label: '坦诚聊自己与边界' },
  { id: 'offline', label: '过渡到线下见面' },
  { id: 'advance', label: '关系推进与相处' },
] as const;

export default function HomePage() {
  return (
    <div className="guide-page">
      <header className="guide-hero">
        <div className="eyebrow">给内向理性人的 1对1 聊天备忘录</div>
        <h1>Chat Guide · 自然聊天与阅读指南</h1>
        <p>
          不背油腻话术，不演高能量外向，也不搞情绪拉扯。只帮你把“单句结案”的沟通习惯，慢慢换成松弛、真诚、好接话的日常节奏。
        </p>
        <div className="home-cta-row">
          <Link to="/scenarios" className="tool-btn primary home-cta-btn">
            <MessageSquareText size={15} />
            <span>浏览 {ALL_SCENARIOS.length} 个场景库</span>
            <ArrowRight size={14} />
          </Link>
          <Link to="/models/intro" className="tool-btn home-cta-btn">
            <BookOpen size={15} />
            <span>阅读《Models》全本双语</span>
          </Link>
        </div>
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
              核心讲的不是“怎么追人”，而是怎么在两性相处里做到不讨好、不怕被拒绝、坦诚筛选同频的人。等你开始有线上聊天和线下见面后，用它来稳住得失心特别管用。
            </p>
            <div className="book-focus">
              <strong>读的时候记住：</strong>
              它允许你保留内向、允许短暂停顿，甚至鼓励你尽早筛掉不合适的人——这和你的真实状态是一致的。
            </div>
            <div className="book-action">
              <Link to="/models/intro" className="home-inline-link">
                进入全本中英对照阅读 <ArrowRight size={14} />
              </Link>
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
        <div className="section-num">03 / FIRST DATE PLAYBOOK</div>
        <h2>第一次见面实战模板（深圳）</h2>
        <p className="section-desc">
          低压力、不尴尬、时间完全可控。12 月到 2 月是深圳一年里最适合散步的季节，照着这个轻节奏走就行。
        </p>
        <div className="principles-grid">
          <div className="principle-card">
            <div className="principle-tag">黄金结构</div>
            <h3>下午 3 点喝咖啡 + 可选散步</h3>
            <p>
              先约 1 小时喝咖啡，聊得一般就礼貌告别；聊得舒服就顺势“外面天气挺好，附近走走”，并排散步比面对面大眼瞪小眼轻松十倍。避开看电影、排队网红店、吃相狼狈的菜。
            </p>
          </div>
          <div className="principle-card">
            <div className="principle-tag">深圳 3 个安静片区</div>
            <h3>自带“咖啡 + 散步”动线</h3>
            <p>
              南山·华侨城 OCT 创意园（独立咖啡 + 慢逛看展）；深圳湾万象城 / 人才公园（咖啡 + 海滨栈道散步）；福田·深业上城（三楼小镇咖啡 + 莲花山 / 笔架山公园）。
            </p>
          </div>
          <div className="principle-card">
            <div className="principle-tag">当天 4 个加分细节</div>
            <h3>稳重松弛、见好就收</h3>
            <p>
              提前 10 分钟到并选安静位；外在干净利落即可；前 3 分钟坦诚破冰（“好久没这样喝咖啡还有点小紧张”）；聊到 1.5–2 小时气氛正好时主动温和收尾，送至地铁口。
            </p>
          </div>
        </div>
      </section>

      <section className="guide-section">
        <div className="section-num">04 / QUICK ENTRY</div>
        <h2>按场景直接查阅（共 {ALL_SCENARIOS.length} 条）</h2>
        <p className="section-desc">
          每个分类 100 条真实 1 对 1 场景对照，点击直接进入独立页面筛选和搜索。
        </p>
        <div className="home-cat-grid">
          {CATEGORIES.map((cat) => {
            const count = ALL_SCENARIOS.filter((s) => s.cat === cat.id).length;
            return (
              <Link key={cat.id} to={`/scenarios/${cat.id}`} className="home-cat-card">
                <span className="home-cat-name">{cat.label}</span>
                <span className="home-cat-count">{count} 条</span>
              </Link>
            );
          })}
          <Link to="/scenarios" className="home-cat-card all">
            <span className="home-cat-name">查看全部场景</span>
            <span className="home-cat-count">{ALL_SCENARIOS.length} 条 →</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
