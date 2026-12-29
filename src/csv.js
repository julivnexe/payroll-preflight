export const fields = {
  worker: 'employee|employee name|name|name of employee|worker name|name of worker',
  classification: 'craft|work classification|trade|job classification',
  period: 'apprentice period|apprenticeship period',
  straight: 'regular hours|st hours|straight time hours',
  daily: 'ot hours|overtime hours|daily ot hours',
  saturday: 'sat hours|saturday hours',
  sunday: 'sun hours|sunday holiday hours',
  basic: 'base rate|rate of pay|hourly rate of pay|regular rate',
  ot_rate: 'overtime rate|daily ot rate',
  sat_rate: 'saturday rate',
  sun_rate: 'sunday rate',
  fringe: 'fringe credit|fringe benefits|fringes',
  gross: 'gross pay|gross amount earned|gross all projects',
  tax: 'taxes|income tax',
  fica: 'social security',
  other: 'other deductions',
  deductions: 'total deductions',
  net: 'net pay|net wages paid for week|net wages paid for the week',
  certified: 'statement of compliance|certification',
  double_hours: 'double time hours',
  double_rate: 'double time rate',
}
const normalize = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const aliases = new Map(
  Object.entries(fields).flatMap(([k, v]) => [k, ...v.split('|')].map((a) => [normalize(a), k])),
)
export const header = Object.keys(fields).join(',')
export function parse(text) {
  const rows = []
  let row = [],
    value = '',
    quoted = false,
    closed = false
  for (const c of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') + '\n') {
    if (quoted) {
      if (c === '"') {
        quoted = false
        closed = true
      } else value += c
    } else if (c === ',' || c === '\n') {
      row.push(value.trim())
      value = ''
      closed = false
      if (c === '\n') {
        rows.push(row)
        row = []
      }
    } else if (c === '"' && (closed || !value)) {
      if (closed) value += '"'
      quoted = true
      closed = false
    } else if (closed || c === '"') throw Error('csv')
    else value += c
  }
  if (quoted) throw Error('csv')
  return rows
}
export function decode(text) {
  const [raw, ...rows] = parse(text)
  const keys = raw.map((k) => aliases.get(normalize(k)))
  const known = keys.filter(Boolean)
  if (new Set(known).size !== known.length) throw Error('duplicate')
  const missing = Object.keys(fields).filter(
    (k) =>
      ![
        'classification',
        'period',
        'double_hours',
        'double_rate',
        'ot_rate',
        'sat_rate',
        'sun_rate',
      ].includes(k) && !known.includes(k),
  )
  if (missing.length) throw Error('schema:' + missing.join(', '))
  const records = rows
    .map((cells, i) => ({
      row: i + 2,
      bad: cells.length !== keys.length,
      data: Object.fromEntries(keys.map((k, j) => [k, cells[j] ?? ''])),
      blank: cells.length === 1 && !cells[0],
    }))
    .filter((r) => !r.blank)
  if (!records.length) throw Error('empty')
  return records
}
export function encode(rows) {
  return rows
    .map((row) =>
      row
        .map((v) => {
          let s = String(v ?? '')
          if (/^\s*[=+@-]/.test(s)) s = "'" + s
          return '"' + s.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
}
