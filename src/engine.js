import { decode } from './csv.js'
import { rates, examples, form, law } from './rates.js'

const buckets = [
  ['straight', 'basic'],
  ['daily', 'ot_rate'],
  ['saturday', 'sat_rate'],
  ['sunday', 'sun_rate'],
  ['double_hours', 'double_rate'],
]
const mills = (s) => Math.round(Number(s) * 1000)
const number = /^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,3})?$/
export function check(text, { craft = 'Laborer Group 1', county = 'Los Angeles' } = {}) {
  const findings = [],
    groups = new Map()
  let apprentice = false
  let partial = false
  const reference = county === 'San Diego'
  function add(row, worker, code, details = {}, severity = 'ERROR', source = null) {
    findings.push({
      row,
      worker,
      code,
      severity,
      county,
      reference,
      citation: source?.id || 'DLSE A-1-131',
      url: source?.url || form,
      ...details,
    })
  }
  let records
  try {
    records = decode(text)
  } catch (e) {
    const [code, field] = e.message.split(':')
    add(1, '', code, { field })
    return { findings, count: 0, reference, apprentice, partial: true }
  }
  for (const { row, data: d, bad } of records) {
    const craftName = (d.classification || craft).toLowerCase()
    const name = Object.keys(rates).find((k) =>
      [k, rates[k].es].some((s) => s.toLowerCase() === craftName),
    )
    const rate = rates[name]
    const issue = (...args) => add(row, d.worker, ...args)
    if (bad) {
      partial = true
      issue('width')
      continue
    }
    if (!d.worker) issue('missing', { field: 'worker' })
    if (!/^(yes|true|1|sí|si)$/i.test(d.certified))
      issue('certification', {}, 'ERROR', { id: '§1776', url: law(1776) })
    if (!rate)
      issue('craft', { field: d.classification || craft }, 'WARNING', {
        id: 'DIR 2026-2',
        url: 'https://www.dir.ca.gov/oprl/2026-2/PWD/Southern.html',
      })
    const p = d.period || '0'
    const valid = /^[0-4]$/.test(p)
    if (!valid) issue('period')
    if (p !== '0') apprentice = true
    const read = (key, scale, optional = false) => {
      const value = d[key] || ''
      if (!value && optional) return 0
      const s = value.replace(/^\$/, '')
      if (!value) {
        issue('missing', { field: key })
        return null
      }
      if (
        !number.test(s) ||
        (scale === 100 && /\.\d{3}$/.test(s)) ||
        (scale === 100 && value.startsWith('$') && buckets.some(([h]) => h === key))
      ) {
        issue('number', { field: key })
        return null
      }
      return Math.round(Number(s.replaceAll(',', '')) * scale)
    }
    const [gross, tax, fica, other, total, net] = [
      'gross',
      'tax',
      'fica',
      'other',
      'deductions',
      'net',
    ].map((k) => read(k, 100))
    if (![tax, fica, other, total].includes(null) && tax + fica + other !== total)
      issue('items', { difference: Math.abs(tax + fica + other - total) })
    if (![gross, total, net].includes(null) && gross - total !== net)
      issue('net', { difference: Math.abs(gross - total - net) })
    const hours = buckets.map(([h]) => read(h, 100, h === 'double_hours'))
    const sum = hours.reduce((a, b) => a + b, 0)
    const invalid =
      hours.includes(null) ||
      sum <= 0 ||
      sum > 16800 ||
      hours[0] > 4000 ||
      hours[1] > 2000 ||
      hours[2] > 2400
    if (invalid && !hours.includes(null)) issue('hours')
    const fringe = read('fringe', 1000)
    const paid = buckets.map(([, k], i) => read(k, 1000, i !== 0 && !hours[i]))
    // All-project gross may include other work. Compare only this row's reported cash.
    if (!invalid && gross !== null && !paid.includes(null)) {
      const cash = hours.reduce((sum, h, i) => sum + Math.round((h * paid[i]) / 1000), 0)
      if (gross < cash) issue('gross', { difference: cash - gross }, 'WARNING')
    }
    if (!valid || invalid || !rate || fringe === null || paid.includes(null)) partial = true
    if (!valid || invalid || !rate) continue
    const group = groups.get(name) || { j: 0, a: 0 }
    group[+p ? 'a' : 'j'] += hours[0]
    groups.set(name, group)
    const percent = +p ? examples[p - 1] : 100
    const benefit = mills(rate.straight) - mills(rate.basic)
    const level = reference || +p ? 'INFO' : 'ERROR'
    // Without an explicit split, the excess may have a different cash rate.
    if (hours[2] > rate.satLimit * 100) {
      partial = true
      issue('split', { limit: rate.satLimit, name }, 'WARNING', rate)
      hours[2] = rate.satLimit * 100
    }
    for (let i = 0; i < buckets.length; i++) {
      if (!hours[i] || paid[i] === null) continue
      const [kind] = buckets[i]
      const published = mills(rate[i === 4 ? 'sunday' : kind])
      const basic = ((published - benefit) * percent) / 100
      const info = {
        kind,
        name,
        hours: hours[i] / 100,
        percent,
        paid: paid[i] / 1000,
        required: basic / 1000,
      }
      // Price the cash floor first. Only excess cash can cover fringe.
      const shortage = Math.max(0, basic - paid[i])
      const amount = Math.round((Math.round(shortage * 100) * hours[i]) / 100000)
      if (amount) issue(kind, { ...info, amount }, level, rate)
      if (fringe !== null) {
        const credit = fringe + Math.max(0, paid[i] - basic)
        const gap = Math.round((Math.round((benefit - credit) * 100) * hours[i]) / 100000)
        if (gap > 0)
          issue(
            'fringe',
            { ...info, amount: gap, paid: credit / 1000, required: benefit / 1000 },
            level,
            rate,
          )
      }
    }
  }
  for (const [name, { j, a }] of groups)
    if (a * 5 < j)
      add(null, '', 'ratio', { name, journey: j / 100, actual: a / 100, needed: j / 500 }, 'WARNING', {
        id: '§1777.5',
        url: law('1777.5'),
      })
  const rank = { ERROR: 0, WARNING: 1, INFO: 2 }
  findings.sort((a, b) => rank[a.severity] - rank[b.severity] || (b.amount || 0) - (a.amount || 0))
  return { findings, count: records.length, reference, apprentice, partial: partial || apprentice || reference }
}
