import React, { useState, useRef } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  ArrowRight,
  SlidersHorizontal,
  Check,
  FileSearch,
  ShieldCheck,
  FileDown,
  Upload,
  TriangleAlert,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  ClipboardCheck,
  Compass,
  Target,
  ShieldAlert,
} from 'lucide-react'
import {
  checkNames,
  checkQuestions,
  stages,
  profile,
  fit,
  amount,
  initialFund,
  roundOptions,
  domains,
} from './thesis'
import { audit, trial, scenarios, thresholds, encode, parseCSV } from './records'
export function Status({ p, pipeline, advance }) {
  return (
    <select
      className="status"
      value={pipeline[p.id] || p.pipeline || stages[0]}
      aria-label="项目跟进状态"
      onChange={(e) => advance(p.id, e.target.value)}
    >
      {stages.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  )
}
export function DealStrip({ p, fund, open, navigate, scenario }) {
  const { raise, share, post } = profile(p),
    match = fit(p, fund)
  return (
    <div className="dealstrip card">
      {[
        ['本轮融资', amount(raise)],
        ['出让股权', share ? share + '%' : '未披露'],
        ['隐含投后估值', amount(post)],
      ].map(([key, v]) => (
        <button key={key} onClick={() => open('profile')}>
          <small>{key}</small>
          <strong>{v}</strong>
        </button>
      ))}
      <button onClick={() => open('fund')} className="fit">
        <small>
          基金匹配 <SlidersHorizontal size={13} />
        </small>
        <b className={match.misses ? 'amber' : ''}>
          {match.match} <ChevronRight size={15} />
        </b>
      </button>
      <button onClick={() => navigate('calc')} className="go-model">
        <small>目标回款 {scenario?.target || fund.multiple}×</small>
        <b>
          回报倒推 <ArrowUpRight size={16} />
        </b>
      </button>
    </div>
  )
}
export function Fund({ fund, save, p }) {
  const [cfg, set] = useState(fund)
  const edit = (key, v) => set({ ...cfg, [key]: v })
  const invalid =
    cfg.min > cfg.max ||
    cfg.min < 0 ||
    cfg.max <= 0 ||
    cfg.multiple < 1 ||
    cfg.multiple > 100 ||
    !cfg.sectors.length ||
    !cfg.stages.length
  const match = fit(p, cfg)
  return (
    <div className="fund">
      <div className="notice">
        <h3>
          {p.name} · {match.match}
        </h3>
        <p>
          按本轮全额参投对照。
          {match.values
            .map(
              ([k, pass, val]) =>
                k + ' ' + val + (pass === false ? '（超出范围）' : pass == null ? '（待确认）' : ''),
            )
            .join('，')}
          。
        </p>
      </div>
      {[
        [domains.slice(0, 6), 'sectors', '关注领域'],
        [roundOptions, 'stages', '投资阶段'],
      ].map(([values, k, label]) => (
        <div key={k}>
          <h3>{label}</h3>
          <div className="chips">
            {values.map((v) => (
              <button
                key={v}
                onClick={() =>
                  edit(k, cfg[k].includes(v) ? cfg[k].filter((x) => x !== v) : [...cfg[k], v])
                }
                className={cfg[k].includes(v) ? 'on' : ''}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="numeric">
        {[
          ['min', '单笔下限'],
          ['max', '单笔上限'],
          ['multiple', '目标回款'],
        ].map(([k, l]) => (
          <label key={k}>
            {l}
            <span>
              <input
                type="number"
                min={k === 'min' ? 0 : 1}
                onFocus={(e) => e.target.select()}
                value={cfg[k]}
                onChange={(e) => edit(k, +e.target.value)}
              />
              {k === 'multiple' ? '倍' : '万元'}
            </span>
          </label>
        ))}
      </div>
      <p className="fine">
        {invalid
          ? '请选择方向与阶段，检查金额范围，目标倍数应在 1–100 之间。'
          : '修改后重新计算项目池匹配结果和回报测算目标。策略偏好不改变项目本身的六维分数。'}
      </p>
      <div className="btnrow">
        <button className="btn" onClick={() => set(initialFund)}>
          还原默认
        </button>
        <button className="btn primary" disabled={invalid} onClick={() => save(cfg)}>
          保存策略
        </button>
      </div>
    </div>
  )
}
export function Thesis({ p }) {
  return (
    <div className="findings thesis">
      {[
        [Target, '投资理由', p.bull],
        [ShieldAlert, '反对意见', p.bear],
        [ClipboardCheck, '立项条件', p.catalyst],
      ].map(([Icon, title, value], i) => (
        <div key={i} className={'finding row' + i}>
          <span className="fic">
            <Icon size={20} />
          </span>
          <div>
            <h3>{title}</h3>
            <p>{value || p.findings[i].body}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
export function Science({ p, open }) {
  return (
    <div className="science pad">
      <div className="section-head">
        <h3>{p.domain || p.industry} · 技术尽调</h3>
        {(p.id === 'lx' || p.sample) && (
          <button className="btn small" onClick={() => open('trial')}>
            <FlaskConical />
            核对实验表
          </button>
        )}
      </div>
      {(p.science || []).map((s, i) => (
        <div className="scienceitem" key={i}>
          <h3>
            {checkNames[i]}
            <span
              className={'tag ' + (s.grade === '有对照' ? '' : s.grade === '未披露' ? 'high' : 'mid')}
            >
              {s.grade}
            </span>
          </h3>
          <p>{s.body}</p>
          <p className="asktext">尽调追问　{s.ask}</p>
        </div>
      ))}
      {!p.science?.length && <p>旧版分析未包含专项核验，请重新上传材料。</p>}
      <p className="fine">证据状态反映材料披露程度，独立实验与底层数据仍需技术专家核查。</p>
    </div>
  )
}
export function Trial() {
  const [list, set] = useState(trial()),
    [which, choose] = useState(0),
    [name, setName] = useState(''),
    [error, fail] = useState(''),
    [filter, view] = useState('命中样品')
  const ref = useRef()
  const { sums, missing, errors, details, blocked } = audit(list)
  const [a, b] = sums
  function useSet(i) {
    choose(i)
    set(trial(i))
    fail('')
    setName('')
    view(i >= 2 ? '异常记录' : '命中样品')
  }
  async function upload(f) {
    if (!f) return
    try {
      if (f.size > 1024 * 1024) throw Error('请使用小于 1 MB 的 CSV 文件。')
      const r = parseCSV(await f.text())
      set(r)
      choose(-1)
      setName(f.name)
      fail('')
      view('全部记录')
    } catch (e) {
      fail(e.message)
    }
  }
  function save() {
    let url = URL.createObjectURL(new Blob([encode(trial(1))], { type: 'text/csv;charset=utf-8' }))
    let a = document.createElement('a')
    a.download = '砺芯科技-样品复测表.csv'
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 3000)
  }
  const lines = details.filter(
    (r) => filter === '全部记录' || (filter === '命中样品' ? r.selected : r.flags.length || r.absent),
  )
  return (
    <div className="lab">
      <p>初筛优势能否在新批次复测中保留？以下是硅碳负极教学数据，也可导入同格式 CSV 在本机检查。</p>
      <div className="chips">
        {scenarios.map((s, i) => (
          <button key={s} onClick={() => useSet(i)} className={which === i ? 'on' : ''}>
            {s}
          </button>
        ))}
      </div>
      {name && <p>当前文件　{name}</p>}
      {error && <p className="failure">{error}</p>}
      {blocked ? (
        <div className="warning">
          <h3>暂停比较，发现 {errors.length} 处异常</h3>
          <p>{errors.slice(0, 6).join('，')}。请先排除异常，再判断技术优势。</p>
        </div>
      ) : (
        <>
          <div className="trialgrid">
            {sums.map((s) => (
              <div key={s.group}>
                <h3>{s.group} 组</h3>
                <p>
                  初筛命中 {s.hits} / {s.count}　·　{s.rate}%
                </p>
                <strong>复测 {s.passed} 项</strong>
                <p>
                  单项成本 {s.units}
                  {s.passes ? ' 万元' : ''}
                </p>
              </div>
            ))}
          </div>
          <div className="notice">
            {missing.length ? (
              <>
                <h3>
                  {missing.slice(0, 5).join('、')} 等 {missing.length} 条复测记录待补齐
                </h3>
                <p>区间上界假设缺失项全部合格，下界仅算已确认结果。</p>
                {which === 0 && (
                  <button className="btn primary small" onClick={() => useSet(1)}>
                    补入 A17 复测单 <ArrowRight />
                  </button>
                )}
              </>
            ) : (
              <>
                <h3>
                  {a.passes === b.passes
                    ? '两组复测合格数相同'
                    : '两组复测合格数相差 ' + Math.abs(a.passes - b.passes) + ' 项'}
                </h3>
                <p>
                  {which === 1 ? 'A17 在 B02 批次的百圈容量保持率为 82.4%，未过 85% 的案例阈值。' : ''}
                  单批结果不能证明长期优势。
                </p>
              </>
            )}
          </div>
        </>
      )}
      <div className="tabletop">
        <h3>样品明细</h3>
        <select aria-label="筛选实验记录" value={filter} onChange={(e) => view(e.target.value)}>
          {['命中样品', '异常记录', '全部记录'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="scroller">
        <table>
          <thead>
            <tr>
              {['编号', '组别', '复测批次', '首次效率', '百圈保持率', '核查结果'].map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((r, i) => (
              <tr key={i} className={r.id === 'A17' ? 'current' : ''}>
                <td>{r.id}</td>
                <td>{r.group}</td>
                <td>{r.raw[5] || '—'}</td>
                <td>{r.raw[7] ? r.raw[7] + '%' : '—'}</td>
                <td>{r.raw[8] ? r.raw[8] + '%' : '—'}</td>
                <td>
                  {r.flags.join('、') ||
                    (r.absent ? '待补件' : !r.selected ? '未命中' : r.pass ? '通过' : '未通过')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lines.length && <p>无对应记录</p>}
      </div>
      <p className="fine">
        教学阈值为首次库仑效率 ≥ 90% 且百圈容量保持率 ≥
        85%。单项成本为组内全部成本除以复测通过数。训练集重叠按导入表标记检查，需另验原始训练清单。
      </p>
      <div className="btnrow">
        <button className="btn" onClick={save}>
          <FileDown />
          下载 CSV 模板
        </button>
        <button className="btn" onClick={() => ref.current.click()}>
          <Upload />
          导入实验表
        </button>
        <input
          hidden
          ref={ref}
          type="file"
          accept=".csv"
          onChange={(e) => {
            upload(e.target.files[0])
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
