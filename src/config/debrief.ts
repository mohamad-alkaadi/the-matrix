export const DEBRIEF = {
  /** Records kept per list; older ones are dropped. */
  maxRecords: 24,
  candidatesPerLine: 2,
  /** Share of a crowded screen's list rows reserved for gold candidates. */
  candidateShare: 1 / 3,
  /** Assumed height when the output reports none. */
  defaultRows: 40,
  footer: '[N] Restart  [Q] Quit',
} as const;
