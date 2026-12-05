import type { ComponentProps } from 'react';
import type NativeIcon from '@expo/vector-icons/Ionicons';

// On web use inline vectors, avoiding font downloads, CORS and font timeouts.
type Props = ComponentProps<typeof NativeIcon>;
const paths: Record<string, string> = {
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
  trophy: 'M7 3h10v6a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 M17 5h4v3a4 4 0 0 1-4 4 M12 14v6 M8 21h8',
  football: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 7l5 4-2 6H9l-2-6z M12 7V2 M17 11l5-2 M15 17l3 3 M9 17l-3 3 M7 11 2 9',
  people: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-2a7 7 0 0 1 14 0v2z M16 4a4 4 0 0 1 0 8 M18 14a6 6 0 0 1 4 6v1h-3',
  'stats-chart': 'M3 21h18 M5 17v-5 M10 17V8 M15 17V4 M20 17v-9',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2z',
  shield: 'M12 3 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6z',
  'shield-checkmark': 'M12 3 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6',
  clipboard: 'M8 5H5v16h14V5h-3 M9 3h6v4H9z M8 11h8 M8 15h8',
  notifications: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 20a2 2 0 0 0 4 0 M12 3V2',
  sparkles: 'M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5z M20 2v5 M17.5 4.5h5 M4 17v5 M1.5 19.5h5',
  'arrow-forward': 'M4 12h15 M13 5l7 7-7 7',
  'arrow-back': 'M20 12H5 M11 5l-7 7 7 7',
  'chevron-forward': 'm9 5 7 7-7 7',
  settings: 'M10 3h4l1 3 3 1 3 3v4l-3 3-3 1-1 3h-4l-1-3-3-1-3-3v-4l3-3 3-1z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  'checkmark-circle': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M7 12l3 3 7-7',
  medal: 'M6 2h5l4 7 M13 2h5l-4 7 M12 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 11l1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 13.3l2-.3z',
  location: 'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13z M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  calendar: 'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h2 M12 14h2 M7 17h2',
  'chatbubble-ellipses': 'M20 16c2-2 2-7-1-10-4-4-11-4-15 0-3 3-3 8 0 11l-1 5 5-3c4 1 9 0 12-3z M7 11h.1 M12 11h.1 M17 11h.1',
  'log-out': 'M11 3H4v18h7 M9 12h12 M17 8l4 4-4 4',
  eye: 'M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  'eye-off': 'M3 3l18 18 M9 5c1-.2 2-.3 3-.3 6 0 10 7.3 10 7.3a20 20 0 0 1-3 3.6 M15 18.7c-1 .3-2 .3-3 .3C6 19 2 12 2 12a21 21 0 0 1 4-4.5 M10 10a3 3 0 0 0 4 4',
};

export default function PelotaIcon({ name, size = 24, color }: Props) {
  const key = name.replace(/-(outline|sharp)$/, '');
  const path = paths[key] ?? 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8v4 M12 16h.1';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={typeof color === 'string' ? color : 'currentColor'}
      strokeWidth={name.endsWith('-outline') ? 1.8 : 2.2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      focusable="false" style={{ display: 'block', flexShrink: 0, pointerEvents: 'none' }}>
      <path d={path}/>
    </svg>
  );
}
