export type Requirement = {
  id: string; name: string; course_code: string; track: 'PRC' | 'COLLEGE'; required_count: number;
  unit: 'case' | 'activity' | 'simulation' | 'caseLoad' | 'document' | 'checklist';
  description: string; rules: string[]; suggested_examples: string[]; date_field: string | null; guidebook_fields: string[];
  checklist: string[]; document_contents: string[];
};
export type Entry = {
  id: string; requirement_id: string; student_id: string; status: 'draft' | 'submitted' | 'verified' | 'returned';
  occurred_at: string | null; signed_at: string | null; fields: Record<string, string>; review_comment: string | null; created_at: string;
  /** It came from the Excel tracker, so its date and details can be missing. */
  carried: boolean;
};
export type State = 'draft' | 'returned' | 'unsigned' | 'logged' | 'verified';

/** A delivery must be signed within 24 hours. */
export const needsSignature = (r: Pick<Requirement, 'date_field'>) => r.date_field === 'deliveryDateTime';

export function stateOf(e: Entry, r: Pick<Requirement, 'date_field'>): State {
  if (e.status !== 'submitted') return e.status;
  return needsSignature(r) && !e.signed_at && !e.carried ? 'unsigned' : 'logged';
}

/** A case from the Excel tracker that still misses its date or its details. */
export const needsDetails = (e: Entry, r: Pick<Requirement, 'date_field' | 'unit'>) =>
  e.carried && ((!!r.date_field && !e.occurred_at) || (r.unit === 'caseLoad' && !e.fields.caseLoadType));

/** How many entries count. Teachers do not use the site yet, so a logged entry counts. When they do, count only `verified` here. */
export function countDone(r: Pick<Requirement, 'date_field' | 'unit'>, entries: Entry[]) {
  const done = entries.filter((e) => ['logged', 'verified'].includes(stateOf(e, r)));
  // Two case loads of the same type count once. Those from Excel have no type yet, so each one counts.
  return r.unit === 'caseLoad' ? new Set(done.map((e) => e.fields.caseLoadType ?? e.id)).size : done.length;
}

/** The average share, as a whole percent. Rounds down, so 100 means done. The tiny extra makes three thirds a whole. */
export const percent = (rows: { done: number; required: number }[]) =>
  rows.length ? Math.floor((rows.reduce((sum, r) => sum + Math.min(r.done, r.required) / r.required, 0) / rows.length) * 100 + 1e-6) : 0;

/** How many cases or requirements are left. */
export const left = (r: { done: number; required: number }) => Math.max(0, r.required - r.done);

const HURRY: State[] = ['unsigned', 'returned', 'draft'];
/** What to do first: a case that waits for the student, the oldest signature on top. Otherwise the type that is closest to complete. Nothing when all is done. */
export function nextStep<T extends Requirement & { required: number; done: number; entries: Entry[] }>(items: T[]): { item: T; entry?: Entry; state?: State } | undefined {
  const waiting = items.flatMap((item) => item.entries.map((entry) => ({ item, entry, state: stateOf(entry, item) }))).filter((x) => HURRY.includes(x.state))
    .sort((a, b) => HURRY.indexOf(a.state) - HURRY.indexOf(b.state) || (a.entry.occurred_at ?? '9').localeCompare(b.entry.occurred_at ?? '9'));
  return waiting[0] ?? items.filter(left).sort((a, b) => left(a) - left(b)).map((item) => ({ item }))[0];
}

const REPEATED = ['agency', 'orNurseOnDuty', 'nurseOnDuty', 'drNurseOnDuty', 'registeredNurse', 'supervisor', 'clinicalTeacher'];
/** The hospitals, nurses and teachers of earlier cases, newest first. Patient details are never carried over. */
export function lastUsed(entries: Entry[]) {
  const used: Record<string, string[]> = {};
  for (const e of [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at)))
    for (const key of REPEATED) if (e.fields[key] && !used[key]?.includes(e.fields[key])) (used[key] ??= []).push(e.fields[key]);
  return used;
}
