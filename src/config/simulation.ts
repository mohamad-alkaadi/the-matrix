export const TICK_RATE = 20;
export const TICK_MS = 1000 / TICK_RATE;
/** The command view redraws once every N ticks. */
export const VIEW_EVERY_TICKS = 3;

export const MIN_SECTORS = 1;
export const MAX_SECTORS = 10;
/** Entities (rain columns) per sector. */
export const SECTOR_WIDTH = 40;
export const WORLD_HEIGHT = 100;
export const LOG_LIMIT = 8;

export const RAIN = {
  minSpeed: 10,
  maxSpeed: 34,
} as const;

/** Converts seconds to engine ticks. */
export function seconds(value: number): number {
  return Math.round(value * TICK_RATE);
}
