import { rates } from './rates.js'
export const money = (c) => '$' + (c / 100).toFixed(2)
export const craftLabel = (name, es) => (es ? rates[name]?.es : name)
export function describe(f, es = false) {
  const t = (en, sp) => (es ? sp : en)
  const { code, field, hours, paid, required, name, kind, percent } = f
  const craft = craftLabel(name, es)
  const labels = {
    straight: t('Basic hourly rate', 'Salario básico por hora'),
    daily: t('Daily overtime', 'Horas extra diarias'),
    saturday: t('Saturday overtime', 'Horas extra del sábado'),
    sunday: t('Sunday / holiday overtime', 'Horas extra de domingo o festivo'),
    double_hours: t('Double time', 'Tiempo doble'),
    fringe: t('Fringe credit', 'Crédito por prestaciones'),
  }
  const row = f.row ? t('Row ', 'Fila ') + f.row : t('Crew', 'Equipo')
  const who = f.worker || craft || t('Payroll', 'Nómina')
  let title, why, fix
  if (labels[code]) {
    const rate = (n) => '$' + n.toFixed(5).replace(/(\.\d{2}\d*?)0+$/, '$1')
    const example =
      percent !== 100 ? t('EXAMPLE DATA', 'DATOS DE EJEMPLO') + ' · ' + percent + '% · ' : ''
    title = labels[code] + (code === 'fringe' ? ' · ' + labels[kind] : '')
    why =
      example +
      craft +
      ' · ' +
      hours +
      ' h × (' +
      rate(required) +
      t(' required − ', ' requerido − ') +
      rate(paid) +
      t(' reported) = ', ' declarado) = ') +
      money(f.amount)
    fix =
      code === 'fringe'
        ? t(
            'Verify employer payments and cash in lieu. Reconcile the uncovered balance.',
            'Revise los pagos patronales y el efectivo sustitutivo. Concilie el saldo pendiente.',
          )
        : t(
            'Check the applicable footnotes and correct the cash rate to ',
            'Revise las notas aplicables y corrija la tarifa en efectivo a ',
          ) +
          rate(required) +
          '/h.'
    if (kind === 'saturday' && percent === 100 && !f.reference) {
      if (name === 'Laborer Group 1' || name === 'Carpenter')
        why += t(
          ' · Verify the shutdown exception in note d before adjusting pay.',
          ' · Revise la excepción por cierre en la nota d antes de ajustar el pago.',
        )
      if (name === 'Cement Mason')
        why += t(
          ' · Verify makeup eligibility and limits in note c (8 h Saturday, 40 h weekly).',
          ' · Revise las condiciones y límites de recuperación en la nota c (8 h el sábado, 40 h semanales).',
        )
    }
    if (percent !== 100 || f.reference)
      fix = t(
        'Confirm the applicable determination before changing pay.',
        'Confirme la determinación aplicable antes de ajustar el pago.',
      )
  } else {
    const difference = money(f.difference || 0)
    const retry = t('Correct the CSV and load it again.', 'Corrija el CSV y vuelva a cargarlo.')
    const messages = {
      csv: [
        'Invalid CSV',
        'CSV no válido',
        'A quoted field is malformed.',
        'Un campo tiene comillas incorrectas.',
        retry,
      ],
      empty: ['No records', 'Sin registros', 'Only headers were found.', 'Solo hay encabezados.', retry],
      duplicate: [
        'Duplicate columns',
        'Columnas duplicadas',
        'Two headers map to the same field.',
        'Dos columnas corresponden al mismo campo.',
        retry,
      ],
      schema: [
        'Missing columns',
        'Faltan columnas',
        'Required CSV headers',
        'Encabezados obligatorios',
        t('Add the columns shown in the template.', 'Agregue las columnas de la plantilla.'),
      ],
      width: [
        'Column count',
        'Cantidad de columnas',
        'Row width differs from the header.',
        'La fila no coincide con los encabezados.',
        t(
          'Check delimiters and quote embedded commas.',
          'Revise los separadores y entrecomille las comas internas.',
        ),
      ],
      missing: [
        'Required field missing',
        'Falta un campo obligatorio',
        'Empty CSV field',
        'Campo CSV vacío',
        t('Enter the value from payroll records.', 'Ingrese el valor del registro de nómina.'),
      ],
      number: [
        'Invalid number',
        'Número no válido',
        'Invalid amount or hours',
        'Importe u horas no válidos',
        t(
          'Use nonnegative numbers with up to two decimals (three for rates).',
          'Use números no negativos con dos decimales como máximo (tres para tarifas).',
        ),
      ],
      craft: [
        'Unknown classification',
        'Clasificación desconocida',
        'No rate comparison available',
        'Sin comparación disponible',
        t(
          'Match the work to a supported classification or review manually.',
          'Elija una clasificación compatible según el trabajo o revise manualmente.',
        ),
      ],
      period: [
        'Apprentice period',
        'Periodo de aprendizaje',
        'Outside example periods 1–4.',
        'Fuera de los periodos de ejemplo 1–4.',
        t(
          'Verify the registered period and official rate.',
          'Verifique el periodo registrado y la tarifa oficial.',
        ),
      ],
      certification: [
        'Missing Statement of Compliance',
        'Falta la declaración de cumplimiento',
        'Certification is unconfirmed for this payroll.',
        'La certificación de esta nómina no está confirmada.',
        t(
          'Verify the signed statement before marking certified.',
          'Verifique la declaración firmada antes de marcar la certificación.',
        ),
      ],
      hours: [
        'Check weekly hours',
        'Revise las horas semanales',
        'Hours are zero or exceed supported limits.',
        'Las horas son cero o superan los límites.',
        t(
          'Review the daily log and split overtime.',
          'Revise el registro diario y separe las horas extra.',
        ),
      ],
      split: [
        'Saturday threshold',
        'Límite del sábado',
        `More than ${f.limit} Saturday hours. Excess hours excluded.`,
        `Más de ${f.limit} horas el sábado. Exceso excluido.`,
        t(
          'Move excess hours to double_hours and enter double_rate.',
          'Pase el exceso a double_hours e indique double_rate.',
        ),
      ],
      gross: [
        'Check reported gross',
        'Revise el bruto declarado',
        'Cash from hours × reported rates exceeds all-project gross by ' + difference,
        'Las horas por las tarifas declaradas superan el bruto de todos los proyectos en ' + difference,
        t(
          'Check hours, cash rates, rounding and both gross columns on the payroll.',
          'Revise horas, tarifas en efectivo, redondeo y ambas columnas de pago bruto.',
        ),
      ],
      items: [
        'Itemized deductions',
        'Deducciones detalladas',
        'Items differ from total by ' + difference,
        'Diferencia frente al total de ' + difference,
        t(
          'Reconcile taxes, FICA and other deductions.',
          'Concilie impuestos, FICA y otras deducciones.',
        ),
      ],
      net: [
        'Gross-to-net mismatch',
        'Diferencia en el pago neto',
        'Gross less deductions differs from net by ' + difference,
        'El bruto menos deducciones difiere del neto en ' + difference,
        t('Check net pay against the pay stub.', 'Compare el neto con el recibo de pago.'),
      ],
      ratio: [
        'Apprentice ratio below 1:5',
        'Proporción de aprendices inferior a 1:5',
        `${f.journey} straight-time journey hours need ${f.needed} apprentice hours at 1:5. Reported this week: ${f.actual} h.`,
        `${f.journey} h ordinarias de oficiales requieren ${f.needed} h de aprendices a 1:5. Esta semana se declararon ${f.actual} h.`,
        t(
          'Review project totals by craft and applicable exemptions.',
          'Revise los totales del proyecto por oficio y las exenciones aplicables.',
        ),
      ],
    }
    const m = messages[code]
    title = t(m[0], m[1])
    why = t(m[2], m[3]) + (field ? ' · ' + field : '')
    fix = m[4]
  }
  const severity = es ? { ERROR: 'ERROR', WARNING: 'ADVERTENCIA', INFO: 'INFO' }[f.severity] : f.severity
  return { row, who, title, why, fix, severity }
}
