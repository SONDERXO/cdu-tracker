import type { Sheet } from './xlsx.ts';

// The College's Excel tracker: a sheet per section, a row per student, a column per requirement. The columns stand in another order in each sheet, so only their titles count.
// The order matters here: the title of Ballard's assessment also has the word "Apgar".
const TITLES: [RegExp, ...string[]][] = [
  [/BALLARD/, 'mcn-ballard'], [/APGAR/, 'mcn-apgar'], [/\bMAJOR\b/, 'prc-or-major'], [/\bMINOR\b/, 'ms-or-minor'], [/\bCIRCU/, 'prc-or-circulating'],
  [/SURGICAL CASE STUDY/, 'ms-surgical-case-study'], [/\bHEMO/, 'ms-hemo'], [/\bSPA\b/, 'ms-spa'], [/\bER READ/, 'ms-er'], [/\bCD READ/, 'ms-cd'], [/\bORTHO/, 'ms-ortho'], [/\bNEURO/, 'ms-neuro'],
  [/\bHANDLED/, 'prc-dr-handled', 'mcn-noelle-handled'], [/\bASSISTED/, 'prc-dr-assisted', 'mcn-noelle-assisted'], [/IMMEDIATE CORD/, 'prc-dr-cord-care', 'mcn-noelle-cord-care'],
  [/CORD DRESSING/, 'mcn-cord-dressing'], [/BREASTFEEDING/, 'mcn-breastfeeding'], [/POST-?PARTUM/, 'mcn-postpartum'], [/LABOR WATCH/, 'mcn-labor-watch'], [/\bOB.{0,2}GYN/, 'mcn-ob-gyne-case-study'],
  [/LEOPOLD/, 'mcn-leopolds'], [/WARD CLASS/, 'mcn-ward-class'], [/URINE/, 'chn-urine'], [/WOUND/, 'chn-wound'], [/BENCH CONF/, 'chn-bench-conference'], [/CASE LOAD/, 'chn-case-loads'], [/SURVEY/, 'chn-survey'],
  [/AWARENESS JOURNAL/, 'psych-journal'], [/PSYCH CASE STUDY/, 'psych-case-study'], [/GROUP THERAPY/, 'psych-group-therapy'], [/WARD ACTIVITY/, 'psych-ward-activity'], [/\bRESEARCH/, 'research'],
];
const NAMES = /^(student.{0,3} )?names?$/i;
/** Stands for "all of them", when a cell says COMPLETE. */
const ALL = 99;

export type Row = { name: string; sheet: string; cells: { ids: string[]; texts: string[] }[] };

/** Every student in the file. Stays in the browser, because these are the names of classmates. */
export const readRows = (sheets: Sheet[]): Row[] => sheets.flatMap(({ name: sheet, rows, joined }) => {
  const top = rows.findIndex((r) => r.some((x) => NAMES.test(x)));
  if (top < 0) return [];
  const who = rows[top].findIndex((x) => NAMES.test(x));
  const columns = rows[top].flatMap((title, from) => {
    const ids = TITLES.find(([look]) => look.test(title.toUpperCase()))?.slice(1) as string[] | undefined;
    // Ballard's title stands over two columns: one for high risk, one for well baby.
    return ids ? [{ ids, from, to: joined.find((j) => j.row === top && j.from === from)?.to ?? from }] : [];
  });
  if (!columns.length) return [];
  return rows.slice(top + 1).filter((r) => /\p{L}{2}/u.test(r[who] ?? ''))
    .map((r) => ({ name: r[who], sheet, cells: columns.map(({ ids, from, to }) => ({ ids, texts: r.slice(from, to + 1).filter(Boolean) })) }));
});

const parts = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 1);
/** How many words of `typed` are in `name`. */
const shared = (typed: string, name: string) => { const own = parts(name); return new Set(parts(typed)).size && [...new Set(parts(typed))].filter((w) => own.some((o) => (w.length > 2 ? o.startsWith(w) : o === w))).length; };
/** The rows that fit a first and a last name best. One word is not enough, so nobody can leaf through the class. */
export function findRows(rows: Row[], typed: string) {
  const found = rows.map((row) => ({ row, n: shared(typed, row.name) })).filter(({ n }) => n > 1), best = Math.max(...found.map(({ n }) => n));
  return found.filter(({ n }) => n === best).slice(0, 5).map(({ row }) => row);
}
export const sameName = (a: string, b: string) => shared(a, b) > 1;

/** What a cell says: a number, all of them, or null when only a person can tell. */
function amount(text: string) {
  const t = text.toLowerCase();
  if (/^(-+|no submission|developing|draft( submitted)?|false)$/.test(t)) return 0;
  if (/^(completed?|done|verified|checked|true|[✓✔])\s*(\(.*\))?$/.test(t)) return ALL;
  const n = /^(\d+)(\.\d+)?(\s*-\s*[a-z]{1,3})?$/.exec(t);
  return n && Number(n[1]) < 50 ? Number(n[1]) : null; // a large number is a date or a typing mistake
}

/** The count for each requirement, and the cells that are not clear. */
export function readCounts({ cells }: Row) {
  const counts: Record<string, number> = {}, unclear: { id: string; text: string }[] = [];
  for (const { ids: [id, simulator], texts } of cells) {
    let n = 0;
    for (const text of texts) { const a = amount(text); if (a === null) unclear.push({ id, text }); else n += a; }
    // The title says "3 actual + 1 Noelle", so the fourth one is the simulator.
    const extra = simulator && n > 3 ? 1 : 0;
    if (n - extra) counts[id] = n - extra;
    if (extra) counts[simulator] = 1;
  }
  return { counts, unclear };
}

/** How many are new. What the student already has counts first, so the same file never adds anything twice. */
export const toAdd = (item: { required: number; entries: unknown[] }, n: unknown) => Math.max(0, Math.min(Math.floor(Number(n)) || 0, item.required) - item.entries.length);
