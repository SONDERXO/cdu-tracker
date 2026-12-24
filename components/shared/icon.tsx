import type { SVGProps } from 'react';

const PATHS = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  todo: <path d="M4 7l1.8 1.8L9 5.5M12.5 7H20M4 16.5l1.8 1.8L9 15M12.5 16.5H20" />,
  cases: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>,
  duty: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M8 3v4M16 3v4" /></>,
  morning: <path d="M7 17a5 5 0 0 1 10 0M3 17h1.5M19.5 17H21M12 5v3M5 9.5l1.8 1.8M19 9.5l-1.8 1.8M5 21h14" />,
  night: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  settings: <><path d="M10.3 5.1L10.6 2.4L13.4 2.4L13.7 5.1L15.7 5.9L17.8 4.2L19.8 6.2L18.1 8.3L18.9 10.3L21.6 10.6L21.6 13.4L18.9 13.7L18.1 15.7L19.8 17.8L17.8 19.8L15.7 18.1L13.7 18.9L13.4 21.6L10.6 21.6L10.3 18.9L8.3 18.1L6.2 19.8L4.2 17.8L5.9 15.7L5.1 13.7L2.4 13.4L2.4 10.6L5.1 10.3L5.9 8.3L4.2 6.2L6.2 4.2L8.3 5.9z" /><circle cx="12" cy="12" r="2.9" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  back: <path d="M15 6l-6 6 6 6" />,
  next: <path d="M9 6l6 6-6 6" />,
  pen: <><path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z" /><path d="M13.5 7l3.5 3.5" /></>,
  place: <><path d="M12 21.5C12 21.5 19.5 15.6 19.5 9.9A7.5 7.5 0 0 0 4.5 9.9C4.5 15.6 12 21.5 12 21.5Z" /><circle cx="12" cy="9.8" r="2.6" /></>,
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, weight = 2.2 }: { name: IconName; size?: number; weight?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}

export const Apple = (props: SVGProps<SVGSVGElement>) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 8.2C9.4 6 3.2 6.6 3.2 13.2C3.2 18 6.6 22 9.4 22C10.6 22 11 21.4 12 21.4S13.4 22 14.6 22C17.4 22 20.8 18 20.8 13.2C20.8 6.6 14.6 6 12 8.2Z" />
    <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M12 8C12 5.8 11.4 4 10 2.6" />
    <path d="M12.8 5.4C13.8 2.8 16.8 2 19.2 3C18 5.4 15.4 6.4 12.8 5.4Z" />
  </svg>
);

const EYE = 'M66 36.4C69.6 35.2 73.4 37 74.6 40.8C70.8 41.8 67.2 40.2 66 36.4Z';
const from = (transformOrigin: string) => ({ transformOrigin });
/** The logo: an original white stallion. Always white on the accent color. The `data-` parts are for stallion.ts, and at rest none of the extra ones show. */
export function Stallion({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" data-stallion="" viewBox="0 0 100 100" preserveAspectRatio="xMinYMax" className={className} fill="currentColor">
      <g data-bust="" style={from('38px 95px')}>
        <path fillRule="evenodd" d={`M17 98C14 66 26 35 52 19.5C56 15.5 63 16.5 67.5 22C74.5 27 78.5 33 81.5 41L92 62.5C94.3 67.5 93 72.5 88.7 74.4C84.5 76.2 80 75 76 72.3C71.5 69.8 65.5 69.6 61 71.8C57.6 77 58.6 82 62 87.5L47.2 90.6C46.2 64 52.4 45 64.5 29.5C49.6 41.6 41.8 62 42.6 91.8L33.8 94C33 62 42 39.6 58.5 22.6C38.4 35.6 28.4 60 28.8 95.2Z${EYE}`} />
        <path data-ear="" style={from('66.5px 22px')} d="M52 19.5L53.5 5C61 9 65.5 14.5 67.5 22Z" />
        <g data-smile="" opacity="0"><path stroke="currentColor" d={EYE} /><path fill="none" stroke="var(--blue)" strokeWidth="2.2" strokeLinecap="round" d="M65.6 40.6C67.4 36.4 71.8 35.8 75 39.6" /></g>
      </g>
    </svg>
  );
}
