'use client';

import Link from 'next/link';
import { useState } from 'react';
import { saveDuties } from '@/app/actions';
import { AREAS, changes, headline, longDay, month, nextDuty, same, shift, SHIFTS, withShift, type Area, type Duty, type Need, type Plan } from '@/lib/duty';
import { useSave } from './hooks';
import { Icon } from './icon';
import { Problem } from './tasks';
import cases from './cases.module.css';
import css from './duty.module.css';
import log from './log.module.css';

const CODES = Object.keys(AREAS) as Area[];
const SHOWN = 3;

/** The calendar and the chosen duty. While planning, a tap on a day puts the chosen area and shift there, and a second tap takes it away. */
export function DutyPlan({ plan, need, today }: { plan: Plan; need: Record<Area, Need[]>; today: string }) {
  const { saving, error, save } = useSave();
  const [draft, setDraft] = useState<Plan | null>(null);
  const [duty, setDuty] = useState<Duty>({ area: 'OR', shift: null });
  const [picked, setPicked] = useState<string>();
  const next = nextDuty(plan, today);
  const [shown, setShown] = useState((next ?? today).slice(0, 7));

  const { name, blanks, days } = month(shown);
  const now = draft ?? plan, chosen = picked && plan[picked] ? picked : next;
  const { set, drop } = changes(plan, now), changed = set.length + drop.length;
  const tap = (day: string) => {
    if (!draft) return setPicked(day);
    const { [day]: old, ...rest } = draft;
    setDraft(same(old, duty) ? rest : { ...rest, [day]: duty });
  };
  const start = <button type="button" className={`btn ${next ? 'outline' : 'white'}`} onClick={() => setDraft(plan)}><Icon name="plus" size={18} weight={2.8} />Add duty dates</button>;

  return (
    <>
      <div className={cases.head}>
        <h1>{draft ? 'Which days?' : next ? `${headline(plan[next].area, next, today)}.` : 'No duty planned.'}</h1>
        {!draft && next && start}
      </div>
      {draft && <p className="lead">Pick where and when, then tap your days. Tap again to remove&nbsp;one.</p>}
      <div className={css.plan}>
        <section className={`tile ${css.cal}`}>
          {draft && (
            <>
              <fieldset className={css.areas}>
                <legend className="hidden">Where</legend>
                {CODES.map((a) => (
                  <label key={a}><input type="radio" name="area" checked={a === duty.area} onChange={() => setDuty({ ...duty, area: a })} /><strong>{a}</strong>{AREAS[a].name}</label>
                ))}
              </fieldset>
              <fieldset className={css.shifts}>
                <legend className="hidden">Shift</legend>
                <span className={log.kinds} style={{ maxWidth: 'none' }}>
                  {[null, ...SHIFTS].map((s) => <label key={s}><input type="radio" name="shift" checked={s === duty.shift} onChange={() => setDuty({ ...duty, shift: s })} />{s ?? 'Any'}<span className="hidden"> shift</span></label>)}
                </span>
              </fieldset>
            </>
          )}
          <div className={css.top}>
            <h2 aria-live="polite">{name}</h2>
            <button type="button" aria-label="Previous month" onClick={() => setShown(shift(shown, -1))}><Icon name="back" weight={2.6} /></button>
            <button type="button" aria-label="Next month" onClick={() => setShown(shift(shown, 1))}><Icon name="next" weight={2.6} /></button>
          </div>
          <div aria-hidden="true" className={css.week}>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d}>{d}</span>)}</div>
          <div className={css.days}>
            {days.map((day, i) => {
              const at = now[day], past = day < today;
              return (
                <button key={day} type="button" disabled={past || (!draft && !at)} onClick={() => tap(day)}
                  aria-label={`${longDay(day)}${at ? `, ${withShift(AREAS[at.area].name, at.shift)}` : ''}`} aria-current={day === today ? 'date' : undefined} aria-pressed={draft ? !!at : at ? day === chosen : undefined}
                  className={`${css.day} ${past ? css.past : ''} ${at ? css.on : ''} ${!draft && at && day === chosen ? css.chosen : ''}`} style={i ? undefined : { gridColumnStart: blanks + 1 }}>
                  <span>{Number(day.slice(8))}{at?.shift && <small> {at.shift[0]}</small>}</span>{at && <small>{at.area}</small>}
                </button>
              );
            })}
          </div>
          {!draft && <ul aria-label="Short names" className={css.key}>{CODES.map((a) => <li key={a}><strong>{a}</strong>{AREAS[a].name}</li>)}<li className={css.wide}>M is morning, A is afternoon, N is&nbsp;night.</li></ul>}
        </section>

        <section className={css.info}>
          {draft ? (
            <>
              <h2 aria-live="polite">{changed ? `${changed} day${changed > 1 ? 's' : ''} changed` : 'Nothing changed yet'}</h2>
              <p>Plan a whole rotation at once. You can switch the place, the shift and the month before you&nbsp;save.</p>
              <div className={css.act}>
                <button type="button" className="btn white" disabled={saving || !changed} onClick={() => save(() => saveDuties(set, drop), () => { setDraft(null); setPicked(undefined); })}>{saving ? 'Saving…' : 'Save my dates'}</button>
                <button type="button" className="btn ghost" disabled={saving} onClick={() => setDraft(null)}>Cancel</button>
                <Problem text={error} />
              </div>
            </>
          ) : chosen ? <Info day={chosen} duty={plan[chosen]} need={need[plan[chosen].area]} /> : (
            <>
              <h2>Add your duty&nbsp;dates</h2>
              <p>Then you see what you still need from each place, and which notebook to&nbsp;bring.</p>
              <div className={css.act}>{start}</div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

function Info({ day, duty: { area, shift }, need }: { day: string; duty: Duty; need: Need[] }) {
  const { name, course, code, bring } = AREAS[area], more = need.length - SHOWN;
  return (
    <>
      <div aria-live="polite"><h2>{longDay(day)}</h2><p>{withShift(name, shift)}<br />{course} course</p></div>
      {need.length ? <p className={css.still}>Still needed</p> : <p className={css.still}>You have everything from here. Nice&nbsp;work.</p>}
      <ul>
        {need.slice(0, SHOWN).map((n) => <li key={n.id}><Link href={`/cases/${n.id}`}><strong>{n.n}</strong>{n.name}</Link></li>)}
      </ul>
      {more > 0 && <Link href={`/cases?course=${code}`} className={css.more}>And {more} more</Link>}
      <p className={css.bring}>{bring}</p>
    </>
  );
}
