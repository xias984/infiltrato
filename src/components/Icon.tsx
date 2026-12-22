import type { ReactNode } from 'react';

const PATHS = {
  mask: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M2.2 8.600C5.5 6.7 8.8 6.7 12 8.600c3.2-1.9 6.5-1.9 9.8 0 .3 5-1.9 8.4-5.5 8.4-2.2 0-3.4-1.5-4.3-3.3-.9 1.8-2.1 3.3-4.3 3.3-3.6 0-5.8-3.4-5.5-8.400zM7.3 13.200c1.4 0 2.5-.6 2.5-1.400s-1.1-1.5-2.5-1.5-2.5.7-2.5 1.5 1.1 1.4 2.5 1.400zm9.4 0c1.4 0 2.5-.6 2.5-1.400s-1.1-1.5-2.5-1.5-2.5.7-2.5 1.5 1.1 1.4 2.5 1.400z"
    />
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9 9.300a3 3 0 1 1 4.4 2.700c-1 .6-1.4 1-1.4 2.200M12 17.300v.1" />
    </>
  ),
  sound: <path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.300a8 8 0 0 1 0 11.4" />,
  mute: <path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM16 9.500l5 5M21 9.500l-5 5" />,
  tree: <path d="M12 2.5 7.5 8.500h2L5.5 14h2.500L4 19h16l-4-5h2.500l-4-5.500h2zM12 19v3" />,
  moon: <path d="M20 14.300A8.5 8.5 0 1 1 9.7 4a7 7 0 0 0 10.3 10.300z" />,
  phones: (
    <>
      <rect x="2.5" y="6" width="8" height="14" rx="1.8" />
      <rect x="13.5" y="4" width="8" height="14" rx="1.8" />
      <path d="M5.7 17.300h1.600M16.7 15.300h1.6" />
    </>
  ),
  pass: (
    <>
      <rect x="7.5" y="2.5" width="9" height="15" rx="2" />
      <path d="M11 14.700h2M4 17.500c1.5 2.7 4.5 4 8 4s6.5-1.3 8-4M20.5 21v-3.700h-3.7" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  enter: <path d="M14 4h5v16h-5M4 12h11M11 7.500l4.5 4.5-4.5 4.5" />,
  exit: <path d="M10 4H5v16h5M9.5 12H20M16 7.500l4.5 4.5-4.5 4.5" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2" />
      <path d="M15.5 8.500v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.500l-13 13" />,
  eye: (
    <>
      <path d="M2 12c2.5-4.5 6-6.7 10-6.700S19.5 7.5 22 12c-2.5 4.5-6 6.7-10 6.700S4.5 16.5 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  hide: <path d="M4 4l16 16M9.5 5.600A10 10 0 0 1 12 5.300c4 0 7.5 2.2 10 6.700a16 16 0 0 1-3 3.800M6 7.500A15 15 0 0 0 2 12c2.5 4.5 6 6.7 10 6.7 1.4 0 2.8-.3 4-.8" />,
  clockwise: <path d="M20 12a8 8 0 1 1-2.5-5.800M20.5 3v5h-5" />,
  counter: <path d="M4 12a8 8 0 1 0 2.5-5.800M3.5 3v5h5" />,
  crown: <path d="M4 18.500h16M4.5 15.5 3 7l5 3.500L12 4l4 6.500L21 7l-1.5 8.500z" />,
  trophy: <path d="M7.5 3.500h9V10a4.5 4.5 0 0 1-9 0zM7.5 5.500h-4c0 3.5 1.5 5 4 5.300M16.5 5.500h4c0 3.5-1.5 5-4 5.300M12 14.500V19M8 20.500h8" />,
  offline: <path d="M3 3l18 18M5 12.500a10 10 0 0 1 4-2.400M2 9a15 15 0 0 1 4.5-2.800M10.5 5.100A15 15 0 0 1 22 9M14.5 10.400a10 10 0 0 1 4.5 2.100M8.5 16a5 5 0 0 1 7 0M12 19.500v.1" />,
  play: <path d="M7 4.500v15l12-7.500z" />,
  vote: <path d="M3.5 13.500v7h17v-7M7 13.500h10M8.5 10.500v-7h7v7M10.5 7l1.2 1.2 2-2.4" />,
  settings: <path d="M4 7h9M17.5 7H20M4 17h2.500M11 17h9M13 4.700h4.500v4.600H13zM6.5 14.700H11v4.600H6.500z" />,
  arrow: <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
