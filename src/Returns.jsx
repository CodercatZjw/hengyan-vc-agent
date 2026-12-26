import React, { useState } from 'react'
import {
  RotateCcw,
  ArrowRight,
  SlidersHorizontal,
  Info,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import { invest, defaults, forecast } from './math'
import { amount } from './thesis'
import { money } from './Desk'
import { Calc as Buyer } from './Calc'

export function Returns({ p, fund, select, saved, saveCase }) {
  const optional = p.id === 'lx' || p.sample || p.procurement?.length
  const baseline = defaults(p, fund)
  const [params, adjust] = useState(saved || baseline)
  const [ticket, equity, dilution, target, factor, fee, years] = params.map(Number)
  const stake = (equity * (100 - dilution)) / 100
  const result = forecast(params)
  const valid = !!result
  const change = (idx, value) => adjust(params.map((v, k) => (idx === k ? value : v)))
  const [customer, show] = useState(false)
  if (customer)
    return (
      <>
        <button className="backlink" onClick={() => show(false)}>
          ← 返回基金回报测算
        </button>
        <Buyer select={select} p={p} />
      </>
    )
  const entry = result?.entry
  return (
    <>
      <div className="pagetitle">
        <div>
          <h1>回报测算</h1>
          <p>{p.name} · 从基金的目标回款倒推退出估值与收入门槛</p>
        </div>
        <div className="actions">
          {optional && (
            <button className="btn" onClick={() => show(true)}>
              客户续费测算 <ArrowUpRight />
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              adjust(baseline)
              saveCase(null)
            }}
          >
            <RotateCcw />
            重置参数
          </button>
          <button className="btn primary" disabled={!valid} onClick={() => saveCase(params)}>
            写入投委会简报
          </button>
        </div>
      </div>
      <div className="calcgrid">
        <div className="card controls returns">
          <h2>
            <SlidersHorizontal size={19} />
            投资假设
          </h2>
          <p className="fine">
            {p.live
              ? '只预填材料中识别到的融资条件，空白项可输入假设。'
              : '虚构项目，按本轮全额参投估算。'}
          </p>
          <div className="numeric">
            {[
              '实际投资额',
              '投后持股',
              '后续稀释',
              '目标回款',
              '退出估值 / 年收入',
              '每客户年收入',
              '持有期限',
            ].map((s, i) => (
              <label key={i}>
                {s}
                <span>
                  <input
                    type="number"
                    min={i === 2 ? 0 : 0.01}
                    max={[1e8, 100, 99.99, 100, 1000, 1e8, 100][i]}
                    step="any"
                    aria-label={s}
                    placeholder="待确认"
                    value={params[i]}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) =>
                      change(
                        i,
                        e.target.value === ''
                          ? ''
                          : Math.max(
                              0,
                              Math.min(+e.target.value, [1e8, 100, 99.99, 100, 1000, 1e8, 100][i]),
                            ),
                      )
                    }
                  />
                  {['万元', '%', '%', '倍', '倍', '万元', '年'][i]}
                </span>
              </label>
            ))}
          </div>
          <p className="fine">
            后续稀释指原持股比例减少的幅度。写入简报后，助手也会使用这组假设。重置会恢复基金默认值。
          </p>
          <div className="rule" />
          <div className="metricline">
            进入估值 <b>{valid ? amount(+entry.toFixed(2)) : '待确认'}</b>
          </div>
          <div className="metricline">
            退出持股 <b>{valid ? +stake.toFixed(4) + '%' : '待确认'}</b>
          </div>
        </div>
        <div className="card projection exitview">
          <div className="pad">
            <div className="section-head">
              <h2>怎样才能收回 {target} 倍本金？</h2>
              <span className="tag">退出倒推</span>
            </div>
            {valid ? (
              <>
                <div className="kpis">
                  {[
                    ['基金目标回款', amount(+result.proceeds.toFixed(2))],
                    ['退出股权价值', amount(+result.exit.toFixed(2))],
                    ['需要付费客户', fee ? money(result.customers) + ' 家' : '待确认'],
                  ].map(([k, t]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <strong>{t}</strong>
                    </div>
                  ))}
                </div>
                <div className="notice">
                  <h3>退出估值需达到投后估值的 {money(result.exit / entry)} 倍</h3>
                  <p>
                    若按年收入的 {factor} 倍估值，退出时需要稳定年收入 {amount(+result.arr.toFixed(2))}。
                    {fee
                      ? '每家年付 ' +
                        money(fee) +
                        ' 万元，至少需要 ' +
                        money(result.customers) +
                        ' 家客户。'
                      : '缺少单客户年收入，暂不推算客户数。'}
                    按 {years} 年一次退出计算，年化毛回报约{' '}
                    {money((Math.pow(target, 1 / years) - 1) * 100)}%。
                  </p>
                </div>
                <div className="tabletop">
                  <h3>不同退出倍数下的销售压力</h3>
                  <small>点击行切换假设</small>
                </div>
                <div className="stress">
                  {[...new Set([3, 5, 8, factor])]
                    .sort((a, b) => a - b)
                    .map((x) => {
                      const r = invest([ticket, target, stake, x, fee || 1])
                      return (
                        <button
                          key={x}
                          className={x === factor ? 'active' : ''}
                          onClick={() => change(4, x)}
                        >
                          <b>{x} 倍</b>
                          <div className="bar">
                            <span style={{ width: (Math.min(factor, 3) / x) * 100 + '%' }} />
                          </div>
                          <span>{amount(+r.arr.toFixed(1))}</span>
                          <strong>{fee ? money(r.customers) + ' 家' : '—'}</strong>
                        </button>
                      )
                    })}
                </div>
                <p className="fine">
                  目标回款 ÷ 退出持股 = 所需股权价值。股权价值 ÷ 估值倍数 =
                  年收入门槛。客户数向上取整。仅适用于可持续收费的业务，未计税费、优先权、分红及中间现金流。
                </p>
              </>
            ) : (
              <div className="placeholder">
                <TrendingUp size={32} />
                <h3>请补充本轮投资假设</h3>
                <p>
                  融资额或股权比例缺失时，不推算退出价格。填写左侧非零参数即可查看结果，单客户年收入可留空。
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
