import { check } from './engine.js'
import { header, encode } from './csv.js'
import { rates, locations, form, law } from './rates.js'
import { describe, craftLabel, money } from './language.js'

const $ = (id) => document.getElementById(id)
const paths = {
  upload: 'M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5',
  download: 'M12 3v13m-6-6 6 6 6-6M4 16v5h16v-5',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  doc: 'M5 2h10l5 5v15H5zM9 11h7m-7 4h7m-7 4h3',
  alert: 'M12 3 2 21h20L12 3zm0 7v4m0 3v.2',
  error: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9l6 6m0-6-6 6',
  cash: 'M16 7c-1-4-9-3-9 1 0 5 10 2 10 8 0 4-9 5-10 0m5-14v20',
  check: 'M4 12l5 5L20 6',
  arrow: 'M9 6l6 6-6 6',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.2',
}
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
const files = ['socal-seeded-errors', 'socal-clean-compliant', 'wh347-export-seeded']
let es = false,
  text = '',
  selected = 0,
  fileName = '',
  result,
  request = 0
const t = (a, b) => (es ? b : a)
const sampleNames = () => [
  t('SoCal Crew — Seeded Errors', 'Equipo SoCal — Con errores'),
  t('SoCal Crew — No findings', 'Equipo SoCal — Sin hallazgos'),
  t('WH-347 / Generic Export Format', 'WH-347 / Exportación genérica'),
]
$('county').innerHTML = locations.map((c) => `<option>${c}</option>`).join('')
const levels = ['', 'ERROR', 'WARNING', 'INFO']
function translate() {
  document.documentElement.lang = es ? 'es' : 'en'
  for (const id of ['en', 'es']) $(id).setAttribute('aria-pressed', id === document.documentElement.lang)
  const labels = {
    region: ['California public works  /  DIR 2026-2', 'Obras públicas de California  /  DIR 2026-2'],
    heading: ['Certified payroll checker', 'Revisión de nómina certificada'],
    privacy: [
      '100% client-side — payroll data never leaves your browser.',
      '100% local — los datos de nómina nunca salen de su navegador.',
    ],
    setup: ['Payroll input', 'Datos de nómina'],
    countyLabel: ['Project county', 'Condado del proyecto'],
    craftLabel: ['Default craft / classification', 'Oficio / clasificación por defecto'],
    override: ['Row classifications take priority.', 'La clasificación de cada fila tiene prioridad.'],
    upload: ['Upload CSV', 'Cargar CSV'],
    paste: ['or paste CSV', 'o pegar CSV'],
    template: ['Download CSV template', 'Descargar plantilla CSV'],
    samplesLabel: ['Sample payrolls', 'Nóminas de ejemplo'],
    rateTitle: ['DIR rate reference', 'Tarifas de referencia del DIR'],
    results: ['Review summary', 'Resumen de revisión'],
    list: ['Fix list', 'Correcciones'],
    pasteTitle: ['Paste weekly payroll CSV', 'Pegue el CSV de la semana'],
    cancel: ['Cancel', 'Cancelar'],
    run: ['Check payroll', 'Revisar nómina'],
    scope: [
      'Check Saturday exceptions, shift rules, travel and subsistence separately. Weekly ratio warnings require project-wide review.',
      'Revise aparte las excepciones del sábado, los turnos, viajes y viáticos. Evalúe las proporciones semanales en todo el proyecto.',
    ],
    disclaimer: [
      "Not legal advice. Verify rates and footnotes against the current DIR General Prevailing Wage Determination for your project's bid advertisement date.",
      'No constituye asesoría legal. Verifique las tarifas y notas al pie en la Determinación General de Salarios Prevalecientes del DIR vigente en la fecha de anuncio de la licitación de su proyecto.',
    ],
  }
  for (const [id, pair] of Object.entries(labels)) $(id).textContent = t(...pair)
  for (const [id, key] of [
    ['privacy', 'lock'],
    ['upload', 'upload'],
    ['template', 'download'],
  ])
    $(id).insertAdjacentHTML('afterbegin', icon(key))
  for (const id of ['csv', 'json']) {
    $(id).innerHTML = icon('download') + id.toUpperCase()
    $(id).title = t('Export findings as ', 'Exportar hallazgos en ') + id.toUpperCase()
  }
  const craft = $('craft').value
  $('craft').innerHTML = Object.keys(rates)
    .map((k) => `<option value="${k}">${craftLabel(k, es)}</option>`)
    .join('')
  if (craft) $('craft').value = craft
  const filter = $('filter').value
  $('filter').innerHTML = levels
    .map(
      (s, i) =>
        `<option value="${s}">${t(['All severities', 'Errors', 'Warnings', 'Info'][i], ['Toda gravedad', 'Errores', 'Advertencias', 'Información'][i])}</option>`,
    )
    .join('')
  $('filter').value = filter
  $('filter').setAttribute('aria-label', t('Filter by severity', 'Filtrar por gravedad'))
  $('thead').innerHTML =
    '<tr>' +
    [t('Row / worker', 'Fila / persona'), t('Finding', 'Hallazgo'), t('Next step', 'Siguiente paso')]
      .map((l) => '<th>' + l + '</th>')
      .join('') +
    '</tr>'
  $('sources').innerHTML =
    [
      ['oprl/DPreWageDetermination.htm', t('DIR determinations', 'Determinaciones DIR')],
      ['oprl/2026-2/PWD/Southern.html', t('Southern CA', 'Sur de California')],
      ['Public-Works/Certified-Payroll-Reporting.html', 'eCPR'],
      ['dlse/faq_prevailingwage.html', t('DIR FAQ', 'Preguntas DIR')],
    ]
      .map(([path, l]) => link('https://www.dir.ca.gov/' + path, l))
      .join(' ') +
    link(form, 'DLSE A-1-131') +
    [1771, 1776, '1777.5'].map((n) => link(law(n), '§' + n)).join('')
  render()
}
function render() {
  const craft = $('craft').value,
    county = $('county').value,
    r = rates[craft]
  $('rateData').innerHTML =
    link(r.url, r.id) +
    '<p>' +
    t('Issued Aug 22, 2026 · Expires Jun 30, 2027**', 'Emisión 22 ago 2026 · Vence 30 jun 2027**') +
    '</p>' +
    [
      'basic',
      'health',
      'pension',
      'vacation',
      'training',
      'other',
      'straight',
      'daily',
      'saturday',
      'sunday',
    ]
      .map(
        (k, i) =>
          `<div>${t(['Basic hourly rate', 'Health & welfare', 'Pension', 'Vacation / holiday', 'Training', 'Other', 'Straight-time total', 'Daily overtime', 'Saturday overtime', 'Sunday / holiday'][i], ['Salario básico', 'Salud y bienestar', 'Pensión', 'Vacaciones / festivos', 'Capacitación', 'Otros', 'Total ordinario', 'Horas extra diarias', 'Sábado', 'Domingo / festivo'][i])}<b>$${r[k]}</b></div>`,
      )
      .join('') +
    t(
      '** Verify scheduled increases. Teamster applies on site only.',
      '** Verifique los aumentos previstos. Transportista solo en obra.',
    )
  $('samples').innerHTML = sampleNames()
    .map(
      (s, i) =>
        `<button aria-pressed="${selected === i}">${icon('doc')}${s}${icon(selected === i ? 'check' : 'arrow')}</button>`,
    )
    .join('')
  Array.from($('samples').children).forEach((b, i) => (b.onclick = () => sample(i)))
  if (!text && selected >= 0) return
  result = check(text, { craft, county })
  const { findings, count, reference, apprentice, partial } = result
  $('filename').textContent =
    (selected >= 0 ? sampleNames()[selected] : fileName || t('Pasted CSV', 'CSV pegado')) +
    ' · ' +
    count +
    t(' rows', ' filas')
  $('notice').innerHTML =
    (reference
      ? '<p>' +
        t(
          'Reference only. San Diego uses separate SD-series DIR determinations. These SC rates are examples.',
          'Solo referencia. San Diego usa determinaciones DIR de la serie SD. Estas tarifas SC son ejemplos.',
        ) +
        '</p>'
      : '') +
    (partial && !reference
      ? '<p>' +
        t(
          'Partial wage review. The estimate excludes unchecked hours, missing rates or credits, and apprentice examples.',
          'Revisión salarial parcial. La estimación excluye horas sin revisar, tarifas o créditos faltantes y ejemplos de aprendices.',
        ) +
        '</p>'
      : '') +
    (apprentice
      ? '<small>' +
        t(
          'EXAMPLE DATA · Apprentice periods 1–4 use 50/60/70/80% of basic pay. Verify official rates.',
          'DATOS DE EJEMPLO · Periodos 1–4 de aprendiz al 50/60/70/80% del salario básico. Verifique las tarifas oficiales.',
        ) +
        '</small>'
      : '')
  const total = findings.reduce((sum, f) => sum + (f.severity === 'ERROR' ? f.amount || 0 : 0), 0)
  $('metrics').innerHTML = [
    ['error', t('Errors', 'Errores'), findings.filter((f) => f.severity === 'ERROR').length],
    ['alert', t('Warnings', 'Advertencias'), findings.filter((f) => f.severity === 'WARNING').length],
    ['cash', t('Est. shortfall', 'Déficit estimado'), reference || (partial && !total) ? '—' : money(total)],
  ]
    .map(
      ([key, l, v]) =>
        `<div><i class="${key}">${icon(key)}</i><div>${l}<strong>${v}</strong></div></div>`,
    )
    .join('')
  const first = findings[0]
  const d = first && describe(first, es)
  $('priority').className = first || partial ? 'flag' : 'clear'
  $('priority').innerHTML = first
    ? icon('alert') +
      `<div><h3>${first.severity === 'ERROR' ? t('Fix first', 'Prioridad') : t('Review', 'Revisar')} · ${d.row} · ${esc(d.who)}</h3><strong>${d.title}${first.amount ? ' · ' + money(first.amount) + t(' short', ' de déficit') : ''}</strong><div>${esc(d.why)}</div></div>`
    : icon(partial ? 'info' : 'check') +
      t('No findings in the checks performed.', 'Sin hallazgos en las verificaciones realizadas.')
  showRows()
}
function showRows() {
  if (!result) return
  const entries = result.findings.filter((f) => !$('filter').value || f.severity === $('filter').value)
  $('rows').innerHTML = entries
    .map((f) => {
      const d = describe(f, es)
      return `<tr><td><b>${d.row}</b><div>${esc(d.who)}</div><span class="${f.severity}">${d.severity}</span></td><td><b>${d.title}</b>${f.amount ? ' <strong>' + money(f.amount) + '</strong>' : ''}<div>${esc(d.why)}</div></td><td>${d.fix}<div>${link(f.url, f.citation)}</div></td></tr>`
    })
    .join('')
  $('empty').textContent = entries.length
    ? ''
    : t('No findings to show.', 'No hay hallazgos para mostrar.')
}
function load(csv, i = -1, name = '') {
  request++
  text = csv
  selected = i
  fileName = name
  $('status').textContent = ''
  $('filter').value = ''
  render()
  if (request > 2 && matchMedia('(max-width:880px)').matches)
    document.querySelector('article').scrollIntoView()
}
async function read(get, i, name) {
  const id = ++request
  try {
    const csv = await get()
    if (id === request) load(csv, i, name)
  } catch {
    if (id === request)
      $('status').textContent = t(
        'Could not read CSV. Try pasting it.',
        'No se pudo leer el CSV. Intente pegarlo.',
      )
  }
}
function sample(i) {
  read(async () => {
    const res = await fetch('./fixtures/' + files[i] + '.csv')
    if (!res.ok) throw Error()
    return res.text()
  }, i)
}
function download(name, data, type = 'text/csv') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
$('template').onclick = () => download('payroll.csv', header + '\r\n')
for (const key of ['csv', 'json'])
  $(key).onclick = () => {
    if (!result) return
    const rows = result.findings.map((f) => ({
      ...f,
      ...describe(f, es),
      record: f.row,
      amountCents: f.amount ?? null,
    }))
    if (key === 'json')
      return download('findings.json', JSON.stringify(rows, null, 2), 'application/json')
    const keys = [
      'county',
      'reference',
      'row',
      'who',
      'severity',
      'code',
      'title',
      'amountCents',
      'why',
      'fix',
      'citation',
      'url',
    ]
    download('findings.csv', encode([keys, ...rows.map((r) => keys.map((k) => r[k]))]))
  }
$('en').onclick = () => {
  es = false
  translate()
}
$('es').onclick = () => {
  es = true
  translate()
}
$('county').onchange = $('craft').onchange = render
$('filter').onchange = showRows
$('upload').onclick = () => $('file').click()
function upload(f) {
  if (f) read(() => f.text(), -1, f.name)
}
$('file').onchange = (e) => {
  upload(e.target.files[0])
  e.target.value = ''
}
$('drop').ondragover = (e) => e.preventDefault()
$('drop').ondrop = (e) => {
  e.preventDefault()
  upload(e.dataTransfer.files[0])
}
$('paste').onclick = () => document.querySelector('dialog').showModal()
$('cancel').onclick = () => document.querySelector('dialog').close()
$('entry').onsubmit = (e) => {
  e.preventDefault()
  load($('input').value)
  $('input').value = ''
  $('cancel').click()
}
translate()
sample(0)
