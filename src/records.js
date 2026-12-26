// Fictional silicon-carbon anode screening trial. Costs are in RMB 10,000.
export const columns = [
  '样品编号',
  '组别',
  '模型版本',
  '初筛批次',
  '初筛命中',
  '复测批次',
  '复测日期',
  '首次库仑效率',
  '百圈容量保持率',
  '训练集重叠',
  '费用万元',
]
export const scenarios = ['缺失复测', '完整记录', '重复编号', '训练集重叠', '同批次复测']
export const thresholds = [90, 85]
export function trial(which = 0) {
  const hits = [
    [1, 3, 6, 8, 11, 13, 15, 17],
    [2, 4, 10, 18],
  ]
  const metrics = [
    [
      [92.6, 90.4],
      [89.3, 87.1],
      [94.1, 91.6],
      [91.5, 81.2],
      [90.6, 89.5],
      [89.8, 84.7],
      [88.7, 88.2],
      [91.2, 82.4],
    ],
    [
      [91, 89.4],
      [93.7, 91.3],
      [90.4, 86.9],
      [91.8, 82.3],
    ],
  ]
  let rows = []
  for (let g = 0; g < 2; g++)
    for (let i = 1; i <= 20; i++) {
      const k = hits[g].indexOf(i),
        id = (g ? 'E' : 'A') + String(i).padStart(2, '0')
      const ok = k >= 0 && (which !== 0 || id !== 'A17')
      rows.push(
        [
          id,
          g ? '专家' : 'AI',
          g ? '人工' : 'M1.3',
          'B01',
          k < 0 ? '否' : '是',
          ok ? (which === 4 && id === 'A01' ? 'B01' : 'B02') : '',
          ok ? '2026-11-18' : '',
          ...(ok ? metrics[g][k] : ['', '']),
          which === 3 && id === 'A06' ? '是' : '否',
          g ? 0.45 : 0.6,
        ].map(String),
      )
    }
  if (which === 2) rows.push([...rows[0]])
  return rows
}
export function encode(rows) {
  return '\ufeff' + [columns, ...rows].map((row) => row.join(',')).join('\r\n')
}
export function parseCSV(data) {
  const lines = data
    .replace(/^\ufeff/, '')
    .split(/\r\n?|\n/)
    .filter((s) => s.trim())
  const matrix = lines.map((l) =>
    l.split(',').map((x) =>
      x
        .trim()
        .replace(/^"([^"]*)"$/, '$1')
        .trim(),
    ),
  )
  if (matrix.shift()?.join(',') !== columns.join(','))
    throw Error('表头与模板不一致。请从页面下载 UTF-8 模板，保留列名与顺序。')
  if (!matrix.length || matrix.length > 3000) throw Error('实验表应包含 1 至 3,000 条样品记录。')
  matrix.forEach((r, i) => {
    if (
      r.length !== columns.length ||
      !r[0] ||
      !['AI', '专家'].includes(r[1]) ||
      !['是', '否'].includes(r[4]) ||
      !['是', '否'].includes(r[9]) ||
      !r[10] ||
      !Number.isFinite(+r[10]) ||
      +r[10] < 0 ||
      +r[10] > 1000000 ||
      r.some((x) => x.length > 80)
    )
      throw Error('第 ' + (i + 2) + ' 行格式有误。请检查样品号、组别、是否命中、重叠标记和费用。')
  })
  if (!matrix.some((r) => r[1] === 'AI') || !matrix.some((r) => r[1] === '专家'))
    throw Error('必须同时提供 AI 组与专家组数据。')
  return matrix
}
const short = (v) => +v.toFixed(2)
const validDate = (d) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d
export function audit(rows, limits = thresholds) {
  const errors = [],
    missing = [],
    ids = new Set(),
    versions = new Set(),
    batches = new Set()
  const details = rows.map((r) => {
    const [id, group, version, batch, hit, retest, date, eff, ret, overlap, cost] = r
    const flags = []
    if (ids.has(id.toUpperCase())) flags.push('重复编号')
    ids.add(id.toUpperCase())
    if (overlap === '是') flags.push('训练集重叠')
    if (!version || !batch) flags.push('版本或批次缺失')
    if (group === 'AI') versions.add(version)
    batches.add(batch)
    const selected = hit === '是',
      absent = selected && [retest, date, eff, ret].some((v) => v === '')
    if (absent) missing.push(id)
    if (selected && retest && retest === batch) flags.push('同批次复测')
    if (selected && date && !validDate(date)) flags.push('日期异常')
    if (selected && [eff, ret].some((v) => v !== '' && (!Number.isFinite(+v) || +v < 0 || +v > 100)))
      flags.push('数值异常')
    if (!selected && [retest, date, eff, ret].some((v) => v !== '')) flags.push('非命中项含复测')
    if (flags.length) errors.push(id + ' · ' + flags.join('、'))
    const pass = selected && !absent && !flags.length && +eff >= limits[0] && +ret >= limits[1]
    return { id, group, selected, pass, absent, flags, cost: +cost, raw: r }
  })
  if (versions.size !== 1) errors.push('AI 模型版本不一致')
  if (batches.size !== 1) errors.push('初筛批次不一致')
  const sums = ['AI', '专家'].map((group) => {
    const arr = details.filter((v) => v.group === group)
    const count = arr.length,
      hits = arr.filter((v) => v.selected).length,
      passes = arr.filter((v) => v.pass).length,
      pending = arr.filter((v) => v.absent).length
    const spend = short(arr.reduce((s, v) => s + v.cost, 0))
    const range = (low, high) => (low === high ? String(low) : low + '–' + high)
    const units = passes
      ? range(short(spend / (passes + pending)), short(spend / passes))
      : pending
        ? '待定'
        : '无合格项'
    return {
      group,
      count,
      hits,
      rate: short((hits / count) * 100),
      passes,
      pending,
      spend,
      passed: range(passes, passes + pending),
      units,
    }
  })
  if (sums[0].count !== sums[1].count) errors.push('两组样本数量不一致')
  return { errors, missing, sums, details, blocked: errors.length > 0 }
}
