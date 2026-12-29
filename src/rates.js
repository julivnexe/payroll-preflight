// DIR Southern 2026-2, standard shift, first journeyperson entry only.
// Published decimal strings retain the precision of each table.
const counties = [
  'Imperial',
  'Inyo',
  'Kern',
  'Los Angeles',
  'Mono',
  'Orange',
  'Riverside',
  'San Bernardino',
  'San Luis Obispo',
  'Santa Barbara',
  'Ventura',
]
export const locations = [
  'Los Angeles',
  'Imperial',
  'Orange',
  'Riverside',
  'San Bernardino',
  'San Diego',
]
export const examples = [50, 60, 70, 80] // EXAMPLE DATA ONLY. No apprentice determination supplied.
function entry(es, id, file, values, satLimit = 12) {
  const [basic, health, pension, vacation, training, other, straight, daily, saturday, sunday] =
    values.split(' ')
  return {
    es,
    id,
    url: 'https://www.dir.ca.gov/oprl/2026-2/PWD/Determinations/Southern/' + file,
    issue: 'August 22, 2026',
    expiration: 'June 30, 2027**',
    counties,
    basic,
    health,
    pension,
    vacation,
    training,
    other,
    straight,
    daily,
    saturday,
    sunday,
    satLimit,
  }
}
export const rates = {
  'Laborer Group 1': entry(
    'Obrero grupo 1',
    'SC-23-102-2-2026-1',
    'SC-023-102-2.pdf',
    '49.20 9.85 12.92 5.20 0.80 0.68 78.65 103.250 103.250 127.850',
  ),
  Carpenter: entry(
    'Carpintero',
    'SC-23-31-2-2026-2',
    'SC-023-31-2.pdf',
    '54.41 10.25 6.41 7.57 0.79 4.89 84.32 111.525 111.525 138.73',
    8,
  ),
  'Cement Mason': entry(
    'Albañil de cemento',
    'SC-23-203-2-2026-1',
    'SC-023-203-2.pdf',
    '50.00 9.08 12.98 7.74 0.64 0.25 80.69 105.69 105.69 130.69',
  ),
  'Operating Engineer Group 1': entry(
    'Operador de maquinaria grupo 1',
    'SC-23-63-2-2026-2',
    'SC-023-63-2.pdf',
    '64.40 17.45 17.40 2.95 1.10 0.45 103.75 135.950 135.950 168.15',
  ),
  'Teamster Group I': entry(
    'Transportista grupo I (en obra)',
    'SC-23-261-2-2026-1',
    'SC-023-261-2.pdf',
    '44.59 20.37 9.00 4.95 2.22 0.64 81.77 104.065 104.065 126.36',
  ),
}
export const form = 'https://www.dir.ca.gov/dlse/Forms/PW/DLSEFormA-1-131.pdf'
export const law = (n) =>
  'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=' + n + '.'
