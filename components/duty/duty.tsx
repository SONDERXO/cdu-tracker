'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AREAS, changes, headline, longDay, month, nextDuty, same, shift, SHIFTS, withShift, type Area, type Duty, type Need, type Plan, type Shift } from '@/lib/duty';
import { useActions } from '@/components/shared/actions';
import { useSave } from '@/components/shared/hooks';
import { Icon, type IconName } from '@/components/shared/icon';
import { Problem } from '@/components/shared/tasks';
import cases from '@/components/cases/cases.module.css';
import css from './duty.module.css';

const CODES = Object.keys(AREAS) as Area[];
const TIMES = Object.keys(SHIFTS) as Shift[];
const SHOWN = 3;
const ICONS: Record<Shift, IconName> = { Morning: 'morning', Afternoon: 'today', Night: 'night' };

/** The calendar and the chosen duty. While planning, a tap on a day puts the chosen area, hospital and shift there, and a second tap takes it away. With `onPlan` the words on top are left to the tour, which hears when planning starts and ends. */
export function DutyPlan({ plan, need, hospitals, today, onPlan }: { plan: Plan; need: Record<Area, Need[]>; hospitals: string[]; today: string; onPlan?: (planning: boolean) => void }) {
  const { saving, error, save } = useSave();
  const { saveDuties } = useActions();
  const [draft, setDraft] = useState<Plan | null>(null);
  const [duty, setDuty] = useState<Duty>({ area: 'OR', shift: null, hospital: null });
  const [others, setOthers] = useState(false); // a hospital that is not on the list
  const typed = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<string>();
  const [planned, setPlanned] = useState(false); // after planning, the keyboard goes back to the button that started it
  const next = nextDuty(plan, today);
  const [shown, setShown] = useState((next ?? today).slice(0, 7));

  const { name, blanks, days } = month(shown);
  const now = draft ?? plan, chosen = picked && plan[picked] ? picked : next;
  const { set, drop } = changes(plan, now), changed = set.length + drop.length;
  const tap = (day: string) => {
    if (!draft) return setPicked(day);
    if (typed.current?.reportValidity() === false) return; // "Others" still needs its name
    const { [day]: old, ...rest } = draft;
    setDraft(same(old, duty) ? rest : { ...rest, [day]: duty });
  };
  const plans = () => { setDraft(plan); setPlanned(true); };
  const start = <button type="button" autoFocus={planned} className={`btn ${next ? 'outline' : 'white'}`} onClick={plans}><Icon name="plus" size={18} weight={2.8} />Add duty dates</button>;
  const used = days.flatMap((day) => plan[day] ?? []);
  const planning = !!draft;
  useEffect(() => { onPlan?.(planning); }, [planning]);

  const calendar = (
    <section className={`tile ${css.cal}`}>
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
              aria-label={`${longDay(day)}${at ? `, ${withShift(AREAS[at.area].name, at.shift)}${at.hospital ? `, ${at.hospital}` : ''}` : ''}`} aria-current={day === today ? 'date' : undefined} aria-pressed={draft ? !!at : at ? day === chosen : undefined}
              className={`${css.day} ${past ? css.past : ''} ${at ? css.on : ''} ${!draft && at && day === chosen ? css.chosen : ''}`} style={i ? undefined : { gridColumnStart: blanks + 1 }}>
              {Number(day.slice(8))}{at && <small>{at.area}{at.shift && <Icon name={ICONS[at.shift]} size={17} weight={2.4} />}</small>}
            </button>
          );
        })}
      </div>
      {draft ? (
        <div className={css.save}>
          <p aria-live="polite">{changed ? `${changed} day${changed > 1 ? 's' : ''} changed` : 'Nothing changed yet'}</p>
          <button type="button" className="btn outline" disabled={saving} onClick={() => setDraft(null)}>Cancel</button>
          <button type="button" className="btn solid" disabled={saving || !changed} onClick={() => save(() => saveDuties(set, drop), () => { setDraft(null); setPicked(undefined); })}>{saving ? 'Saving…' : 'Save my dates'}</button>
          <Problem text={error} />
        </div>
      ) : used.length > 0 && (
        <ul aria-label="What the marks mean" className={css.key}>
          {CODES.filter((a) => used.some((d) => d.area === a)).map((a) => <li key={a}><strong>{a}</strong>{AREAS[a].name}</li>)}
          {TIMES.filter((s) => used.some((d) => d.shift === s)).map((s) => <li key={s}><strong><Icon name={ICONS[s]} size={18} weight={2.4} /></strong>{SHIFTS[s].name} shift</li>)}
        </ul>
      )}
    </section>
  );

  return (
    <>
      {!onPlan && (
        <div className={cases.head}>
          <h1>{draft ? 'Which days?' : next ? `${headline(plan[next].area, next, today)}.` : 'No duty planned.'}</h1>
          {!draft && next && start}
        </div>
      )}
      {!onPlan && draft && <p className="lead">Pick the place, the hospital and the shift, then tap your days. Tap again to remove&nbsp;one.</p>}
      {draft ? (
        <div className={`${css.plan} ${css.adding}`}>
          <section className={css.info}>
            <fieldset className={css.areas}>
              <legend>Where</legend>
              {CODES.map((a) => (
                <label key={a}><input type="radio" name="area" autoFocus={a === duty.area} checked={a === duty.area} onChange={() => setDuty({ ...duty, area: a })} /><strong>{AREAS[a].name}</strong><span>{a}</span></label>
              ))}
            </fieldset>
            <div className={css.hospital}>
              <label>Hospital (optional)
                <select value={others ? 'Others' : duty.hospital ?? ''} onChange={(e) => { const v = e.target.value; setOthers(v === 'Others'); setDuty({ ...duty, hospital: v === 'Others' ? null : v || null }); }}>
                  <option value="">Pick one</option>
                  {hospitals.map((h) => <option key={h}>{h}</option>)}
                  <option>Others</option>
                </select>
              </label>
              {others && <label>Name of the hospital<input ref={typed} required maxLength={120} autoComplete="off" value={duty.hospital ?? ''} onChange={(e) => setDuty({ ...duty, hospital: e.target.value || null })} /></label>}
            </div>
            <fieldset className={css.shifts}>
              <legend>When</legend>
              <div>
                {[null, ...TIMES].map((s) => (
                  <label key={s}><input type="radio" name="shift" checked={s === duty.shift} onChange={() => setDuty({ ...duty, shift: s })} /><Icon name={s ? ICONS[s] : 'clock'} size={24} />{s ? SHIFTS[s].name : 'Any'}<span className="hidden"> shift</span></label>
                ))}
              </div>
            </fieldset>
          </section>
          {calendar}
        </div>
      ) : chosen ? (
        <div className={css.plan}>
          {calendar}
          <section className={css.info}><Info day={chosen} duty={plan[chosen]} need={need[plan[chosen].area]} onAdd={() => { setDuty(plan[chosen]); setOthers(false); plans(); }} /></section>
        </div>
      ) : (
        // The panel stands where it is while planning, so nothing jumps. On a phone its button shows without scrolling.
        <div className={`${css.plan} ${css.adding}`}>
          <section className={css.info}>
            <h2>Add your duty&nbsp;dates</h2>
            <p>Then you see what you still need from each place, and which notebook to&nbsp;bring.</p>
            <div className={css.act}>{start}</div>
          </section>
          {calendar}
        </div>
      )}
    </>
  );
}

/** The chosen day. `onAdd` starts planning with the same place and shift, so only the hospital is left to pick. */
function Info({ day, duty: { area, shift, hospital }, need, onAdd }: { day: string; duty: Duty; need: Need[]; onAdd: () => void }) {
  const { name, course, code, bring } = AREAS[area], more = need.length - SHOWN;
  return (
    <>
      <div aria-live="polite"><h2>{longDay(day)}</h2><p>{name}<br />{course} course</p>{hospital && <p className={css.when}><Icon name="place" weight={2.4} />{hospital}</p>}{shift && <p className={css.when}><Icon name={ICONS[shift]} weight={2.4} />{SHIFTS[shift].name} shift, {SHIFTS[shift].hours}</p>}</div>
      {!hospital && <button type="button" className={css.missing} onClick={onAdd}><Icon name="plus" weight={2.8} />Add the hospital</button>}
      <p className={css.still}>{need.length ? 'Still needed' : AREAS[area].ids.length ? 'You have everything from here. Nice\u00a0work.' : 'The requirements of this course are not on the site\u00a0yet.'}</p>
      <ul>
        {need.slice(0, SHOWN).map((n) => <li key={n.id}><Link href={`/cases/${n.id}`}><strong>{n.n}</strong>{n.name}</Link></li>)}
      </ul>
      {more > 0 && <Link href={`/cases?course=${code}`} className={css.more}>And {more} more</Link>}
      <p className={css.bring}>{bring}</p>
    </>
  );
}
