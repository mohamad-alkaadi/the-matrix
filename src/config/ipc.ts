export const IPC = {
  posixPath: '/tmp/matrix-sim.sock',
  windowsPath: '\\\\.\\pipe\\matrix-sim',
  /** Frames are dropped for a worker whose socket backlog exceeds this. */
  maxBacklogBytes: 64 * 1024,
  /** Longest accepted inbound line from a worker. */
  maxLineLength: 256,
  shutdownGraceMs: 600,
} as const;

export const WORKER = {
  heapOption: '--max-old-space-size=48',
  /** Trade JIT speed, which a thin renderer does not need, for resident memory. */
  leanOptions: ['--max-semi-space-size=1', '--lite-mode'],
  windowColumns: 80,
  windowRows: 26,
} as const;

/** Bit positions of the frame header flags. */
export const FRAME_FLAG = {
  frozen: 1,
  limbo: 2,
  collapsed: 4,
  smith: 8,
  paused: 16,
  squad: 32,
  lockdown: 64,
  observer: 128,
  scrambled: 256,
  shockwave: 512,
} as const;

/** Worker status line labels, indexed by flag bit position. */
export const FRAME_FLAG_LABELS: string[] = [
  'FROZEN', 'LIMBO', 'COLLAPSED', 'SMITH PROTOCOL', 'PAUSED', 'SQUAD HERE', 'LOCKDOWN', 'OBSERVER',
  'SCRAMBLED', 'SHOCKWAVE',
];

/** Used when the full labels would collide with the biometric pulse. */
export const FRAME_FLAG_SHORT_LABELS: string[] = [
  'FRZ', 'LIMBO', 'DOWN', 'SMITH', 'PAUSE', 'SQD', 'LOCK', 'OBS', 'SCRM', 'SHOCK',
];
