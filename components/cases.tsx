import Link from 'next/link';
import type { Item } from '@/lib/cases';
import { stateOf, type Entry, type State } from '@/lib/progress';
import { shortDate } from '@/lib/time';
import { Icon, type IconName } from './icon';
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

/** The PRC and College switch. */
export function Switch({ on, prc, college }: { on: 'PRC' | 'College'; prc: number; college: number }) {
  return (
    <nav aria-label="Requirement type" className={css.seg}>
      <Link href="/cases" aria-current={on === 'PRC' ? 'page' : undefined}>PRC <span>{prc}%</span></Link>
      <Link href="/cases/college" aria-current={on === 'College' ? 'page' : undefined}>College <span>{college}%</span></Link>
    </nav>
  );
}

function Block({ entry, item }: { entry: Entry; item: Item }) {
  const { word, icon, style } = LOOK[stateOf(entry, item)];
  const title = entry.fields.caseLoadType ?? (entry.occurred_at ? shortDate(Date.parse(entry.occurred_at)) : 'Done');
  return (
    <Link href={`/case/${entry.id}`} className={`${css.block} ${style}`}>
      <Icon name={icon} size={24} weight={2.6} />
      <span><span className="hidden">{item.name}, </span><strong>{title}</strong>{word}</span>
    </Link>
  );
}

/** A block for each entry, then an empty one for each that is left. */
export function Blocks({ item, className, words = false }: { item: Item; className: string; words?: boolean }) {
  const empty = Math.max(item.required - item.entries.length, item.done < item.required ? 1 : 0);
  return (
    <ul className={className}>
      {item.entries.map((e) => <li key={e.id}><Block entry={e} item={item} /></li>)}
      {Array.from({ length: empty }, (_, i) => (
        <li key={i}>
          <Link href={`/log?for=${item.id}`} className={css.block}>
            <Icon name="plus" size={26} weight={2.8} />
            {words ? <strong>Log it</strong> : <span className="hidden">Log: {item.name}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
