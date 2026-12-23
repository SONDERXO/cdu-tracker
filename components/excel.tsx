'use client';

import Link from 'next/link';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { importCases, undoImport } from '@/app/actions';
import { findRows, readCounts, readRows, sameName, toAdd, type Row } from '@/lib/tracker';
import { readSheets } from '@/lib/xlsx';
import { useFocusOnChange, useSave } from './hooks';
import { Icon } from './icon';
import { Problem } from './tasks';
import cases from './cases.module.css';
import css from './excel.module.css';

type Item = { id: string; name: string; track: string; required: number; entries: string[] };
type Line = { key: string; item: Item; add: number; text: string; sure: boolean };

const SAFE = [
  ['Use your own phone or laptop', 'Not a shared computer. The file has the names of your whole class in\u00a0it.'],
  ['Download a copy', 'In Google Sheets: File, Download, Microsoft Excel. In Excel: File, Save a Copy. The class file itself stays as it\u00a0is.'],
  ['Choose the copy here', 'It is read on your device and never uploaded. Only your own counts are\u00a0saved.'],
  ['Check that it is your row', 'You see the name and every count before anything is\u00a0saved.'],
  ['Delete the copy after', 'Empty the trash too, and do not send the file to\u00a0anyone.'],
];

/** Copies one row of the College's Excel tracker. The file and its names never leave the browser: only counts go to `importCases`. */
export function ExcelImport({ me, items }: { me: string; items: Item[] }) {
  const { saving, error, save } = useSave();
  const [rows, setRows] = useState<Row[]>([]);
  const [row, setRow] = useState<Row | null>(null);
  const [found, setFound] = useState<Row[] | null>(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [added, setAdded] = useState<number | null>(null);
  const step = added !== null ? 'done' : row ? 'check' : rows.length ? 'find' : 'choose';
  const box = useFocusOnChange<HTMLDivElement>(added === 0 ? 'undone' : step);

  const choose = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    if (!file) return;
    setReading(true);
    setProblem(null);
    try {
      const all = file.size < 20_000_000 ? readRows(await readSheets(await file.arrayBuffer())) : [], mine = findRows(all, me);
      setRows(all);
      setRow(mine.length === 1 ? mine[0] : null);
      if (!all.length) setProblem('No students in this file. Pick the class tracker, with a row for each student.');
    } catch {
      setProblem('This file did not open. Pick one that ends in .xlsx and has no password.');
    }
    setReading(false);
    target.value = ''; // so the same file can be picked again
  };
  const find = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const list = findRows(rows, String(new FormData(e.currentTarget).get('name')));
    setFound(list);
    setProblem(list.length ? null : 'Nobody by that name. Type a first and a last name, the way they are in the file.');
  };
  const pick = (r: Row | null) => { setRow(r); setFlipped([]); setFound(null); setProblem(null); };

  if (step === 'choose') return (
    <div ref={box}>
      <h1>Bring in your Excel&nbsp;file.</h1>
      <p className="lead">Copy what you already have, so you do not type it all&nbsp;again.</p>
      <div className={cases.prc}>
        <section className={`${cases.next} ${cases.now} ${css.tall}`}>
          <div><h2>Choose your&nbsp;file</h2><p>The class tracker, ending in&nbsp;.xlsx. Read the steps&nbsp;first.</p></div>
          <div>
            <label className={`btn white ${css.file}`}>
              <input type="file" className="hidden" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={reading} onChange={choose} />
              {reading ? 'Reading…' : 'Choose file'}
            </label>
            <Problem text={problem} />
          </div>
        </section>
        <section>
          <h2>How to do it&nbsp;safely</h2>
          <ol className={css.steps}>{SAFE.map(([title, text]) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}</ol>
        </section>
      </div>
    </div>
  );

  if (step === 'find') return (
    <div ref={box}>
      <h1>Find your&nbsp;row.</h1>
      <p className="lead">Only bring in your own. Type your name the way it is in the&nbsp;file.</p>
      <form className={css.find} onSubmit={find}>
        <label htmlFor="name">First and last name</label>
        <input id="name" name="name" required autoComplete="off" defaultValue={me} aria-describedby={problem ? 'find-problem' : undefined} aria-invalid={!!problem} />
        <button className="btn solid">Find it</button>
        <button type="button" className="btn outline" onClick={() => { setRows([]); pick(null); }}>Another file</button>
        <Problem id="find-problem" text={problem} />
      </form>
      <ul className={css.lines} aria-label="Rows that fit">
        {found?.map((r) => <li key={r.sheet + r.name}><span><strong>{r.name}</strong><small>{r.sheet}</small></span><button type="button" className="btn outline" onClick={() => pick(r)}>This is me</button></li>)}
      </ul>
    </div>
  );

  if (step === 'done') return (
    <div ref={box}>
      <h1 role="status">{added ? <>{added}&nbsp;added.</> : <>Taken out&nbsp;again.</>}</h1>
      <p className="lead">{added ? <>They count now. Add the dates and hospitals when you have&nbsp;time.</> : <>Your tracker is as it was&nbsp;before.</>}</p>
      <div className={cases.under}>
        <Link href="/cases" className="btn solid">See my cases</Link>
        {added ? <button type="button" className="btn outline" disabled={saving} onClick={() => save(undoImport, () => setAdded(0))}>{saving ? 'Saving…' : 'Undo'}</button>
          : <button type="button" className="btn outline" onClick={() => { setRows([]); pick(null); setAdded(null); }}>Choose a file</button>}
        <Problem text={error} />
      </div>
      <p className={css.note}>Now delete the Excel copy from your downloads, and empty the&nbsp;trash.</p>
    </div>
  );

  const { lines, here, missing } = compare(items, row!);
  const picked = lines.filter((l) => l.sure !== flipped.includes(l.key)), n = picked.reduce((sum, l) => sum + l.add, 0);
  const counts: Record<string, number> = {};
  for (const { item, add } of picked) counts[item.id] = (counts[item.id] ?? item.entries.length) + add;
  const mine = sameName(me, row!.name);
  return (
    <div ref={box}>
      <h1 aria-live="polite">{lines.length ? <>{n}&nbsp;to&nbsp;add.</> : <>Nothing new to&nbsp;add.</>}</h1>
      <p className="lead">This is the row of {row!.name}, in {row!.sheet}. <button type="button" className={css.link} onClick={() => pick(null)}>Not you?</button></p>
      {!mine && <p className={css.warn}>Your account has another name: {me}. Only bring in your own&nbsp;row.</p>}
      <div className={cases.prc}>
        <section className={`${cases.next} ${cases.now} ${css.tall}`}>
          <p className={cases.big}><strong>{n}</strong><span>new from<br />your file</span></p>
          {lines.length ? (
            <>
              <div className={css.low}><h2>Check the list&nbsp;first</h2><p>Untick what is not right. The rest counts right&nbsp;away.</p></div>
              <div>
                <button type="button" className={`btn white ${css.wide}`} disabled={saving || !n} onClick={() => save(() => importCases(counts), () => setAdded(n))}>{saving ? 'Saving…' : n ? `Add ${n === 1 ? 'it' : `these ${n}`}` : 'Nothing ticked'}</button>
                <Problem text={error} />
              </div>
            </>
          ) : <><div className={css.low}><h2>You are up to&nbsp;date</h2><p>Everything in the file is here&nbsp;already.</p></div><Link href="/cases" className="btn white">See my cases</Link></>}
        </section>
        <div>
          {(['PRC', 'COLLEGE'] as const).map((track) => {
            const some = lines.filter((l) => l.item.track === track);
            return some.length > 0 && (
              <section key={track} className={cases.room}>
                <h2>{track === 'PRC' ? 'PRC' : 'College'}</h2>
                <ul className={`${cases.topics} ${css.list}`}>
                  {some.map((l) => (
                    <li key={l.key}><label>
                      <input type="checkbox" checked={picked.includes(l)} onChange={() => setFlipped((f) => (f.includes(l.key) ? f.filter((k) => k !== l.key) : [...f, l.key]))} />
                      <span className={cases.box}><Icon name="check" size={20} weight={3.2} /></span>
                      <span>{l.item.name}<small>{l.text}</small></span><b>+{l.add}</b>
                    </label></li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className={css.note}>{here > 0 && <>{here} other {here === 1 ? 'requirement is' : 'requirements are'} up to date already. </>}Nothing you logged is changed or&nbsp;deleted.</p>
          {missing.length > 0 && <p className={css.note}>Not in the Excel file, so mark {missing.length > 1 ? 'these' : 'this'} yourself: {missing.join(', ')}.</p>}
        </div>
      </div>
    </div>
  );
}

/** What the row has and the site does not. A cell that only a person can read becomes a line of its own, not ticked. */
function compare(items: Item[], row: Row) {
  const { counts, unclear } = readCounts(row), lines: Line[] = [];
  let here = 0;
  for (const item of items) {
    const total = counts[item.id] ?? 0, add = toAdd(item, total), have = item.entries.length;
    if (add) lines.push({ key: item.id, item, add, sure: true, text: total >= 50 ? 'Complete in Excel' : `${total} in Excel, ${have || 'none'} here${total > item.required ? `, ${item.required} needed` : ''}` });
    else if (total) here++;
    const odd = unclear.filter((u) => u.id === item.id).map((u) => u.text);
    if (odd.length && have + add < item.required) lines.push({ key: `${item.id}?`, item, add: 1, sure: false, text: `Excel says “${odd.join(', ')}”. Tick it if ${item.required > 1 ? 'one' : 'it'} is done.` });
  }
  const inFile = new Set(row.cells.flatMap((c) => c.ids));
  return { lines, here, missing: items.filter((i) => !inFile.has(i.id) && i.entries.length < i.required).map((i) => i.name) };
}
