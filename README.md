# California Certified Payroll Preflight · EN / ES

By **Julian Vargas** · [julivn.dev](https://julivn.dev) · [varga.works](https://varga.works)

A bilingual, static review tool for one contractor’s weekly California public works payroll on one project. It compares selected craft/classification rates with the Southern California DIR 2026-2 tables, reconciles deductions and net wages, and produces a prioritized fix list. Each finding includes a source link and a suggested action.

**100% client-side — payroll data never leaves your browser.**<br>
**100% local — los datos de nómina nunca salen de su navegador.**

The app requests its static files and bundled sample CSVs. User CSVs are read in memory. No analytics, storage service, accounts, runtime CDN, backend, or DIR filing. Downloads contain worker identifiers. Keep them private and use aliases. Leave out addresses, Social Security numbers and other sensitive fields. Never commit real payroll files to the public site.

**Not legal advice. Verify rates and footnotes against the current DIR General Prevailing Wage Determination for your project's bid advertisement date.**

**No constituye asesoría legal. Verifique las tarifas y notas al pie en la Determinación General de Salarios Prevalecientes del DIR vigente en la fecha de anuncio de la licitación de su proyecto.**

## Try it locally

From the repository root, serve the static files over HTTP so browser modules and the sample fetches work.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000). No build or package installation is required. Switch EN / ES at any time. Choose a county and default classification. A nonempty row classification overrides that default. Upload, drop or paste a UTF-8 comma-separated file, or choose a sample. Download the template for the canonical header. CSV and JSON exports include **all** findings, even when filtering the table. CSV column identifiers stay stable across languages. Monetary findings use integer cents in the exports.

- **SoCal Crew — Seeded Errors** opens by default. Row 7, Maria R., has 8 Saturday hours. Laborer Group 1 requires $103.250/h including $29.45 in employer payments under the assumed schedule. The cash floor is $73.80/h. At $49.20 cash and full fringe, the gap is 8 × ($73.80 − $49.20) = **$196.80**. Verify the Saturday exception in footnote d before acting.
- **SoCal Crew — No findings** passes this set of checks. A clear result provides no certification of legal compliance.
- **WH-347 / Generic Export Format** uses alternate column names, a quoted surname with comma and a formatted gross amount. It demonstrates flat CSV mapping. The app does not ingest completed government PDFs, native eCPR XML or arbitrary vendor layouts.

## Coverage and provenance

| Data | Source and scope |
| --- | --- |
| Journeyperson wages, employer payments, overtime, dates, localities | Primary data from the supplied DIR Southern California 2026-2 determination texts. One standard journeyperson entry per craft in [src/rates.js](src/rates.js). |
| Payroll fields and certification | [DLSE Form A-1-131](https://www.dir.ca.gov/dlse/Forms/PW/DLSEFormA-1-131.pdf), front and reverse, [DIR eCPR](https://www.dir.ca.gov/Public-Works/Certified-Payroll-Reporting.html) and [Labor Code §1776](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=1776.). The CSV is a simplified input contract. |
| Apprentice-to-journeyperson hours ratio | [Labor Code §1777.5](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=1777.5.) and [DIR minimum ratios](https://dir.ca.gov/DAS/RatioExemption.htm). Weekly review flag for the 1:5 project minimum by craft, subject to exemptions. |
| Apprentice wage percentages | **EXAMPLE DATA / DATOS DE EJEMPLO**. Periods 1–4 use 50%, 60%, 70%, 80% of the basic hourly rate with the same premium factors and full journey fringe. No apprentice determination PDFs were supplied. Verify both wages and fringe independently. |
| Samples, names, hours, credits and payment records | Synthetic demonstrations. The expected manifests describe these examples only. |

### Published determinations

Check [Labor Code §1771](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=1771.), the [DIR prevailing wage determinations](https://www.dir.ca.gov/oprl/DPreWageDetermination.htm), [Southern CA 2026-2 index](https://www.dir.ca.gov/oprl/2026-2/PWD/Southern.html) and [DIR prevailing wage FAQ](https://www.dir.ca.gov/dlse/faq_prevailingwage.html). The release label differs from some printed determination suffixes. The five selected entries were issued August 22, 2026 and expire June 30, 2027 with a double asterisk indicating predetermined changes. Obtain the applicable subsequent rates for later work.

| CSV classification | DIR determination PDF | Table pages |
| --- | --- | --- |
| Laborer Group 1 | [SC-23-102-2-2026-1](https://www.dir.ca.gov/oprl/2026-2/PWD/Determinations/Southern/SC-023-102-2.pdf) | 1, group descriptions on 2 |
| Carpenter | [SC-23-31-2-2026-2](https://www.dir.ca.gov/oprl/2026-2/PWD/Determinations/Southern/SC-023-31-2.pdf) | 1, Carpenter entry |
| Cement Mason | [SC-23-203-2-2026-1](https://www.dir.ca.gov/oprl/2026-2/PWD/Determinations/Southern/SC-023-203-2.pdf) | 1, first entry |
| Operating Engineer Group 1 | [SC-23-63-2-2026-2](https://www.dir.ca.gov/oprl/2026-2/PWD/Determinations/Southern/SC-023-63-2.pdf) | 1–2, standard shift |
| Teamster Group I | [SC-23-261-2-2026-1](https://www.dir.ca.gov/oprl/2026-2/PWD/Determinations/Southern/SC-023-261-2.pdf) | 1, construction site only |

The UI supports Imperial, Los Angeles, Orange, Riverside and San Bernardino within the shared published localities. San Diego uses separate SD-series determinations. Selecting it marks the Southern California wage comparison as reference only and removes it from estimated shortfalls. The checker never chooses a determination by bid date.

## CSV contract

Use one row per worker and classification for a single week. Count the header as row 1. Quoted commas, embedded newlines and doubled quotes are accepted. CSV row numbers count logical records. Header matching ignores case and normalizes punctuation. See [src/csv.js](src/csv.js) for the full alias map and [the clean sample](fixtures/socal-clean-compliant.csv) for complete records. Unmapped columns are ignored. Duplicate mapped columns stop processing.

| Columns | Meaning |
| --- | --- |
| worker | Required worker identifier. Aliases include Name of Worker and Employee Name. |
| classification, period | Optional. Work Classification accepts the labels above or their Spanish UI equivalents. Unknown crafts are flagged and skipped. Blank or 0 period means journeyperson. Use 1–4 only for the apprentice illustration. |
| straight, daily, saturday, sunday | Required, mutually exclusive weekly hours. Use zero when unused. Respectively straight time, weekday daily OT at 1.5×, Saturday OT at 1.5×, Sunday/holiday at 2×. Generic Overtime Hours maps to daily only. |
| basic, ot_rate, sat_rate, sun_rate | Cash per hour excluding credited benefits. Basic is required. Premium columns must contain the entire cash rate for each used bucket. |
| double_hours, double_rate | Optional additional 2× hours and corresponding cash rate. Enter weekday overtime beyond four hours per day and Saturday time beyond eight hours for Carpenter or twelve for the other entries here. Excess unsplit Saturday hours trigger a warning and are excluded pending review. |
| fringe | Required hourly employer fringe credit across the row. Enter 0 for all-cash pay. Blank is unknown and triggers a missing-field finding. |
| gross, tax, fica, other, deductions, net | Weekly all-project gross, combined income taxes, FICA, remaining employee deductions, total deductions and weekly net. Use consistent totals and explicit zeros. Retain the full underlying itemization separately. |
| certified | Repeat the payroll-level Statement of Compliance status on each row. Yes, sí, si, true or 1 confirms. A blank or negative value flags the row. The tool cannot authenticate a signature. |

Use nonnegative decimal numbers with up to two decimal places for hours and dollar amounts, three for hourly rates. Quote thousands separators. Weekly input limits are 40 straight hours, 20 weekday daily OT hours, 24 Saturday hours and 168 combined hours. Split daily logs into buckets before import. The checker cannot detect misallocated hours from weekly totals.

## How to interpret results

- **ERROR** covers deterministic schema, required field, certification status, arithmetic and wage comparisons under the selected assumptions. Itemized deductions must sum to total deductions. Gross minus deductions must equal net. A separate warning flags all-project gross below the cash implied by this row’s reported hours and rates, rounded to cents per bucket. Higher gross can include other work. Check rounding and both gross columns before acting.
- **WARNING** calls for judgment. Unknown classifications and Saturday splits need review. For each supported craft, the checker compares five times apprentice straight-time hours with journey straight-time hours. The project-wide test applies at completion. One short week alone cannot establish a violation. Missing or invalid rows can distort the weekly comparison.
- **INFO** identifies illustrative apprentice or San Diego wage gaps. The summary estimates only measured ERROR wage gaps. Missing amounts, reconciliation differences and advisory findings are excluded. Partial wage reviews show a dash when no wage gap was measured. Positive totals cover measured gaps only. Errors sort first, then warnings and info, with larger wage gaps first within a severity.

The published straight-time total hourly rate includes the basic hourly rate plus employer fringe payments for Health & Welfare, Pension, Vacation/Holiday, Training and Other. Daily overtime and Saturday overtime use 1.5× basic plus fringe. Sunday/holiday overtime uses 2× basic plus fringe. The engine uses published totals and preserves thousandths, then rounds each component shortfall per bucket to cents. Excess cash above the cash floor can offset assumed fringe. Excess fringe cannot offset a basic wage deficit. Verify eligible credit, cash in lieu and mandatory fund payments separately.

Check actual work duties, premiums, special shifts, recognized holidays, makeup Saturdays, travel/subsistence, apprentice registration and exemptions manually. This slice does not validate bid dates, daily timecards, full DLSE identity and project fields, benefit eligibility, tax calculations, federal rates or filing readiness.

## Tests and evaluation

Use Node.js 24 with npm. No dependencies to install.

```sh
npm test
npm run eval
```

The evaluation matches a multiset of hand-labeled tuples in each adjacent expected JSON file. Each tuple identifies the CSV record (null for crew), code, severity and, where applicable, cents, field or craft. A wrong amount counts as both a miss and an extra finding. “Seeded Errors” counts all seeded severities. Detection rate is undefined for the zero-seed control.

| Fixture | Seeded Errors | Detected | Missed | False Positives | Detection Rate % |
| --- | ---: | ---: | ---: | ---: | ---: |
| edge-cases-seeded | 5 | 5 | 0 | 0 | 100.0 |
| socal-clean-compliant | 0 | 0 | 0 | 0 | N/A |
| socal-seeded-errors | 7 | 7 | 0 | 0 | 100.0 |
| wh347-export-seeded | 2 | 2 | 0 | 0 | 100.0 |

These results measure regression coverage on synthetic files only. CI runs both commands on pushes and pull requests. For deployment, select GitHub Actions as the repository’s Pages source. The Pages workflow publishes the static root after both checks pass on main or manual dispatch. Relative URLs support project subpaths.
