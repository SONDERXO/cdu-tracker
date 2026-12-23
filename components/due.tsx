'use client';

import { setDue } from '@/app/actions';
import { dueLine } from '@/lib/due';
import { useSave } from './hooks';
import { Problem } from './tasks';
import css from './cases.module.css';

/** Saves as soon as the date is complete. An empty field takes the due date away. */
export function DueDate({ id, day = '', today }: { id: string; day?: string; today: string }) {
  const { saving, error, save } = useSave();
  return (
    <div className={css.due}>
      <label>Due date
        {/* The lowest date keeps a half-typed year such as 0020 from being saved. */}
        <input type="date" min="2000-01-01" defaultValue={day} onChange={(e) => { const { value, validity } = e.target; if (validity.valid) save(() => setDue(id, value)); }} />
      </label>
      <p role="status">{saving ? 'Saving…' : day ? dueLine(day, today) : 'Set one, and Today reminds you two weeks\u00a0before.'}</p>
      <Problem text={error} />
    </div>
  );
}
