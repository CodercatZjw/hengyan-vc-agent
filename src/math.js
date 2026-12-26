export const baseline = [60, 3, 9, 12, 5, 60, 5, 20, 8]
export const terms = [
  '年需合格数',
  '专家每批合格数',
  '专家每批成本',
  'AI 每批成本',
  'AI 每批合格数',
  '首年合同价',
  '首年评测费',
  '年度软件费',
  '年度复评费',
]

export function compute(values, sunk = false) {
  const [demand, expert, ecost, acost, passed, price, assessment, annual, review] = values
  const base = Math.ceil(demand / expert) * ecost
  const batches = Math.ceil(demand / passed)
  const lab = batches * acost
  const fixed = price + (sunk ? 0 : assessment)
  const total = lab + fixed
  const renew = lab + annual + review
  const cap = base - lab - (sunk ? 0 : assessment)
  const threshold = Array.from({ length: 20 }, (_, i) => i + 1).find(
    (v) => base > Math.ceil(demand / v) * acost + fixed + 1e-7,
  )
  return {
    base,
    batches,
    lab,
    fixed,
    total,
    renew,
    cap,
    threshold,
    save: base - total,
    second: base - renew,
    cumulative: base * 3 - total - 2 * renew,
  }
}
export function invest([capital, multiple, stake, valuation, subscription]) {
  const proceeds = capital * multiple,
    exit = (proceeds * 100) / stake,
    arr = exit / valuation,
    customers = Math.ceil(arr / subscription - 1e-9)
  return { proceeds, exit, arr, customers }
}

export function defaults(p, fund) {
  return [p.deal?.raise ?? '', p.deal?.share ?? '', 40, fund.multiple, 5, p.deal?.price ?? '', 5]
}
export function forecast(params) {
  const [ticket, equity, dilution, target, factor, fee, years] = params.map(Number)
  if (
    !(
      ticket > 0 &&
      equity > 0 &&
      equity <= 100 &&
      dilution >= 0 &&
      dilution < 100 &&
      target > 0 &&
      factor > 0 &&
      years >= 1 &&
      fee >= 0 &&
      params.every((v, i) => i === 5 || (v !== '' && v != null))
    )
  )
    return null
  const stake = (equity * (100 - dilution)) / 100
  const result = invest([ticket, target, stake, factor, fee || 1])
  if (!fee) result.customers = null
  return {
    ...result,
    stake,
    entry: (ticket * 100) / equity,
    ticket,
    equity,
    dilution,
    target,
    factor,
    fee,
    years,
  }
}
export function verbal(r) {
  if (!r) return '缺少足够融资信息，当前不能推算退出门槛。'
  const f = (n) => (+n.toFixed(2)).toLocaleString('zh-CN')
  return (
    '按投资 ' +
    f(r.ticket) +
    ' 万元、投后持股 ' +
    f(r.equity) +
    '%、后续稀释 ' +
    f(r.dilution) +
    '% 测算，退出持股 ' +
    f(r.stake) +
    '%。目标 ' +
    f(r.target) +
    ' 倍回款要求退出股权价值达到 ' +
    f(r.exit) +
    ' 万元。若按持续年收入的 ' +
    f(r.factor) +
    ' 倍估值，需要年收入 ' +
    f(r.arr) +
    ' 万元。' +
    (r.fee
      ? '每家年付 ' + f(r.fee) + ' 万元，至少需要 ' + f(r.customers) + ' 家付费客户。'
      : '每家年费未确认，无法计算客户数。')
  )
}
