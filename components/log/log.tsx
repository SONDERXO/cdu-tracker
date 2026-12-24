'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import type { Field, Item } from '@/lib/cases';
import { needsSignature, type Entry } from '@/lib/progress';
import { clock, dayOf, instant, timeLeft, timeOf } from '@/lib/time';
import { useActions } from '@/components/shared/actions';
import { useNow, useSave } from '@/components/shared/hooks';
import { Icon } from '@/components/shared/icon';
import { Problem } from '@/components/shared/tasks';
import css from './log.module.css';

const SHORT: Record<string, string> = { 'Normal spontaneous vaginal delivery': 'Vaginal', 'Cesarean section': 'Cesarean' };
const wide = `${css.row} ${css.wide}`;
/** Rarely filled in on the spot, so they start folded away. */
const folded = (key: string) => /Initial|Number$|^postOp|^interruption|^who/.test(key);

/** What was done, then where, then who. */
const place = (f: Field) => (f.required ? 0 : f.key === 'agency' ? 2 : /urse|eacher|supervisor/.test(f.key) ? 3 : 1);

type Props = { items: Item[]; fields: Field[]; now: number; last: Record<string, string[]>; top?: string[]; start?: string; entry?: Entry; when?: number; onSaved?: () => void };

/** Logs a new case, or changes `entry`. `last` holds what the student typed before, newest first. `top` are the choices shown first, the rest is under "Something else". The tour fills in `when` it happened, and has its own `onSaved`. */
export function CaseForm({ items, fields, now, last, top = [], start, entry, when = entry?.occurred_at ? Date.parse(entry.occurred_at) : undefined, onSaved }: Props) {
  const { saving, error, save } = useSave();
  const { saveCase } = useActions();
  const router = useRouter();
  const time = useNow(now);
  const [id, setId] = useState(start ?? top[0] ?? items[0].id);
  const [day, setDay] = useState(when ? dayOf(when) : entry ? '' : dayOf(now));
  const [hour, setHour] = useState(when ? timeOf(when) : '');
  const [signed, setSigned] = useState(entry?.signed_at ? dayOf(Date.parse(entry.signed_at)) : '');
  const item = items.find((r) => r.id === id)!;
  const shown = top.flatMap((x) => items.filter((r) => r.id === x)), others = items.filter((r) => !top.includes(r.id)), other = !top.includes(id);
  const mine = fields.filter((f) => item.guidebook_fields.includes(f.key)).sort((a, b) => place(a) - place(b));
  const timed = fields.find((f) => f.key === item.date_field)?.type === 'datetime';
  const delivery = needsSignature(item), at = delivery && !signed && !entry?.carried ? instant(day, hour) : null;
  const more = mine.filter((f) => folded(f.key));
  const first = (f: Field) => entry?.fields[f.key] ?? (entry ? '' : last[f.key]?.[0] ?? '');

  return (
    <form className={entry ? css.edit : css.log} onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      save(() => saveCase(entry?.id ?? null, id, form), onSaved ?? (() => router.push(entry ? `/case/${entry.id}` : item.track === 'PRC' ? '/cases/prc' : `/cases/${id}`)));
    }}>
      {!entry && (
        <fieldset className={css.opts}>
          <legend className="hidden">What did you do?</legend>
          {shown.map((r) => <label key={r.id}><input type="radio" name="kind" checked={r.id === id} onChange={() => setId(r.id)} />{r.name}<Icon name="check" size={22} weight={3} /></label>)}
          {others.length > 0 && <label><input type="radio" name="kind" checked={other} onChange={() => setId(others[0].id)} />Something else<Icon name="check" size={22} weight={3} /></label>}
        </fieldset>
      )}
      <div>
        <section className={`tile ${css.form}`}>
          {!entry && other && (
            <label className={wide}><span>Which one</span><select value={id} onChange={(e) => setId(e.target.value)}>{others.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          )}
          {item.date_field && <label className={css.row}><span>Date</span><input type="date" name="day" required max={dayOf(time)} value={day} onChange={(e) => setDay(e.target.value)} /></label>}
          {timed && <label className={css.row}><span>Time</span><input type="time" name="time" required value={hour} onChange={(e) => setHour(e.target.value)} /></label>}
          {mine.filter((f) => !folded(f.key)).map((f) => <Row key={f.key} field={f} value={first(f)} before={last[f.key]} />)}
          {(more.length > 0 || delivery) && (
            <details className={css.more} open={!!entry}>
              <summary><Icon name="plus" size={18} weight={2.8} /><Icon name="minus" size={18} weight={2.8} />{delivery ? 'Already signed, or more details' : 'Add more details'}</summary>
              {delivery && (
                <>
                  <label className={css.row}><span>Day it was signed</span><input type="date" name="signedDay" max={dayOf(time)} value={signed} onChange={(e) => setSigned(e.target.value)} /></label>
                  <label className={css.row}><span>Time it was signed</span><input type="time" name="signedTime" required={!!signed} defaultValue={entry?.signed_at ? timeOf(Date.parse(entry.signed_at)) : ''} /></label>
                </>
              )}
              {more.map((f) => <Row key={f.key} field={f} value={entry?.fields[f.key] ?? ''} />)}
            </details>
          )}
        </section>
        {!entry && mine.some((f) => last[f.key]) && <p className={css.note}>Names and places come from your last&nbsp;case. Check&nbsp;them.</p>}
        {item.unit === 'caseLoad' && <p className={css.note}>Save it now and add the dates as you go. It counts once all four are&nbsp;in.</p>}
        <div className={css.save}>
          <button className="btn solid" disabled={saving}>{saving ? 'Saving…' : entry ? 'Save changes' : 'Save case'}</button>
          {at && <p>{advice(Date.parse(at), time)}</p>}
          <Problem text={error} />
        </div>
      </div>
    </form>
  );
}

function advice(at: number, now: number) {
  if (at > now) return 'That time is in the future. Check the date and\u00a0time.';
  const due = at + 86_400_000;
  return timeLeft(due, now).late ? 'The 24 hours are over. Save it anyway, then your teacher\u00a0decides.' : `Get it signed by ${clock(due, now)}.`;
}

function Row({ field: { key, label, type, required, options }, value, before = [] }: { field: Field; value: string; before?: string[] }) {
  const list = useId();
  const strange = type === 'selectOrOther' && !!value && !options?.includes(value);
  const [pick, setPick] = useState(strange ? 'Others' : value);
  const name = <span>{label}{!required && !folded(key) && ' (optional)'}</span>;

  if (type === 'select' && options!.length < 4) return (
    <fieldset className={wide}>
      <span aria-hidden="true">{label}{!required && ' (optional)'}</span><legend className="hidden">{label}</legend>
      <span className={css.kinds}>{options!.map((o) => <label key={o}><input type="radio" name={key} value={o} required={required} defaultChecked={o === value} />{SHORT[o] ?? o}</label>)}</span>
    </fieldset>
  );
  if (type === 'select' || type === 'selectOrOther') return (
    <>
      <label className={wide}>{name}
        <select name={key} required={required} value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Pick one</option>
          {options!.map((o) => <option key={o}>{o}</option>)}
          {type === 'selectOrOther' && <option>Others</option>}
        </select>
      </label>
      {pick === 'Others' && <label className={wide}><span>Name of the hospital</span><input name={`${key}-other`} required maxLength={120} defaultValue={strange ? value : ''} /></label>}
    </>
  );
  if (type === 'textarea') return <label className={wide}>{name}<textarea name={key} maxLength={1000} defaultValue={value} /></label>;
  if (type === 'boolean') return <label className={css.row}>{name}<input type="checkbox" name={key} value="Yes" defaultChecked={value === 'Yes'} /></label>;
  return (
    <label className={type === 'text' ? wide : css.row}>{name}
      <input name={key} required={required} defaultValue={value} type={type === 'datetime' ? 'datetime-local' : type} maxLength={120}
        {...(type === 'number' ? { min: 0, step: 'any', max: key.startsWith('score') ? 10 : undefined } : {})} list={before.length ? list : undefined} autoComplete="off" />
      {before.length > 0 && <datalist id={list}>{before.map((x) => <option key={x} value={x} />)}</datalist>}
    </label>
  );
}
