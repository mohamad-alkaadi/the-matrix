/** Tactical hardline payphones: the only way to jack out. */
export const PAYPHONE = {
  /** How long a requested payphone rings before the line goes dead. */
  ringSeconds: 15,
  /** A requested payphone rings at least this many columns from the leader. */
  minDistance: 12,
  /** Strictly one ASCII cell, so it sits exactly on its column in every font. */
  glyph: 'H',
  blinkTicks: 6,
} as const;
