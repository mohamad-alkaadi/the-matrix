const sgr = (code: string): string => `\x1b[0;${code}m`;

/** [head, body, tail] per status code, in STATUS order. */
export const STATUS_COLORS: string[][] = [
  [sgr('1;38;5;120'), sgr('38;5;34'), sgr('38;5;22')],
  [sgr('1;38;5;81'), sgr('38;5;33'), sgr('38;5;19')],
  [sgr('1;38;5;210'), sgr('38;5;196'), sgr('38;5;88')],
  [sgr('1;38;5;226'), sgr('1;38;5;220'), sgr('38;5;178')],
  [sgr('1;38;5;231'), sgr('1;38;5;230'), sgr('38;5;222')],
  [sgr('38;5;248'), sgr('2;38;5;242'), sgr('2;38;5;238')],
  [sgr('1;7;38;5;81'), sgr('1;38;5;39'), sgr('38;5;25')],
  // High-alert pursuer (render code only, see PURSUIT.renderCode).
  [sgr('1;7;38;5;208'), sgr('1;38;5;208'), sgr('38;5;166')],
];

/** Fixed head characters per status code; empty uses a rain glyph. */
export const HEAD_GLYPHS: string[] = ['', 'R', '', '?', 'O', '', '@', '!'];

export const UI = {
  reset: '\x1b[0m',
  title: sgr('1;38;5;46'),
  text: sgr('38;5;250'),
  dim: sgr('38;5;242'),
  good: sgr('38;5;46'),
  warn: sgr('38;5;220'),
  bad: sgr('1;38;5;196'),
  rebel: sgr('38;5;39'),
  anomaly: sgr('1;38;5;230'),
  statusLine: sgr('7;38;5;34'),
  statusLineAlarm: sgr('7;38;5;131'),
} as const;

/** Half-width katakana block: single terminal cell per glyph. */
/** Alternated to make a payphone ring. */
export const PAYPHONE_COLORS: string[] = [sgr('1;7;38;5;51'), sgr('1;38;5;51')];

export const RAIN_GLYPHS = { base: 0xff66, count: 56 } as const;
export const TRAIL = { min: 4, max: 14 } as const;
