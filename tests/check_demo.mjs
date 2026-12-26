// Usage: node tests/check_demo.mjs after npm run build
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { parseCSV, audit } from '../src/records.js'
for (const file of [
  'main.js',
  'main.css',
  'mark.svg',
  'sample.pdf',
  'architecture.svg',
  'architecture.png',
]) {
  const buf = read('public/' + file)
  assert.ok(buf.length > 100, file + ' missing or empty')
  if (file.endsWith('svg')) assert.ok(buf.toString().includes('<svg'))
  if (file.endsWith('.pdf')) assert.ok(buf.toString('ascii', 0, 5) === '%PDF-')
  if (file.endsWith('.png')) assert.equal(buf.readUInt32BE(16), 3200)
}
const built = read('public/main.js', 'utf-8')
assert.ok(!/sk-[0-9A-Za-z]{20,}/.test(built))
assert.ok(!built.includes('DEEPSEEK_API_KEY'))
console.log('Verified local assets and frontend boundary.')
