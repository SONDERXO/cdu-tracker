'use client';

import { useState } from 'react';
import { setDue } from '@/app/actions';
import { dueLine } from '@/lib/due';
import { useSave } from '@/components/shared/hooks';
import { Problem } from '@/components/shared/tasks';
import css from './cases.module.css';

/** Saves as soon as the date is complete. An empty field takes the due date away. */
export function DueDate({ id, day = '', today }: { id: string; day?: string; today: string }) {
  const { saving, error, save } = useSave();
  const [past, setPast] = useState(false);
  return (
    <div className={css.due}>
      <label>Due date
        {/* The lowest date also keeps a half-typed year such as 0020 from being saved. Only a finished date can be too early, so that waits for the blur. */}
        <input type="date" min={today} defaultValue={day} onBlur={({ target: { value, validity } }) => setPast(validity.rangeUnderflow && value !== day)}
          onChange={(e) => { const { value, validity } = e.target; setPast(false); if (validity.valid) save(() => setDue(id, value)); }} />
      </label>
      <p role="status">{saving ? 'Saving…' : day ? dueLine(day, today) : 'Set one, and Today reminds you two weeks\u00a0before.'}</p>
      <Problem text={past ? 'Not saved. That day is over. Pick today or\u00a0later.' : error} />
    </div>
  );
}
