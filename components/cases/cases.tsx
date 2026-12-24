import Link from 'next/link';
import type { Item } from '@/lib/cases';
import { needsDetails, stateOf, type Entry, type State } from '@/lib/progress';
import { shortDate } from '@/lib/time';
import { Icon, type IconName } from '@/components/shared/icon';
import css from './cases.module.css';

const LOOK: Record<State, { word: string; icon: IconName; style: string }> = {
  verified: { word: 'Verified', icon: 'check', style: css.logged },
  logged: { word: 'Logged', icon: 'check', style: css.logged },
  unsigned: { word: 'Unsigned', icon: 'pen', style: css.now },
  returned: { word: 'Fix it', icon: 'pen', style: css.now },
  draft: { word: 'Not finished', icon: 'pen', style: css.now },
};

export const Back = ({ href, children }: { href: string; children: string }) => (
  <Link href={href} className={css.back}><Icon name="back" size={20} weight={2.6} />{children}</Link>
);

/** The College and PRC switch. */
export function Switch({ on, prc, college }: { on: 'PRC' | 'College'; prc: number; college: number }) {
  return (
    <nav aria-label="Requirement type" className={css.seg}>
      <Link href="/cases" aria-current={on === 'College' ? 'page' : undefined}>College <span>{college}%</span></Link>
      <Link href="/cases/prc" aria-current={on === 'PRC' ? 'page' : undefined}>PRC <span>{prc}%</span></Link>
    </nav>
  );
}

function Block({ entry, item }: { entry: Entry; item: Item }) {
  if (needsDetails(entry, item)) return (
    <Link href={`/case/${entry.id}/edit`} className={`${css.block} ${css.carried}`}>
      <Icon name="check" size={24} weight={2.6} />
      <span><span className="hidden">{item.name}, </span><strong>Done</strong>Add details</span>
    </Link>
  );
  const { word, icon, style } = LOOK[stateOf(entry, item)];
  const title = entry.fields.caseLoadType ?? (entry.occurred_at ? shortDate(Date.parse(entry.occurred_at)) : 'Done');
  return (
    <Link href={`/case/${entry.id}`} className={`${css.block} ${style}`}>
      <Icon name={icon} size={24} weight={2.6} />
      <span><span className="hidden">{item.name}, </span><strong>{title}</strong>{word}</span>
    </Link>
  );
}

/** A block for each entry, then the one to log next. What comes after that is only an outline, so there is one clear place to press. */
export function Blocks({ item, className }: { item: Item; className: string }) {
  const empty = Math.max(item.required - item.entries.length, item.done < item.required ? 1 : 0);
  return (
    <ul className={className}>
      {item.entries.map((e) => <li key={e.id}><Block entry={e} item={item} /></li>)}
      {empty > 0 && <li><Link href={`/log?for=${item.id}`} className={css.block}><Icon name="plus" size={24} weight={2.8} /><strong>Log it<span className="hidden">: {item.name}</span></strong></Link></li>}
      {Array.from({ length: Math.max(0, empty - 1) }, (_, i) => <li key={i} aria-hidden="true" className={css.later} />)}
    </ul>
  );
}
