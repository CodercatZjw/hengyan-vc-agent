import React, { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
  Calculator,
  SlidersHorizontal,
  Info,
  ChevronDown,
  TrendingUp,
  FlaskConical,
} from 'lucide-react'
import { compute, terms, baseline } from './math'
import { cases } from './cases'
import { money } from './Desk'
const sign = (v) => (v > 1e-6 ? '+' : '') + money(Math.abs(v) < 1e-6 ? 0 : v)
function Inputs({ data, names, onChange, suffix, minima, maxima, ints = [] }) {
  return (
    <div className="numeric">
      {names.map((n, i) => {
        if (!n) return null
        let low = minima[i] ?? 0,
          high = maxima[i] ?? 1000000
        return (
          <label key={i}>
            {n}
            <span>
              <input
                type="number"
                aria-label={n}
                value={data[i]}
                min={low}
                max={high}
                step={ints.includes(i) ? 1 : 0.1}
                onChange={(e) => {
                  let n = +e.target.value
                  onChange(
                    i,
                    Math.min(
                      high,
                      Math.max(low, ints.includes(i) ? Math.round(n) : Math.round(n * 100) / 100),
                    ),
                  )
                }}
                onFocus={(e) => e.target.select()}
              />
              {suffix[i]}
            </span>
          </label>
        )
      })}
    </div>
  )
}
function Stats({ data }) {
  return (
    <div className="kpis">
      {data.map(([title, val, unit, bad], i) => (
        <div key={title}>
          <small>{title}</small>
          <strong className={bad ? 'neg' : ''}>
            {val}
            <span>{unit}</span>
          </strong>
        </div>
      ))}
    </div>
  )
}
export function Calc({ p, select }) {
  const own = !!p.procurement?.length
  const [base, setBase] = useState(own ? p.procurement : baseline)
  const [v, set] = useState(base),
    [sunk, paid] = useState(false),
    [tab, show] = useState(0)
  const [demand, expert, ecost, acost, passed, price, assessment, annual, review] = v
  const {
    total,
    lab,
    renew,
    cap,
    batches,
    save,
    threshold,
    second,
    cumulative,
    base: before,
  } = compute(v, sunk)

  const update = (i, n) => set(v.map((x, j) => (i === j ? n : x)))
  const reset = () => {
    set(base)
    paid(false)
  }
  const buy = tab === 0
  const rows = buy
    ? [3, 5, 6, 7, passed]
        .filter((x, i, a) => a.indexOf(x) === i)
        .sort((a, b) => a - b)
        .map((n) => {
          let r = compute(
            v.map((x, i) => (i === 4 ? n : x)),
            sunk,
          )
          return [n + ' 项', r.batches, money(r.lab), money(r.total), sign(r.save), n === passed]
        })
    : [1, 2, 3].map((n) => [
        '第 ' + n + ' 年',
        money(before),
        money(lab),
        money(n === 1 ? price : annual),
        money(n === 1 ? (sunk ? 0 : assessment) : review),
        sign(n === 1 ? save : second),
        n === 2,
      ])
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>客户续费测算</h1>
          <p>
            {base === baseline
              ? '砺芯科技 · 硅碳负极配方筛选模拟案例'
              : p.name + ' · 参数取自上传材料，由模型提取，请逐项复核'}
          </p>
        </div>
        <div className="actions">
          {own && (
            <button
              className="btn"
              onClick={() => {
                let a = base === baseline ? p.procurement : baseline
                setBase(a)
                set(a)
                paid(false)
              }}
            >
              {base === baseline ? '用上传数据' : '用教学案例'}
            </button>
          )}
          <button className="btn" onClick={reset}>
            <RotateCcw />
            重置参数
          </button>
        </div>
      </div>
      <div className="calcgrid">
        <div className="card controls">
          <h2>
            <SlidersHorizontal size={19} />
            测算参数
          </h2>
          <div className="rangeheading">
            <b>AI 每批合格数</b>
            <strong>{passed} 项</strong>
          </div>
          <input
            type="range"
            min="1"
            max="20"
            step="1"
            aria-label="AI 每批合格数"
            value={passed}
            onChange={(e) => update(4, +e.target.value)}
          />
          <div className="quick">
            {[3, 5, 6, 7].map((n) => (
              <button key={n} className={n === passed ? 'on' : ''} onClick={() => update(4, n)}>
                {n} 项
              </button>
            ))}
          </div>
          <p className="fine">
            {base === baseline ? '案例实测 3 项，其余为改善或压力情景。' : '此处模拟不同的批次表现。'}
          </p>
          <Inputs
            names={terms.map((s, i) => (i === 4 ? null : s))}
            data={v}
            onChange={update}
            suffix={['项', '项', '万元', '万元', '', '万元', '万元', '万元', '万元']}
            minima={[1, 1, 0.01, 0.01]}
            maxima={[10000, 10000]}
            ints={[0, 1]}
          />
          <label className="sunk">
            <input type="checkbox" checked={sunk} onChange={(e) => paid(e.target.checked)} />
            首年评测费已付，从本次决策中扣除
          </label>
        </div>
        <section className="card projection">
          <div className="tabs">
            {['首年采购', '三年复评'].map((s, i) => (
              <button key={i} className={i === tab ? 'active' : ''} onClick={() => show(i)}>
                {s}
              </button>
            ))}
          </div>
          <div className="pad">
            <Stats
              data={
                buy
                  ? [
                      ['首年 AI 支出', money(total), '万元'],
                      ['合同上限', cap < 0 ? '无' : money(cap), cap < 0 ? '' : '万元'],
                      ['相对现行净节省', sign(save), '万元', save < 0],
                    ]
                  : [
                      ['次年支出', money(renew), '万元'],
                      ['次年净节省', sign(second), '万元', second < 0],
                      ['三年累计净节省', sign(cumulative), '万元', cumulative < 0],
                    ]
              }
            />
            <div className="notice">
              <h3>
                {buy
                  ? threshold
                    ? '每批至少合格 ' + threshold + ' 项，首年才有节省'
                    : '每批 20 项内仍无首年节省'
                  : cumulative < 0
                    ? '三年仍多支出 ' + money(-cumulative) + ' 万元'
                    : cumulative > 0
                      ? '三年累计节省 ' + money(cumulative) + ' 万元'
                      : '三年收支持平'}
              </h3>
              <p>
                {buy
                  ? '现行流程 ' +
                    money(before) +
                    ' 万元，扣除 AI 实验费 ' +
                    money(lab) +
                    ' 万元及评测费 ' +
                    money(sunk ? 0 : assessment) +
                    ' 万元。' +
                    (cap < 0
                      ? '即使供应商免费，仍多花 ' + money(-cap) + ' 万元。'
                      : '剩余 ' + money(cap) + ' 万元为供应商可收取的最高总价。')
                  : '次年起仅计实验费、软件年费与复评费。三年内现行流程共 ' +
                    money(before * 3) +
                    ' 万元，AI 方案共 ' +
                    money(total + renew * 2) +
                    ' 万元。'}
              </p>
            </div>
            <div className="tabletop">
              <h3>{buy ? '批次表现对比' : '分年成本'}</h3>
              <small>金额单位为万元</small>
            </div>
            <div className="scroller">
              <table>
                <thead>
                  <tr>
                    {(buy
                      ? ['每批合格', '批次数', '实验费', '总支出', '净节省']
                      : ['年度', '现行支出', 'AI 实验', '供应商', '评测服务', '净节省']
                    ).map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr className={row.at(-1) ? 'current' : ''} key={row[0]}>
                      {row.slice(0, -1).map((x, i) => (
                        <td key={i}>{x}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="fine">
              {'批次数按年需合格数除以每批合格数向上取整。超额合格配方不计收益，假定每批成本不随合格数变化。' +
                (sunk ? '已剔除首年沉没费用。' : '')}
            </p>
          </div>
        </section>
      </div>
    </>
  )
}
