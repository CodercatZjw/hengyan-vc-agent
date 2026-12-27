import { Status, DealStrip, Science, Thesis } from './Investor'
import React, { useState, useEffect, useRef } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Download,
  Upload,
  FileText,
  Info,
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  FlaskConical,
  ChartNoAxesCombined,
  Wallet,
  ShieldAlert,
  ClipboardCheck,
  ListChecks,
  BookOpenCheck,
  X,
  Maximize2,
  Minimize2,
  RotateCcw,
  Loader2,
  Scale,
  Check,
  Copy,
  FileDown,
  Boxes,
  ScanLine,
  FileSearch,
  PanelTopOpen,
  Clock3,
} from 'lucide-react'
import { Stars, Terrain, Radar, labels, weights, decision, scoreOf } from './Charts'
import { cases, focus } from './cases'
export const money = (n) => Number(n.toFixed(2)).toLocaleString('zh-CN')
export function Company({ id }) {
  return (
    <span aria-hidden="true" className={'company ' + id.slice(0, 2)}>
      {id === 'qs' ? (
        <ScanLine />
      ) : id === 'xy' ? (
        <Boxes />
      ) : id === 'lx' ? (
        <svg viewBox="0 0 40 40" width="33">
          <path d="m20 2 16 9-16 9L4 11z" fill="#e4fff9" />
          <path d="m4 15 16 9 16-9v6l-16 9-16-9z" fill="#88fce4" />
          <path d="m4 25 16 9 16-9v5l-16 9-16-9z" fill="#45d7c4" />
        </svg>
      ) : (
        <FileText />
      )}
    </span>
  )
}
export function Header({ p, open, all, select, menu, setMenu, pipeline, advance }) {
  return (
    <div className="heading">
      <div className="project-id">
        <Company id={p.id} />
        <div className="identity">
          <div className="title-line">
            <button className="switcher" onClick={() => setMenu(menu === 'select' ? '' : 'select')}>
              <h1>{p.name}</h1>
              <ChevronDown size={19} />
            </button>
            <span className="tag">{p.stage}</span>
            <span className="tag sector">{p.industry}</span>
            {menu === 'select' && (
              <div className="popup projectmenu">
                <small>切换项目</small>
                {all.map((q) => (
                  <button key={q.id} onClick={() => select(q)}>
                    <Company id={q.id} />
                    <span>
                      {q.name}
                      <small>{q.offline ? '本机提取 · 待核验' : q.live ? 'DeepSeek 分析' : '教学案例'}</small>
                    </span>
                    {p.id === q.id && <Check size={17} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="meta">
            <button onClick={() => open('profile')}>
              <FileText size={14} />
              <span>{p.file}</span>
            </button>
            <i />
            {p.offline ? '离线提取 · 未评估' : p.live ? 'DeepSeek 实时分析' : '模拟案例'}
          </div>
        </div>
      </div>
      <div className="actions">
        <Status {...{ p, pipeline, advance }} />
        <button className="btn" onClick={() => open('export')}>
          <Download />
          投委会简报
        </button>
        <button className="btn primary" onClick={() => open('upload')}>
          <Upload />
          上传 BP
        </button>
      </div>
    </div>
  )
}
export function Desk({ p, open, tab, setTab, navigate, assistant, fund, scenario }) {
  let s = scoreOf(p.scores)
  return (
    <div className="desk">
      <div className="hero card">
        <Terrain />
        <div className="herofront">
          <button className="hero-title" onClick={() => open('score')}>
            商业化成功率预估 <Info size={16} />
          </button>
          <div className="result">
            <strong>
              {p.offline ? '—' : s}
              {!p.offline && <span>%</span>}
            </strong>
            <span className={'signal ' + (s >= 70 ? 'good' : '')}>
              <b />
              {p.offline ? '尚未评估' : decision(s)}
            </span>
          </div>
          <p title={p.summary}>{p.summary}</p>
          <button className="morelink" onClick={() => open('score')}>
            评分依据 <ArrowRight size={16} />
          </button>
          <span className="horizon">12 个月内新增付费或续约 · 情景估计</span>
        </div>
      </div>
      <div className="card graph">
        <div className="section-head">
          <h2>AI4S 投资评估</h2>
          <button className="subtle" onClick={() => open('score')}>
            评分明细 <ChevronRight />
          </button>
        </div>
        {p.offline ? <div className="empty-research"><FileSearch size={30}/><h3>尚未评估</h3><p>本机模式只整理自述；没有独立证据时不生成分数。</p></div> : <Radar scores={p.scores} onClick={() => open('score')} />}
      </div>
      <DealStrip {...{ p, fund, open, navigate, scenario }} />
      <button className="desk-counter-cta" onClick={()=>navigate('counter')}><span>ADVERSARIAL RESEARCH</span><b>尝试推翻投资逻辑</b><ArrowRight size={22}/></button>
      <div className="card detail">
        <div className="tabs">
          {['投资逻辑', 'AI4S 尽调', '证据核验', '风险提示', '访谈提纲'].map((t, i) => (
            <button key={i} className={i === tab ? 'active' : ''} onClick={() => setTab(i)}>
              {t}
              {i === 3 && <sup>{p.risks.length}</sup>}
            </button>
          ))}
        </div>
        {tab === 0 && <Thesis p={p} />}
        {tab === 1 && <Science {...{ p, open }} />}
        {tab === 2 && (
          <div className="findings">
            {p.findings.map((f, i) => {
              let Icon = [FlaskConical, ChartNoAxesCombined, Wallet][i % 3]
              return (
                <button className={'finding row' + i} key={i} onClick={() => open('cite', i)}>
                  <span className="fic">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3>{f.title}</h3>
                    <p>{f.body}</p>
                  </div>
                  <ChevronRight size={18} />
                </button>
              )
            })}
          </div>
        )}
        {tab === 2 && (
          <div className="pad evidencebox">
            <h3>BP 原文</h3>
            {p.evidence.map((e, i) => (
              <Evidence key={i} e={e} i={i} />
            ))}
            {!p.evidence.length && <p>未能匹配到逐字引文，请人工核对 BP。</p>}
          </div>
        )}
        {tab === 3 && (
          <div className="pad">
            {p.risks.map((f, i) => (
              <div className="risk" key={i}>
                <span className={'tag ' + (f.level === '高' ? 'high' : 'mid')}>{f.level}风险</span>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === 4 && <Checklist p={p} />}
        <div className="footlinks">
          <button onClick={() => open('profile')}>
            <FileSearch />
            项目档案
          </button>
          {(p.id === 'lx' || p.sample) && (
            <button onClick={() => open('trial')}>
              <BookOpenCheck />
              复核 A17
            </button>
          )}
          <button onClick={() => navigate('calc')}>
            <Scale />
            回报测算
          </button>
        </div>
      </div>
      {assistant}
    </div>
  )
}
export function Evidence({ e, i }) {
  return (
    <div className="evidence">
      <strong>
        <FileText size={16} /> {e.source}
      </strong>
      <blockquote>{e.quote}</blockquote>
      {e.note && <p>{e.note}</p>}
    </div>
  )
}
function Checklist({ p }) {
  const [done, set] = useState(() => JSON.parse(localStorage.getItem('hy.done.' + p.id) || '[]'))
  return (
    <div className="checklist pad">
      <div className="section-head">
        <h3>创始人访谈提纲</h3>
        <span>
          已核 {done.length} / {p.questions.length}
        </span>
      </div>
      {p.questions.map((q, i) => (
        <label key={i}>
          <input
            type="checkbox"
            checked={done.includes(i)}
            onChange={() => {
              let next = done.includes(i) ? done.filter((v) => v !== i) : [...done, i]
              set(next)
              localStorage.setItem('hy.done.' + p.id, JSON.stringify(next))
            }}
          />
          {q}
        </label>
      ))}
    </div>
  )
}
export function Score({ p }) {
  if (p.offline) return <div className="notice"><h3>本机提取模式不生成评分</h3><p>仅保留文档自述与明确数字；需使用DeepSeek分析或独立尽调后再讨论项目质量。</p></div>
  const s = scoreOf(p.scores)
  return (
    <div className="scorepad">
      <div className="notice">
        <h3>
          {s}% · {decision(s)}
        </h3>
        <p>{focus}？</p>
      </div>
      <div className="scores">
        {labels.map((l, i) => (
          <div key={l}>
            <div className="sline">
              <b>{l}</b>
              <div className="bar">
                <span style={{ width: p.scores[i] + '%' }} />
              </div>
              <strong>{p.scores[i]}</strong>
              <span>权重 {weights[i]}%</span>
            </div>
            <p>{p.reasons[i]}</p>
          </div>
        ))}
      </div>
      <p className="fine">
        各项满分 100，按上列权重加总后取整。低于 40 分暂缓跟进，40–54 分补证复议，55–69 分建议约谈，70
        分起优先尽调。{p.live ? '本次分数由 DeepSeek 根据材料给出。' : '本案例使用预设教学分。'}
        百分比仅为课堂情景估计，未经历史样本校准，不代表统计概率或投资回报。
      </p>
    </div>
  )
}
export function Profile({ p }) {
  return (
    <div className="profile">
      <div className="project-id">
        <Company id={p.id} />
        <div>
          <h2>{p.name}</h2>
          <p>
            {p.industry} · {p.stage}
          </p>
        </div>
      </div>
      {['产品方向', '商业模式', '融资计划', '核心团队', '材料来源'].map((l, i) => (
        <div key={l} className="field">
          <span>{l}</span>
          <strong>{[p.product, p.business, p.financing, p.team, p.file][i]}</strong>
        </div>
      ))}
      {p.live && (
        <p className="fine">
          {p.model} · {new Date(p.created).toLocaleString('zh-CN')} · {p.chars} 字
          {p.truncated ? '（已节选）' : ''}。原文片段为本地定位，仅表示 BP 中确有该表述，真实性仍需核验。
        </p>
      )}
      {!p.live && p.id !== 'lx' && (
        <a
          className="btn"
          href={
            'data:text/plain;charset=utf-8,' +
            encodeURIComponent(
              p.evidence.map((e) => e.quote).join('\n') +
                '\n' +
                p.name +
                ' · ' +
                p.stage +
                ' · ' +
                p.product +
                '。' +
                p.financing +
                '。' +
                p.business +
                '。' +
                p.team +
                '。\n创业课堂虚构案例。',
            )
          }
          download={p.file}
        >
          <Download />
          下载项目摘要
        </a>
      )}
      {p.id === 'lx' && (
        <a className="btn" href="/sample.pdf" download={p.file}>
          <Download />
          下载案例 BP
        </a>
      )}
      {p.live && (
        <details>
          <summary>查看提取文本</summary>
          <p className="plain">{p.text}</p>
        </details>
      )}
    </div>
  )
}
export function Assistant({ p, cancel, online, expand, setExpand, messages, setMessages, ask, busy }) {
  const [input, setInput] = useState('')
  const body = useRef()
  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight
  }, [messages, busy, expand])
  const submit = (q) => {
    if (!q.trim() || busy) return
    ask(q.trim())
    setInput('')
  }
  const suggestions = p.suggestions
  return (
    <>
      {expand && <div className="backdrop" onClick={() => setExpand(false)} />}
      <section className={'card assistant ' + (expand ? 'expanded' : '')}>
        <div className="section-head">
          <h2>
            <Stars />
            衡研投研助手
          </h2>
          <div className="iconrow">
            {messages.length > 0 && (
              <button
                className="icon"
                aria-label="清空对话"
                disabled={busy}
                onClick={() => setMessages([])}
              >
                <RotateCcw />
              </button>
            )}
            <button
              className="icon"
              aria-label={expand ? '收起对话' : '放大对话'}
              onClick={() => setExpand(!expand)}
            >
              {expand ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        <div className="chatbody" ref={body}>
          {messages.length === 0 ? (
            <>
              <p className="intro">围绕{p.name}，你可以这样问</p>
              <div className="suggestions">
                {suggestions.slice(0, 3).map((q) => (
                  <button key={q} onClick={() => submit(q)}>
                    {q}
                    <ArrowUpRight size={16} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            messages.map((m, i) => (
              <div key={i} className={'msg ' + m.role}>
                {m.role !== 'user' && <small>{m.source}</small>}
                {m.text}
              </div>
            ))
          )}
          {busy && (
            <div className="thinking">
              <Loader2 className="spin" size={16} />
              正在查阅材料…
              <button className="subtle" onClick={cancel}>
                改用本地报告
              </button>
            </div>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(input)
          }}
        >
          <input
            aria-label="向衡研助手提问"
            placeholder={online ? '输入项目相关投资问题…' : '输入问题，匹配案例解答…'}
            maxLength={600}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button disabled={!input.trim() || busy} aria-label="发送问题">
            <ArrowUp size={18} />
          </button>
        </form>
        <div className="assistant-status">
          <span className={'dot ' + (online ? '' : 'offline')} />
          {online ? 'DeepSeek · 在线问答' : '演示模式 · 本地问答'}
        </div>
      </section>
    </>
  )
}
