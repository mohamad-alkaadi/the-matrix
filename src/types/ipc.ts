/** Pure types only: the rain worker imports this file and nothing else local. */

/** Sent once per worker so that it needs no runtime config imports. */
export interface RenderConfig {
  sectorWidth: number;
  /** Entity y is transmitted in tenths of this many world units. */
  worldHeight: number;
  /** SGR sequences per status code: [head, body, tail]. */
  colors: string[][];
  statusLineColor: string;
  /** Fixed head character per status code; empty means a rain glyph. */
  headGlyphs: string[];
  glyphBase: number;
  glyphCount: number;
  trailMin: number;
  trailMax: number;
  /** Raw terminal input sequence to command token. */
  keymap: Record<string, string>;
  help: string;
  /** Status line labels, indexed by frame flag bit position. */
  flagLabels: string[];
  /** Compact forms of the flag labels for narrow windows. */
  flagShortLabels: string[];
  payphoneGlyph: string;
  /** The two SGR sequences a ringing payphone alternates between. */
  payphoneColors: string[];
  payphoneBlinkTicks: number;
  /** Biometric pulse frames, addressed by 1-based wire code. */
  tells: ReadonlyArray<{ text: string; color: string }>;
}

export type WorkerMessage =
  | { kind: 'hello'; sectorId: number; pid: number }
  | { kind: 'key'; token: string };
