import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { check } from '../src/engine.js'

const dir = new URL('../fixtures/', import.meta.url)
const read = (file) => readFileSync(new URL(file, dir), 'utf8')
export function evaluate() {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.csv'))
    .sort()
    .map((file) => {
      const fixture = file.slice(0, -4)
      const expected = JSON.parse(read(fixture + '.expected.json'))
      const remaining = expected.map((tuple) => JSON.stringify(tuple))
      const extra = []
      for (const f of check(read(file)).findings) {
        const tuple = [f.row, f.code, f.severity, f.amount ?? f.difference ?? f.field ?? f.name].filter(
          (x) => x !== undefined,
        )
        const index = remaining.indexOf(JSON.stringify(tuple))
        if (index === -1) extra.push(tuple)
        else remaining.splice(index, 1)
      }
      const detected = expected.length - remaining.length
      return { fixture, seeded: expected.length, detected, remaining, extra }
    })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = [
    ['Fixture', 'Seeded Errors', 'Detected', 'Missed', 'False Positives', 'Detection Rate %'],
  ]
  for (const { fixture, seeded, detected, remaining, extra } of evaluate()) {
    rows.push([
      fixture,
      seeded,
      detected,
      remaining.length,
      extra.length,
      seeded ? ((100 * detected) / seeded).toFixed(1) : 'N/A',
    ])
    if (remaining.length || extra.length) {
      console.error(fixture, { remaining, extra })
      process.exitCode = 1
    }
  }
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => String(row[i]).length)))
  for (const row of rows) console.log(row.map((v, i) => String(v).padEnd(widths[i])).join(' | '))
}
