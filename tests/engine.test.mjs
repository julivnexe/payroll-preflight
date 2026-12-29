import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { check } from '../src/engine.js'
import { parse, decode, header, encode } from '../src/csv.js'
import { rates } from '../src/rates.js'
import { describe } from '../src/language.js'
import { evaluate } from '../scripts/eval.mjs'

const fixture = (name) => readFileSync(new URL('../fixtures/' + name + '.csv', import.meta.url), 'utf8')
const seeded = fixture('socal-seeded-errors')
const clean = fixture('socal-clean-compliant')
function run(values = {}, options) {
  const data = {
    worker: 'A',
    straight: 0,
    daily: 0,
    sunday: 0,
    basic: 49.2,
    fringe: 29.45,
    gross: 5000,
    tax: 5,
    fica: 3,
    other: 2,
    deductions: 10,
    net: 4990,
    certified: 'yes',
    saturday: 2,
    sat_rate: 73.8,
    ...values,
  }
  return check(
    header +
      '\n' +
      header
        .split(',')
        .map((k) => data[k] ?? '')
        .join(','),
    options,
  ).findings
}
test('quoted fields, BOM, escaped quotes, CRLF and multiline', () => {
  assert.deepEqual(parse('\uFEFF"Smith, ""M""",42\r\n"line\n2",'), [
    ['Smith, "M"', '42'],
    ['line\n2', ''],
  ])
  assert.equal(encode([['=A1', 'a"b']]), '"\'=A1","a""b"')
})
test('WH-347 aliases and comma-separated money', () => {
  const csv = fixture('wh347-export-seeded')
  assert.equal(decode(csv)[0].data.worker, 'Perez, J.')
  assert.deepEqual(
    check(csv).findings.map((f) => f.code),
    ['daily', 'net'],
  )
})
test('file and row schema failures', () => {
  for (const [csv, code] of [
    ['"open', 'csv'],
    ['a,b', 'schema'],
    [header, 'empty'],
    [header + ',name', 'duplicate'],
    [header + '\na,b', 'width'],
  ])
    assert.equal(check(csv).findings[0].code, code)
  for (const [values, code] of [
    [{ basic: '' }, 'missing'],
    [{ sat_rate: '' }, 'missing'],
    [{ worker: '' }, 'missing'],
    [{ period: 5 }, 'period'],
    [{ classification: 'Unknown' }, 'craft'],
    [{ saturday: 0 }, 'hours'],
    [{ straight: 41 }, 'hours'],
    [{ gross: '10.111' }, 'number'],
    [{ tax: '-1' }, 'number'],
    [{ daily: 'NaN' }, 'number'],
    [{ certified: '' }, 'certification'],
  ])
    assert.ok(
      run(values).some((f) => f.code === code),
      code,
    )
})
test('published fringe totals and all overtime columns', () => {
  for (const [name, r] of Object.entries(rates)) {
    const fringe = ['health', 'pension', 'vacation', 'training', 'other'].reduce(
      (s, k) => s + Number(r[k]),
      0,
    )
    for (const [key, m] of [
      ['straight', 1],
      ['daily', 1.5],
      ['saturday', 1.5],
      ['sunday', 2],
    ])
      assert.equal((r.basic * m + fringe).toFixed(3), Number(r[key]).toFixed(3))
    assert.deepEqual(
      run(
        { basic: r.basic, sat_rate: (1.5 * r.basic).toFixed(3), fringe: fringe.toFixed(2) },
        { craft: name },
      ),
      [],
    )
  }
})
test('Saturday priority and clean rows', () => {
  const { findings } = check(seeded)
  assert.deepEqual([findings[0].worker, findings[0].amount, findings[0].row], ['Maria R.', 19680, 7])
  assert.ok(!findings.some((f) => [2, 3].includes(f.row)))
  assert.deepEqual(check(clean).findings, [])
})
test('cash excess covers fringe, excess fringe cannot cover basic, no double counting', () => {
  assert.deepEqual(run({ sat_rate: 103.25, fringe: 0 }), [])
  assert.deepEqual(
    run({ sat_rate: 70, fringe: 40 }).map((f) => f.amount),
    [760],
  )
  assert.deepEqual(
    run({ sat_rate: 70, fringe: 28 }).map((f) => f.amount),
    [760, 290],
  )
})
test('half cent precision, double time, thresholds and row override', () => {
  const values = {
    classification: 'Carpenter',
    basic: 54.41,
    fringe: 29.91,
    sat_rate: 81.61,
    saturday: 1,
  }
  assert.equal(run(values)[0].amount, 1)
  assert.equal(run({ ...values, saturday: 9, sat_rate: 81.615 })[0].code, 'split')
  assert.equal(run({ double_hours: 2, double_rate: 73.8 })[0].amount, 4920)
})
test('itemized deductions and net differences in cents', () => {
  assert.deepEqual(
    run({ tax: 6, net: 4989.99 }).map((f) => f.difference),
    [100, 1],
  )
})
test('weekly ratio per craft excludes overtime and uses only straight time', () => {
  const ratio = check(seeded).findings.find((f) => f.code === 'ratio')
  assert.equal(ratio.needed, 20.8)
  assert.equal(ratio.row, null)
  assert.equal(run({ straight: 5 })[0].needed, 1)
  assert.deepEqual(run(), [])
})
test('San Diego and illustrative periods are advisory only for wage comparisons', () => {
  assert.equal(run({ sat_rate: 50 }, { county: 'San Diego' })[0].severity, 'INFO')
  const f = run({ period: 1, sat_rate: 30 })[0]
  assert.equal(f.amount, 1380)
  assert.match(describe(f).why, /EXAMPLE DATA/)
  assert.match(describe(f, true).why, /DATOS DE EJEMPLO/)
})
test('English and Spanish titles, explanations and actions for every rule', () => {
  const examples = [
    ...check(seeded).findings,
    ...check(fixture('edge-cases-seeded')).findings,
    ...check(fixture('wh347-export-seeded')).findings,
    ...run({ double_hours: 1, double_rate: 1 }),
    ...run({ saturday: 13 }),
    ...run({ period: 5 }),
    ...run({ classification: 'Other' }),
    ...run({ saturday: 0 }),
    ...['"', 'a', header, header + ',name', header + '\nx'].flatMap((csv) => check(csv).findings),
  ]
  for (const f of examples) {
    assert.match(f.url, /^https:/)
    const en = describe(f),
      es = describe(f, true)
    for (const key of ['title', 'why', 'fix']) {
      assert.ok(en[key] && es[key])
      assert.doesNotMatch(en[key] + es[key], /undefined|NaN/)
      assert.notEqual(en[key], es[key])
    }
  }
})
test('all four hand-labeled fixture manifests match exactly', () => {
  const results = evaluate()
  assert.equal(results.length, 4)
  for (const r of results) {
    assert.deepEqual(r.remaining, [])
    assert.deepEqual(r.extra, [])
  }
})
test('blank classification uses default and hours above Saturday threshold await review', () => {
  const values = { classification: '', basic: 54.41, fringe: 29.91, sat_rate: 81.615 }
  assert.deepEqual(run(values, { craft: 'Carpenter' }), [])
  const excess = run({ ...values, saturday: 10, sat_rate: 80 }, { craft: 'Carpenter' })
  assert.equal(excess[0].amount, 1292)
  assert.equal(excess[1].code, 'split')
})
test('balanced net can hide gross below reported project cash', () => {
  const csv = clean.replace('2176.40', '410').replace('1766.40,yes', '0,yes')
  const [f] = check(csv).findings
  assert.deepEqual([f.row, f.code, f.severity, f.difference], [2, 'gross', 'WARNING', 176640])
  assert.match(describe(f, true).why, /\$1766\.40/)
  assert.deepEqual(run({ gross: 147.6, net: 137.6 }), [])
  assert.deepEqual(run({ gross: 150, net: 140 }), [])
  assert.deepEqual(run({ sat_rate: '', gross: 10, net: 0 }).map((f) => f.code), ['missing'])
})
test('Saturday exceptions follow the row craft in both languages', () => {
  for (const [classification, note] of [
    ['Laborer Group 1', 'd'],
    ['Carpenter', 'd'],
    ['Cement Mason', 'c'],
  ]) {
    const [f] = run({ classification, sat_rate: 1 })
    assert.ok(describe(f).why.includes('note ' + note))
    assert.ok(describe(f, true).why.includes('nota ' + note))
  }
  assert.doesNotMatch(describe(run({ classification: 'Teamster Group I', sat_rate: 1 })[0]).why, /note /)
})
test('partial wage reviews distinguish excluded comparisons from measured zero', () => {
  const journey = clean.split('\n').slice(0, 2).join('\n')
  assert.equal(check(journey).partial, false)
  assert.equal(check(journey, { county: 'San Diego' }).partial, true)
  for (const csv of [
    clean,
    header,
    journey.replace('Carpenter', 'Unknown'),
    journey.replace('29.91', ''),
    journey.replace('40,0,0,0', '40,0,9,0').replace('54.41,,,,', '54.41,,81.615,,'),
  ])
    assert.equal(check(csv).partial, true)
})
