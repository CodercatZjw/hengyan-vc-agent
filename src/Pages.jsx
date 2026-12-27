import { verbal } from './math'
import { Status } from './Investor'
import { checkNames, fit, amount, profile } from './thesis'
import React, { useRef, useState } from 'react'
import {
  Download,
  RotateCcw,
  ArrowUpRight,
  Trash2,
  Search,
  ChevronRight,
  Upload,
  Check,
  FileText,
  Maximize2,
  Printer,
  FileDown,
  ArrowRight,
  ChartNoAxesCombined,
  GitBranch,
  FileSearch,
  Calculator,
  FlaskConical,
  MessagesSquare,
  Workflow,
  Presentation,
} from 'lucide-react'
import { Company, money } from './Desk'
import { scoreOf, decision, labels, weights } from './Charts'
import { cases, focus, sampleFile } from './cases'
import { compute, baseline } from './math'
export { Calc } from './Calc'
export function Library({ all, select, open, pipeline, advance, fund }) {
  const [qry, set] = useState(''),
    [filter, choose] = useState(0),
    [compare, toggle] = useState([])
  const [phase, setPhase] = useState('')
  const list = all.filter(
    (p) =>
      (!phase || (pipeline[p.id] || p.pipeline || '待初筛') === phase) &&
      (!filter || (filter === 1 ? !!p.live : !p.live)) &&
      [p.name, p.product, p.industry, p.file].join(' ').toLowerCase().includes(qry.toLowerCase()),
  )
  const picked = all.filter((p) => compare.includes(p.id))
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>AI4S 项目池</h1>
          <p>共 {all.length} 个项目 · 勾选两到三个项目，对比六维评分</p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => open('fund')}>
            基金策略
          </button>
          <button className="btn primary" onClick={() => open('upload')}>
            <Upload />
            上传 BP
          </button>
        </div>
      </div>
      {picked.length >= 2 && (
        <div className="card compare">
          <div className="section-head">
            <h2>项目对比</h2>
            <button className="subtle" onClick={() => toggle([])}>
              清空对比
            </button>
          </div>
          <div className="scroller">
            <table>
              <thead>
                <tr>
                  <th>评估维度</th>
                  {picked.map((p) => (
                    <th key={p.id}>{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {labels.map((s, i) => (
                  <tr key={i}>
                    <td>{s}</td>
                    {picked.map((p) => (
                      <td key={p.id}>
                        <div className="compvalue">
                          <div className="bar">
                            <span style={{ width: p.scores[i] + '%' }} />
                          </div>
                          {p.scores[i]}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fine">
            预设教学分与实时模型评分可能不同。对比仅展示维度差异，不能据此判断实际投资回报。
          </p>
        </div>
      )}
      <div className="card lib">
        <div className="libhead">
          <div className="tabs">
            {['全部项目', '实时分析', '模拟案例'].map((s, i) => (
              <button key={i} onClick={() => choose(i)} className={i === filter ? 'active' : ''}>
                {s}
              </button>
            ))}
          </div>
          <select
            className="status"
            aria-label="筛选跟进阶段"
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
          >
            <option value="">所有跟进阶段</option>
            {['待初筛', '已约谈', '尽调中', '待上会', '暂缓'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <div className="search">
            <Search size={16} />
            <input
              placeholder="搜索项目、行业或文件"
              aria-label="搜索项目"
              value={qry}
              onChange={(e) => set(e.target.value)}
            />
          </div>
        </div>
        <div className="libcontents">
          {list.map((p) => (
            <div className="librow" key={p.id}>
              <input
                type="checkbox"
                aria-label={'对比' + p.name}
                disabled={picked.length >= 3 && !compare.includes(p.id)}
                checked={compare.includes(p.id)}
                onChange={() =>
                  toggle(
                    compare.includes(p.id) ? compare.filter((id) => id !== p.id) : [...compare, p.id],
                  )
                }
              />
              <button className="libopen" onClick={() => select(p)}>
                <Company id={p.id} />
                <div className="libtitle">
                  <h3>{p.name}</h3>
                  <p>{p.product}</p>
                </div>
                <div className="libstage">
                  <span className="tag">{p.stage}</span>
                  <small>{p.industry}</small>
                </div>
                <div className="libsource">
                  {fit(p, fund).match}
                  <small>
                    {p.live
                      ? new Date(p.created).toLocaleString('zh-CN', {
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '模拟案例'}
                  </small>
                </div>
                <div className="libscore">
                  <strong>{p.offline ? '—' : scoreOf(p.scores)+'%'}</strong>
                  <small>{p.offline ? '尚未评估' : decision(scoreOf(p.scores))}</small>
                </div>
                <ChevronRight size={18} />
              </button>
              <Status {...{ p, pipeline, advance }} />
              {p.live ? (
                <button className="icon" aria-label={'移除' + p.name} onClick={() => open('delete', p)}>
                  <Trash2 />
                </button>
              ) : (
                <span className="icon" />
              )}
            </div>
          ))}
          {!list.length && <div className="empty">当前筛选下没有项目</div>}
        </div>
      </div>
      <p className="libnote fine">
        上传材料的提取文字与报告仅保留在当前浏览器。移除项目可清除该条本地记录。
      </p>
    </>
  )
}
export function Architecture() {
  const [step, pick] = useState(0)
  const chapters = [
    [
      '本机解析',
      '先解析 PDF、DOCX、PPTX 或纯文本并预览。PDF 定位到页，Word 定位到段，幻灯片按放映顺序读取。',
    ],
    [
      '模型研判',
      '确认后将提取文字交给 DeepSeek。模型梳理科研实证、数据授权与交付复制性，给出支持立项的理由和最强反对意见。',
    ],
    [
      '程序核验',
      '本机逐字匹配引文，找不到的引用标记为待核。程序按基金偏好筛选，再从目标回款倒推退出价格和需要的付费客户数。',
    ],
    [
      '人工复议',
      '研究员回到原文，质询模型，核对假设并导出报告。在项目池更新跟进状态，保留投委会需要的证据。',
    ],
  ]
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>Agent 架构</h1>
          <p>一份 AI4S 商业计划书如何进入投委会</p>
        </div>
        <div className="actions">
          <a className="btn" href="/architecture.svg" download="衡研科技-Agent架构与处理流.svg">
            <Download />
            矢量图
          </a>
          <a className="btn primary" href="/architecture.png" download="衡研科技-Agent架构与处理流.png">
            <Download />
            下载 PNG
          </a>
        </div>
      </div>
      <section className="card architecture">
        <div className="diagram">
          <img src="/architecture.svg" alt="衡研科技 Agent 架构与处理流图" />
          <button
            className="icon"
            title="全屏查看"
            aria-label="全屏查看"
            onClick={(e) =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : e.currentTarget.parentElement.requestFullscreen()
            }
          >
            <Maximize2 />
          </button>
        </div>
        <div className="tabs">
          {chapters.map(([s], i) => (
            <button key={i} onClick={() => pick(i)} className={step === i ? 'active' : ''}>
              {s}
            </button>
          ))}
        </div>
        <p className="pad">{chapters[step][1]}</p>
      </section>
    </>
  )
}
export function Guide({ select, navigate, open, close, setTab }) {
  const guide = [
    [
      FileSearch,
      '01  上传一份 BP',
      '点击“使用样例”，在文字预览后开始分析。较慢时切换演示模式。',
      () => open('upload'),
    ],
    [
      FlaskConical,
      '02  找出投资假设中的薄弱环节',
      '通过 AI4S 尽调检查科研复现性。点击核对实验表，补入 A17 复测单。',
      () => {
        select(cases[0])
        setTab(1)
      },
    ],
    [
      Calculator,
      '03  倒推 5 倍投资回报',
      '从 300 万元投资倒推需要多少家付费客户。再从客户视角检查续费理由。',
      () => {
        select(cases[0])
        navigate('calc')
      },
    ],
    [
      Workflow,
      '04  展示处理流程',
      '全屏讲解模型提取、程序复算、分析师复核分别解决什么问题。',
      () => navigate('arch'),
    ],
  ]
  return (
    <>
      <div className="notice">
        <h3>AI4S 公司的科研优势能否变成基金回报？</h3>
        <p>衡研帮助投资经理判断是否立项，找到最值得向创始人追问的科学和商业证据。以下步骤可直接跳转。</p>
      </div>
      {guide.map(([Icon, s, t, go]) => (
        <button className="option" key={s} onClick={go}>
          <Icon />
          <span>
            <b>{s}</b>
            <p>{t}</p>
          </span>
          <ChevronRight />
        </button>
      ))}
      <div className="btnrow">
        <a className="btn" href="/sample.pdf" download={sampleFile}>
          <Download />
          下载样例 BP
        </a>
        <button className="btn primary" onClick={() => select(cases[0])}>
          回到砺芯案例
        </button>
      </div>
    </>
  )
}
const reportStyle = `
@page{size:A4;margin:16mm 17mm}*{box-sizing:border-box}body{margin:0;padding:32px 16px;background:#eef3f4;font:15px/1.65 "Segoe UI","HarmonyOS Sans SC","Microsoft YaHei",sans-serif;color:#193439}article{background:white;max-width:900px;padding:50px;margin:auto;box-shadow:0 4px 30px #16443f0a}h1{font-size:29px;line-height:1.3;margin:20px 0 8px}h2{font-size:19px;border-bottom:1px solid #dbe6e4;padding:0 0 6px;margin:24px 0 9px;color:#006d60;break-after:avoid}h3{font-size:16px;margin:10px 0 3px}p{margin:5px 0;color:#38535a;overflow-wrap:anywhere}.note{background:#e8f6f1;padding:15px;margin:14px 0}.brand{color:#007664;font-weight:700;letter-spacing:1px;border-bottom:2px solid;padding-bottom:12px}section,tr{break-inside:avoid}small{color:#57717a}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #dfe7e7;padding:7px 12px 7px 0;text-align:left;font-size:14px}td:first-child{white-space:nowrap}blockquote{margin:6px 0;border-left:3px solid #89c8bc;color:#435d61;padding-left:13px;font-size:14px}footer{border-top:1px solid #dce6e6;margin-top:25px;padding-top:9px;font-size:13px;color:#517275}button{cursor:pointer;background:#007664;color:white;border:none;border-radius:6px;padding:10px 12px;float:right}@media print{body,article{margin:0;padding:0;background:white;box-shadow:none;font-size:10pt}button{display:none}h1{font-size:21pt}h2{font-size:14pt;margin:16px 0 7px}h3{font-size:11pt}td,th,blockquote{font-size:9.5pt}.note{padding:9px 0}.page{break-before:page}}@media(max-width:600px){article{padding:18px}body{padding:0}td,th{padding-right:7px;font-size:12px}}`
function report(p, fund, pipeline, scenario, custom) {
  const esc = (v) =>
    String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const done = JSON.parse(localStorage.getItem('hy.done.' + p.id) || '[]')
  const score = scoreOf(p.scores)
  let html =
    '<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    esc(p.name) +
    ' · 研判报告</title><style>' +
    reportStyle +
    '</style><body><article><div class="brand">衡研科技　/　投委会预审简报</div><h1>' +
    esc(p.name) +
    '</h1><small>' +
    [
      p.stage,
      p.industry,
      p.file,
      p.offline ? '本机提取 · 未评估' : p.live ? 'DeepSeek · ' + new Date(p.created).toLocaleString('zh-CN') : '模拟案例 · 教学预设',
    ]
      .map(esc)
      .join('　/　') +
    '</small><div class="note"><b>' +
    (p.offline ? '未生成评分' : score+'%') +
    '　' +
    (p.offline ? '尚未评估' : decision(score)) +
    '</b><p>' +
    esc(p.summary) +
    '</p><small>评估目标为' +
    focus +
    '。百分比为加权评分的情景表达，未经真实样本校准。</small></div>'
  html +=
    '<h2>立项意见</h2><p>' +
    esc(pipeline[p.id] || p.pipeline || '待初筛') +
    '　' +
    esc(fit(p, fund).match) +
    '　投后估值 ' +
    esc(amount(profile(p).post)) +
    '</p>' +
    [p.bull, p.bear, p.catalyst]
      .map(
        (v, i) =>
          '<p><b>' + ['投资理由', '反对意见', '立项条件'][i] + '　</b>' + esc(v || '待核') + '</p>',
      )
      .join('')
  html +=
    '<h2>项目档案</h2>' +
    ['产品方向', '商业模式', '融资计划', '核心团队']
      .map(
        (l, i) =>
          '<p><b>' + l + '　</b>' + esc([p.product, p.business, p.financing, p.team][i]) + '</p>',
      )
      .join('')
  html +=
    '<h2>六维评估</h2><table><tr><th>维度</th><th>分数</th><th>权重</th><th>说明</th></tr>' +
    labels
      .map(
        (s, i) =>
          '<tr><td>' +
          s +
          '</td><td>' +
          (p.offline ? '未评估' : p.scores[i]) +
          '</td><td>' +
          weights[i] +
          '%</td><td>' +
          esc(p.reasons[i]) +
          '</td></tr>',
      )
      .join('') +
    '</table><p>各维度满分 100 分，按披露权重加总后四舍五入。缺失信息应另行核查。</p>'
  html +=
    '<div class="page"></div><h2>AI4S 专项尽调</h2>' +
    (p.science || [])
      .map(
        (s, i) =>
          '<section><h3>' +
          checkNames[i] +
          '　' +
          esc(s.grade) +
          '</h3><p>' +
          esc(s.body) +
          '</p><p>待核　' +
          esc(s.ask) +
          '</p></section>',
      )
      .join('')
  html +=
    '<section><h2>基金回报压力测试</h2><p>' +
    esc(verbal(scenario)) +
    '</p><p>本节使用' +
    (custom ? '手动保存的投资假设' : '基金默认假设') +
    '，未计税费、优先权和中间现金流。</p></section>'
  if (p.id === 'lx' || p.sample || p.procurement?.length) {
    let v = p.procurement || baseline,
      a = compute(v)
    html +=
      '<section><h2>客户付费能力复算</h2><p>年需 ' +
      v[0] +
      ' 项，专家每批 ' +
      v[1] +
      ' 项、每批 ' +
      v[2] +
      ' 万元。假设 AI 每批 ' +
      v[4] +
      ' 项、每批 ' +
      v[3] +
      ' 万元，需要 ' +
      a.batches +
      ' 批。首年报价 ' +
      v[5] +
      ' 万元，另付评测费 ' +
      v[6] +
      ' 万元。</p><p>合同上限为 ' +
      (a.cap < 0 ? '负值，免费亦无法打平' : money(a.cap) + ' 万元') +
      '，相对现行流程首年净节省 ' +
      money(a.save) +
      ' 万元。此处采用初始参数，未计入交互调参。</p></section>'
  }
  html +=
    '<div class="page"></div><h2>核心发现与对应原文</h2>' +
    p.findings
      .map((f, i) => {
        let e = p.evidence[f.ref]
        return (
          '<section><h3>' +
          (i + 1) +
          '　' +
          esc(f.title) +
          '</h3><p>' +
          esc(f.body) +
          '</p><blockquote>' +
          (e ? esc(e.source) + '　' + esc(e.quote) : '缺少逐字引用，待核实') +
          '</blockquote></section>'
        )
      })
      .join('')
  html +=
    '<h2>风险与核查</h2>' +
    p.risks
      .map(
        (r) =>
          '<section><h3>' +
          esc(r.level) +
          '风险　' +
          esc(r.title) +
          '</h3><p>' +
          esc(r.body) +
          '</p></section>',
      )
      .join('')
  html +=
    '<h2>尽调清单</h2>' +
    p.questions
      .map((q, i) => '<p>' + (done.includes(i) ? '已核　' : '待核　') + esc(q) + '</p>')
      .join('')
  return (
    html +
    '<footer>衡研科技 · 创业课程教学说明。' +
    (p.truncated ? '原材料较长，仅分析节选。' : '') +
    '引文匹配只核对文本，未独立验证原始数据的真实性。本报告仅供讨论。</footer></article></body></html>'
  )
}
export function Export({ p, notify, close, fund, pipeline, scenario, custom }) {
  const [ready, set] = useState(false)
  const iframe = useRef()
  function download() {
    let url = URL.createObjectURL(
      new Blob([report(p, fund, pipeline, scenario, custom)], { type: 'text/html;charset=utf-8' }),
    )
    let a = document.createElement('a')
    a.download = p.name + '-投委会预审简报.html'
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    close()
    notify('已生成独立 HTML 报告')
  }
  return (
    <>
      <div className="notice">
        <h3>{p.name} · 投委会预审简报</h3>
        <p>
          包含立项意见、反对理由、科研证据、回报假设、风险提示与访谈提纲。
          {custom ? '已采用你保存的退出假设。' : '采用基金默认退出假设。'}
        </p>
      </div>
      <button className="option" onClick={download}>
        <FileDown />
        <span>
          <b>下载网页报告</b>
          <p>独立 HTML 文件，双击即可离线阅读。</p>
        </span>
        <Download />
      </button>
      <button className="option" disabled={!ready} onClick={() => iframe.current.contentWindow.print()}>
        <Printer />
        <span>
          <b>打印或保存为 PDF</b>
          <p>打开浏览器打印窗口，选择“另存为 PDF”。</p>
        </span>
        <ArrowUpRight />
      </button>
      <iframe
        title="打印稿"
        className="printframe"
        srcDoc={report(p, fund, pipeline, scenario, custom)}
        ref={iframe}
        onLoad={() => set(true)}
      />
    </>
  )
}
