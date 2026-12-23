import css from './today.module.css';

export default function Loading() {
  return (
    <div className={css.wait}>
      <p role="status" className="hidden">Loading your tasks</p>
      <span className={css.title} />
      <span className={css.line} />
      <div className={css.list}>
        <span className={css.hero} />
        <div className={css.two}><span className={css.tile} /><span className={css.tile} /></div>
      </div>
    </div>
  );
}
