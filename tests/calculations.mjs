import assert from 'node:assert/strict'
import { baseline, compute, forecast, invest } from '../src/math.js'
import { trial, audit, encode, parseCSV } from '../src/records.js'
import { fit, initialFund, lx } from '../src/thesis.js'
const stats = compute(baseline)
assert.deepEqual(
  [stats.base, stats.total, stats.save, stats.cap, stats.threshold, stats.second, stats.cumulative],
  [180, 209, -29, 31, 7, 8, -13],
)
assert.equal(compute(baseline, true).cap, 36)
for (const [n, s] of [
  [3, -125],
  [5, -29],
  [6, -5],
  [7, 7],
]) {
  const v = [...baseline]
  v[4] = n
  assert.equal(compute(v).save, s)
}
for (const [x, y] of [
  [3, 417],
  [5, 250],
  [8, 157],
])
  assert.equal(invest([300, 5, 6, x, 20]).customers, y)
assert.equal(forecast([300, 10, 40, 5, 5, 20, 5]).exit, 25000)
assert.equal(forecast([300, 10, 40, 5, 5, '', 5]).customers, null)
assert.equal(forecast(['', 10, 40, 5, 5, 20, 5]), null)
assert.equal(fit({ ...lx, stage: 'Pre-A轮' }, initialFund).match, '符合策略')
const missing = audit(trial(0)),
  clean = audit(parseCSV(encode(trial(1))))
assert.deepEqual(missing.missing, ['A17'])
assert.equal(missing.sums[0].passed, '3–4')
assert.equal(clean.blocked, false)
assert.deepEqual(
  clean.sums.map((r) => [r.count, r.hits, r.passes, r.spend, r.units]),
  [
    [20, 8, 3, 12, '4'],
    [20, 4, 3, 9, '3'],
  ],
)
for (const i of [2, 3, 4]) assert.equal(audit(trial(i)).blocked, true)
assert.throws(() => parseCSV('no headers'))
console.log('Verified purchase, exit, fit, data integrity and CSV round trip.')
