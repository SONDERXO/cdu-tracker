'use client';

import { useState, type ReactNode } from 'react';
import { chooseSection, practice, signIn, signOut } from '@/app/actions';
import { useSave } from './hooks';
import { Icon, Stallion } from './icon';
import css from './front.module.css';

export function Front({ children }: { children: ReactNode }) {
  return (
    <div className={css.front}>
      <Stallion className={css.giant} />
      <p className={css.name}>CDU Case Tracker</p>
      <main id="main" tabIndex={-1} className={css.words}>{children}</main>
    </div>
  );
}

const G = (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 48 48">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** `local` shows the practice students, which exist on this computer only. */
export function SignIn({ failed, local }: { failed: boolean; local: boolean }) {
  const { saving, error, save } = useSave();
  const problem = error ?? (failed ? 'That did not work. Sign in again.' : null);
  return (
    <>
      <h1 className={css.huge}>Know what’s&nbsp;left.</h1>
      <p className="lead">Log your hospital cases and see how far you&nbsp;are.</p>
      <div className={css.act}>
        <button type="button" className={`btn white ${css.google}`} disabled={saving} onClick={() => save(signIn)}>{G}{saving ? 'Opening…' : 'Sign in with Google'}</button>
        {local && (
          <div className={css.practice}>
            <p>Practice, on this computer&nbsp;only:</p>
            <button type="button" className="btn ghost" disabled={saving} onClick={() => save(() => practice('00000001@cdu.edu.ph'))}>Mika, with cases</button>{' '}
            <button type="button" className="btn ghost" disabled={saving} onClick={() => save(() => practice('00000002@cdu.edu.ph'))}>Nina, first visit</button>
          </div>
        )}
      </div>
      {problem && <p role="alert" className={css.problem}>{problem}</p>}
      <p className={css.note}>Use your school account. It&nbsp;ends&nbsp;in&nbsp;@cdu.edu.ph.</p>
    </>
  );
}

export function NotStudent() {
  const { saving, save } = useSave();
  return (
    <>
      <h1>Students only, for&nbsp;now.</h1>
      <p className="lead">This account is not a student account. Sign in with the one that starts with your 8&#8209;digit&nbsp;number.</p>
      <div className={css.act}>
        <button type="button" className="btn white" disabled={saving} onClick={() => save(async () => { await signOut(); return null; })}>Use another account</button>
      </div>
    </>
  );
}

export function PickSection({ sections }: { sections: { id: string; name: string; year_level: number }[] }) {
  const { saving, error, save } = useSave();
  const [year, setYear] = useState<number>();
  const [id, setId] = useState<string>();
  const picked = sections.find((s) => s.id === id);
  const check = <Icon name="check" size={20} weight={3} />;
  return (
    <form className={css.pick} onSubmit={(e) => { e.preventDefault(); if (id) save(() => chooseSection(id)); }}>
      <fieldset>
        <legend>Year</legend>
        <div className={`${css.keys} ${css.years}`}>
          {[...new Set(sections.map((s) => s.year_level))].map((y) => (
            <label key={y}><input type="radio" name="year" required checked={y === year} onChange={() => { setYear(y); setId(undefined); }} />{check}{y}</label>
          ))}
        </div>
      </fieldset>
      {year && (
        <fieldset>
          <legend>Section</legend>
          <div className={css.keys}>
            {sections.filter((s) => s.year_level === year).map((s) => (
              <label key={s.id}><input type="radio" name="section" required checked={s.id === id} onChange={() => setId(s.id)} />{check}{s.name}</label>
            ))}
          </div>
        </fieldset>
      )}
      <button className="btn solid" disabled={saving || !picked}>{saving ? 'Saving…' : picked ? `Start in ${year}-${picked.name}` : year ? 'Pick your section' : 'Pick your year'}</button>
      {error && <p role="alert" className={css.problem}>{error}</p>}
    </form>
  );
}
