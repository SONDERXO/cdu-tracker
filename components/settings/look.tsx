'use client';

import { useOptimistic } from 'react';
import { setLook } from '@/app/actions';
import type { Color } from '@/lib/cases';
import { useSave } from '@/components/shared/hooks';
import { Icon } from '@/components/shared/icon';
import { Problem } from '@/components/shared/tasks';
import css from './look.module.css';

const COLORS: [Color, string][] = [['blue', '#1A5AE0'], ['teal', '#0B7A75'], ['green', '#1F7A3D'], ['berry', '#B0235F'], ['rust', '#B4470F'], ['slate', '#3B4A63']];
type Look = { color: Color; dark: boolean };

/** Changes the page at once, saves it, and changes it back when saving fails. */
export function LookPicker({ color, dark }: Look) {
  const { error, save } = useSave();
  const [now, show] = useOptimistic<Look>({ color, dark });
  const wear = (look: Look) => {
    const { dataset } = document.querySelector<HTMLElement>('[data-color]')!;
    dataset.color = look.color;
    dataset.dark = String(look.dark);
  };
  const pick = (look: Look) => {
    wear(look);
    save(async () => {
      show(look);
      const problem = await setLook(look.color, look.dark).catch(() => 'Not saved. Check your connection, then try again.');
      if (problem) wear({ color, dark });
      return problem;
    });
  };
  return (
    <section className={`tile ${css.pad}`}>
      <h2>Color</h2>
      <fieldset className={css.colors}>
        <legend className="hidden">Color</legend>
        {COLORS.map(([id, hex]) => (
          <label key={id}>
            <input type="radio" name="color" checked={id === now.color} onChange={() => pick({ ...now, color: id })} />
            <span style={{ background: hex }}><Icon name="check" size={30} weight={3} /></span>{id[0].toUpperCase() + id.slice(1)}
          </label>
        ))}
      </fieldset>
      <fieldset className={css.modes}>
        <legend className="hidden">Light or dark</legend>
        {[false, true].map((d) => <label key={String(d)}><input type="radio" name="mode" checked={d === now.dark} onChange={() => pick({ ...now, dark: d })} />{d ? 'Dark' : 'Light'}</label>)}
      </fieldset>
      <Problem text={error} />
    </section>
  );
}
