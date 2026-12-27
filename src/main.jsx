import { forecast, defaults, verbal } from './math'
import { Returns } from './Returns'
import { Trial, Fund } from './Investor'
import { initialFund, checkNames, fit } from './thesis'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  FolderOpen,
  Calculator,
  Workflow,
  CircleHelp,
  ChevronRight,
  X,
  Check,
  ArrowRight,
  Info,
  MonitorPlay,
  ArrowUpRight,
  Menu,
  BookOpenCheck,
  Download,
  Printer,
  FileText,
  FileSearch,
  AlertCircle,
  Wifi,
  WifiOff,
  ChevronDown,
  Trash2,
  Plus,
  CloudUpload,
  CheckCircle2,
} from 'lucide-react'
import { cases, focus } from './cases'
import { Header, Desk, Assistant, Evidence, Score, Profile, Company } from './Desk'
import { scoreOf, labels, decision, weights } from './Charts'
import { Calc, Architecture, Library, Guide, Export } from './Pages'
import { UploadDialog } from './Upload'
import { useResearch, HomeHero, Counter, Founders, EvalPage, ReturnSimulator, DecisionMemory, Report, loadLocal, saveLocal } from './V3'
import './styles.css'
import './pages.css'
import './investor.css'
import './v3.css'
const pages = [
  ['desk', '工作台', LayoutDashboard],
  ['library', '项目池', FolderOpen],
  ['founders', '创始人核验', FileSearch],
  ['counter', '投资反证', Workflow],
  ['eval', '尽调 Eval', BookOpenCheck],
  ['calc', '回报模拟', Calculator],
  ['memory', '决策记忆', FileText],
  ['report', '投资报告', Download],
]
const titles = {
  score: '评估依据',
  profile: '项目档案',
  cite: '发现与证据',
  upload: '上传商业计划书',
  export: '投委会预审简报',
  trial: '科研实证 · 核对复测记录',
  fund: '基金策略',
  guide: '演示指南',
  delete: '移除项目',
}
function read(key, alt) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? alt
  } catch {
    return alt
  }
}
export async function request(url, opt = {}) {
  if (location.protocol === 'file:' && window.__HY_OFFLINE_RESEARCH__) {
    if (url === 'research') {
      const payload = JSON.parse(opt.body || '{}')
      if (payload.project?.id !== 'lx') throw Error('单文件版的反证证据包仅配套砺芯科技；其他项目请运行Python本地服务。')
      return {id:'offline-case'}
    }
    if (url === 'research/offline-case') return window.__HY_OFFLINE_RESEARCH__
    throw Error('本机文件提取与实时分析需要Python服务，请双击「启动衡研.cmd」。')
  }
  const resp = await fetch('/api/' + url, { ...opt, headers: { ...opt.headers, 'X-Hengyan': 'local' } })
  let data
  try {
    data = await resp.json()
  } catch {
    throw Error('本地服务没有返回可用数据，请重启后再试。')
  }
  if (!resp.ok) throw Error(typeof data.detail === 'string' ? data.detail : '请求未能完成，请检查材料。')
  return data
}
function localReply(p, q, scenario) {
  if (/退出|回报|倍回款|多少客户/.test(q)) return '本地回报情景。' + verbal(scenario)
  if (/创始人|索取|补充|补交|尽调|还缺|证据|待核|材料清单/.test(q))
    return (
      '结合本项目报告，建议先查以下问题。\n' + p.questions.map((v, i) => i + 1 + '．' + v).join('\n')
    )
  if (/团队|创始团队/.test(q)) return p.team + '。' + p.reasons[4]
  if (/投资理由|立项|反对/.test(q) && p.bear)
    return '支持理由　' + p.bull + '\n反对意见　' + p.bear + '\n复议条件　' + p.catalyst
  let i = p.suggestions.indexOf(q)
  if (i < 0 && p.id === 'lx')
    i = /复测|翻倍|谨慎|命中|技术|A17/i.test(q)
      ? 0
      : /客户|退出|回款|投资|家/.test(q)
        ? 2
        : /报价|合同|首年|采购|成本|万/.test(q)
          ? 1
          : -1
  if (i >= 0) return p.answers?.[i] || p.findings[i % p.findings.length].body
  if (/风险|注意/.test(q)) return p.risks.map((r) => r.title + '。' + r.body).join('\n')
  if (/评分|成功率/.test(q))
    return (
      '按六维加权得分，教学估计为 ' +
      scoreOf(p.scores) +
      '%。' +
      p.summary +
      ' 点击「评分依据」了解口径。'
    )
  return (
    '本地模式可查询案例预设问题、风险和成功率。切换到实时模式可自由追问。\n' + p.suggestions.join('\n')
  )
}
function App() {
  const [here, setHere] = useState(
    pages.some((t) => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'desk',
  )
  const [fund, updateFund] = useState(() => read('hy.fund', initialFund))
  const [pipeline, setPipeline] = useState(() => read('hy.stages', {}))
  function advance(id, st) {
    const next = { ...pipeline, [id]: st }
    setPipeline(next)
    localStorage.setItem('hy.stages', JSON.stringify(next))
    notify('项目状态已更新为「' + st + '」')
  }
  function save(cfg) {
    updateFund(cfg)
    localStorage.setItem('hy.fund', JSON.stringify(cfg))
    close()
    notify('已更新基金策略，已写入简报的自定义假设保留。')
  }
  const [overrides, setOverrides] = useState(() => read('hy.forecasts', {}))
  function saveCase(arr) {
    const next = { ...overrides }
    if (arr) next[p.id] = arr
    else delete next[p.id]
    setOverrides(next)
    localStorage.setItem('hy.forecasts', JSON.stringify(next))
    notify(arr ? '测算已同步至投委会简报和追问上下文。' : '已恢复基金默认假设。')
  }
  const [projects, setProjects] = useState(() => read('hy.projects', []))
  const all = [...projects, ...cases]
  const [id, setId] = useState(localStorage.getItem('hy.id') || 'lx')
  const p = all.find((q) => q.id === id) || cases[0]
  const scenario = forecast(overrides[p.id] || defaults(p, fund))
  const [tab, setTab] = useState(0),
    [modal, setModal] = useState(null),
    [menu, setMenu] = useState(''),
    [toast, setToast] = useState(''),
    [expanded, setExpand] = useState(false)
  const [online, setOnline] = useState(false),
    [ready, setReady] = useState(false),
    [configured, setConfigured] = useState(false)
  const [messages, setMessages] = useState([]),
    [busy, setBusy] = useState(false)
  const askRef = useRef(null),
    timer = useRef(null)
  function notify(s) {
    clearTimeout(timer.current)
    setToast(s)
    timer.current = setTimeout(() => setToast(''), 3600)
  }
  const research = useResearch(p, request, notify, online)
  const [correctedMap, setCorrectedMap] = useState(() => loadLocal('hy.corrections', {}))
  const corrected = !!correctedMap[p.id]
  const [simMap, setSimMap] = useState(() => loadLocal('hy.simulations', {}))
  const simParams = simMap[p.id] || [p.deal?.raise || 300, 6, 5, p.id === 'lx' ? 60 : p.deal?.price || 20, 5]
  function setSimParams(values) {
    const next = {...simMap,[p.id]:values}; setSimMap(next)
    if(!saveLocal('hy.simulations',next)) notify('浏览器空间不足，参数仅在当前页保留。')
  }
  function applyCorrection() {
    const price = research.data?.calculations.annual_price
    if (!price) return
    setSimParams(simParams.map((x,i)=>i===3?price:x))
    const next = {...correctedMap,[p.id]:{price,created:Date.now()}}
    setCorrectedMap(next); saveLocal('hy.corrections',next)
    const standard = [simParams[0], p.deal?.share || 10, 100 * (1-simParams[1]/(p.deal?.share||10)), simParams[4], simParams[2], price, 5]
    if (standard[2]>=0) saveCase(standard)
    notify('已确认收入修正：回报模型与报告已更新。')
    navigate('calc')
  }
  function resetCorrection() {
    const next={...correctedMap,[p.id]:false};setCorrectedMap(next);saveLocal('hy.corrections',next)
    setSimParams([p.deal?.raise||300,6,5,research.data?.calculations.contract_total||p.deal?.price||20,5])
    notify('已恢复BP原始收入假设，可重新演示反证修正。')
  }
  const open = (type, index) => {
      setMenu('')
      setModal({ type, index })
    },
    close = () => setModal(null)
  function navigate(h) {
    setHere(h)
    setMenu('')
    close()
    setExpand(false)
    window.scrollTo(0, 0)
    if (location.hash !== '#' + h) location.hash = h
  }
  useEffect(() => {
    if (location.protocol === 'file:') {
      setReady(true)
    } else
      request('health')
        .then((d) => {
          setConfigured(d.configured)
          setOnline(d.configured && localStorage.getItem('hy.mode') !== 'demo')
        })
        .catch(() => notify('本地 API 未连接，已启用演示模式。'))
        .finally(() => setReady(true))
    const hash = () => {
      let v = location.hash.slice(1)
      setHere(pages.find((t) => t[0] === v)?.[0] || 'desk')
      close()
      setMenu('')
      setExpand(false)
      window.scrollTo(0, 0)
    }
    const key = (e) => {
      if (e.key === 'Escape') {
        setMenu('')
        close()
        setExpand(false)
      }
    }
    window.addEventListener('hashchange', hash)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    document.body.style.overflow = expanded || modal ? 'hidden' : ''
  }, [expanded, modal])
  function select(q) {
    askRef.current?.abort()
    setId(q.id)
    localStorage.setItem('hy.id', q.id)
    setTab(0)
    setMessages([])
    setBusy(false)
    navigate('desk')
  }
  function persist(list) {
    setProjects(list)
    try {
      localStorage.setItem('hy.projects', JSON.stringify(list))
    } catch {
      notify('浏览器存储空间不足，新结果只在本页保留。')
    }
  }
  function add(q) {
    if (q.live) {
      persist([q, ...projects])
      const existing = loadLocal('hy.memory.'+q.id, {materials:[], promises:[], decisions:[]})
      if (!existing.materials.length) saveLocal('hy.memory.'+q.id, {...existing,materials:[{id:crypto.randomUUID(),name:q.file,type:'首次BP',text:q.text||'',created:Date.now(),added:[],previous:'',revisit:false}]})
    }
    select(q)
  }
  function remove(q) {
    persist(projects.filter((r) => r.id !== q.id))
    localStorage.removeItem('hy.done.' + q.id)
    const keep = { ...overrides }
    delete keep[q.id]
    setOverrides(keep)
    localStorage.setItem('hy.forecasts', JSON.stringify(keep))
    const remain = { ...pipeline }
    delete remain[q.id]
    setPipeline(remain)
    localStorage.setItem('hy.stages', JSON.stringify(remain))
    if (q.id === p.id) {
      setId('lx')
      localStorage.removeItem('hy.id')
      setTab(0)
      setMessages([])
    }
    close()
    notify('已从本机项目池移除')
  }
  function mode(next) {
    if (next && !configured) {
      notify('未检测到本机密钥，仍可体验预设案例。')
      return
    }
    askRef.current?.abort()
    setBusy(false)
    setOnline(next)
    setMenu('')
    localStorage.setItem('hy.mode', next ? 'live' : 'demo')
    notify(
      next ? '实时模式已开启，分析与追问将调用 DeepSeek。' : '演示模式已开启，使用本地案例与预设解答。',
    )
  }
  async function ask(q) {
    let before = messages,
      controller = new AbortController()
    askRef.current = controller
    setMessages((m) => [...m, { role: 'user', text: q }])
    if (!online) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', source: '本地案例', text: localReply(p, q, scenario) },
      ])
      return
    }
    setBusy(true)
    try {
      const payload = {
        question: q,
        history: before.slice(-4).map(({ role, text }) => ({ role, text })),
        context:
          JSON.stringify({
            ...p,
            answers: undefined,
            text: undefined,
            score: scoreOf(p.scores),
            focus,
            weights,
            labels,
            checkNames,
            fund,
            回报情景: verbal(scenario),
            match: fit(p, fund),
          }) +
          '\n' +
          (p.text || ''),
      }
      let reply = await request('ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
      if (!controller.signal.aborted)
        setMessages((m) => [
          ...m,
          { role: 'assistant', source: 'DeepSeek · ' + reply.model, text: reply.answer },
        ])
    } catch (e) {
      if (!controller.signal.aborted)
        setMessages((m) => [
          ...m,
          {
            role: 'assistant',
            source: '请求未完成 · 本地提示',
            text: (e.message || '连接异常') + '\n' + localReply(p, q, scenario),
          },
        ])
    } finally {
      if (askRef.current === controller) setBusy(false)
    }
  }
  const m = modal?.type,
    n = modal?.index
  return (
    <div className="v3-app"
      onClick={(e) => {
        if (!e.target.closest('.title-line,.rightbar')) setMenu('')
      }}
    >
      <header>
        <div className="wrap navwrap">
          <button onClick={() => navigate('desk')} className="brand">
            <img src="/mark.svg" width="36" alt="" />
            <span className="wordmark">
              衡研科技<small>HENGYAN VC AGENT <b>V3.0</b></small>
            </span>
          </button>
          <nav>
            {pages.map(([key, l, Icon]) => (
              <button className={here === key ? 'chosen' : ''} key={l} onClick={() => navigate(key)}>
                <Icon />
                {l}
              </button>
            ))}
          </nav>
          <div className="rightbar">
            <button className="mode" onClick={() => setMenu(menu === 'mode' ? '' : 'mode')}>
              <span className={'dot ' + (online ? '' : 'offline')} />
              {!ready ? '连接中' : online ? '实时模式' : '演示模式'}
              <ChevronDown size={14} />
            </button>
            <span className="vr" />
            <button
              title="演示指南"
              aria-label="演示指南"
              className="icon help"
              onClick={() => open('guide')}
            >
              <CircleHelp />
            </button>
            {menu === 'mode' && (
              <div className="popup modemenu">
                {[
                  [true, '实时模式', '上传与追问会把项目文本发送至 DeepSeek。', Wifi],
                  [false, '演示模式', '仅使用本机案例与预设解答，不调用外部 API。', MonitorPlay],
                ].map(([value, l, text, Icon]) => (
                  <button key={l} onClick={() => mode(value)}>
                    <Icon size={19} />
                    <span>
                      {l}
                      <small>{text}</small>
                    </span>
                    {value === online && <Check size={17} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
      <aside className="v3-sidebar"><div className="sidebar-label">投资研究工作空间</div><nav>{pages.map(([key,l,Icon])=><button key={key} className={here===key?'chosen':''} onClick={()=>navigate(key)}><Icon size={18}/>{l}{key==='counter'&&<span className="new-dot"/>}</button>)}</nav><div className="sidebar-bottom"><span className="sidebar-project">当前项目</span><b>{p.name}</b><small>{p.id==='lx'?'虚构教学案例':'项目材料待核验'}</small><button onClick={()=>open('upload')}><Plus size={16}/>上传商业计划书</button><div className="local-label"><span className="dot"/>本地工作空间</div><small>LOCAL FIRST · EVIDENCE FIRST</small></div></aside>
      <main className="wrap v3-main" key={here}>
        {here === 'desk' && (
          <>
            <HomeHero {...{p,navigate,research,open}} />
            <Header {...{ p, all, open, select, menu, setMenu, pipeline, advance }} />
            <Desk
              key={p.id}
              {...{ p, open, tab, setTab, navigate, fund, scenario }}
              assistant={
                <Assistant
                  cancel={() => {
                    askRef.current?.abort()
                    setBusy(false)
                    setMessages((m) => [
                      ...m,
                      {
                        role: 'assistant',
                        source: '本地报告 · 已停止等待',
                        text: localReply(p, m.at(-1)?.text || '', scenario),
                      },
                    ])
                  }}
                  key={p.id}
                  {...{ p, online, expand: expanded, setExpand, messages, setMessages, ask, busy }}
                />
              }
            />
          </>
        )}
        {here === 'library' && <Library {...{ all, select, open, pipeline, advance, fund }} />}
        {here === 'calc' && (
          <ReturnSimulator {...{p,research,corrected,applyCorrection,resetCorrection,params:simParams,setParams:setSimParams}}>
          <Returns select={select} p={p} fund={fund} saved={overrides[p.id]} saveCase={saveCase} />
          </ReturnSimulator>
        )}
        {here === 'counter' && <Counter {...{p,research,navigate,corrected,applyCorrection}} />}
        {here === 'founders' && <Founders {...{p,research}} />}
        {here === 'eval' && <EvalPage {...{p,research,navigate}} />}
        {here === 'memory' && <DecisionMemory key={p.id} {...{p,research,request,notify}} />}
        {here === 'report' && <Report {...{p,research,navigate,params:simParams,corrected}} />}
        {here === 'arch' && <Architecture />}
        <footer>
          衡研科技 · Hengyan VC Agent V3.0 <i /> 证据先行，审慎决策 <i /> 本地演示 · 仅供教学讨论
        </footer>
      </main>
      {modal && (
        <div
          className="backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && m !== 'upload') close()
          }}
        >
          <div className={'dialog ' + m} role="dialog" aria-modal="true" aria-label={titles[m]}>
            <div className="dialog-head">
              <h2>{titles[m]}</h2>
              <button className="icon" onClick={close} aria-label="关闭">
                <X />
              </button>
            </div>
            <div className="dialog-body">
              {m === 'trial' && <Trial />}
              {m === 'fund' && <Fund {...{ fund, save, p }} />}
              {m === 'score' && <Score p={p} />}
              {m === 'profile' && <Profile p={p} />}
              {m === 'cite' && (
                <>
                  <div className="notice">
                    <h3>{p.findings[n].title}</h3>
                    <p>{p.findings[n].body}</p>
                  </div>
                  {p.evidence[p.findings[n].ref] ? (
                    <Evidence e={p.evidence[p.findings[n].ref]} />
                  ) : (
                    <p className="fine">该判断缺少逐字引用，需人工复核。</p>
                  )}
                  <div className="btnrow">
                    <button
                      className="btn"
                      onClick={() => {
                        close()
                        setTab(2)
                      }}
                    >
                      <BookOpenCheck />
                      {'查看全部证据'}
                    </button>
                    {p.id === 'lx' && (
                      <button className="btn primary" onClick={() => navigate('calc')}>
                        进入回报测算
                        <ArrowRight />
                      </button>
                    )}
                  </div>
                </>
              )}
              {m === 'upload' && (
                <UploadDialog {...{ online, mode, configured, add, notify, request }} />
              )}
              {m === 'guide' && <Guide {...{ select, navigate, open, close, setTab }} />}
              {m === 'export' && (
                <Export {...{ p, notify, close, fund, pipeline, scenario, custom: !!overrides[p.id] }} />
              )}
              {m === 'delete' && (
                <>
                  <p>将从当前浏览器移除「{n.name}」的报告、文本和核验进度。原始文件不受影响。</p>
                  <div className="btnrow">
                    <button className="btn" onClick={close}>
                      取消
                    </button>
                    <button className="btn danger" onClick={() => remove(n)}>
                      确认移除
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
