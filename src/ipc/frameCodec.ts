import { FRAME_FLAG } from '../config/ipc.ts';
import { PURSUIT } from '../config/pursuit.ts';
import type { RenderConfig, WorkerMessage } from '../types/ipc.ts';
import type { Sector, SimulationState } from '../types/state.ts';

export const SHUTDOWN_LINE = 'Q\n';

export function encodeInit(config: RenderConfig): string {
  return `I${JSON.stringify(config)}\n`;
}

function encodeFlags(state: SimulationState, sector: Sector): number {
  const squadHere = state.squad.sectorId === sector.id;
  let flags = sector.scanFreezeTicks > 0 ? FRAME_FLAG.frozen : 0;
  if (sector.limbo) flags |= FRAME_FLAG.limbo;
  if (sector.collapsed) flags |= FRAME_FLAG.collapsed;
  if (state.smith.active) flags |= FRAME_FLAG.smith;
  if (state.paused) flags |= FRAME_FLAG.paused;
  if (squadHere) flags |= FRAME_FLAG.squad;
  if (state.phase === 'observer') flags |= FRAME_FLAG.observer;
  if (squadHere && state.squad.lockdownTicks > 0) flags |= FRAME_FLAG.lockdown;
  if (sector.scrambleTicks > 0) flags |= FRAME_FLAG.scrambled;
  if (sector.shockTicks > 0) flags |= FRAME_FLAG.shockwave;
  return flags;
}

/** Optional "payphone column + 1 (0 none), payphone y*10, tell code". */
function encodeTrailer(state: SimulationState, sector: Sector): string {
  const { payphone } = state.squad;
  const phone = payphone?.sectorId === sector.id ? payphone : null;
  if (!phone && sector.tell === 0) return '';
  const column = phone ? phone.column + 1 : 0;
  return `,${column},${phone ? Math.floor(phone.y * 10) : 0},${sector.tell}`;
}

/**
 * "F" followed by comma separated integers: a 5 value header (tick, sector,
 * disruption, heat, flags) then 6 per entity (id, column, y*10, speed, status, glyph),
 * then the optional trailer.
 */
export function encodeFrame(state: SimulationState, sector: Sector): string {
  const heat = Math.round(sector.radarHeat * 100);
  let line = `F${state.tick},${sector.id},${Math.round(sector.disruption)},${heat},${encodeFlags(state, sector)}`;
  for (const e of sector.entities) {
    const speed = e.held ? 0 : Math.round(e.speed * e.speedScale);
    const code = e.alert ? PURSUIT.renderCode : e.status;
    line += `,${e.id},${e.column},${Math.floor(e.y * 10)},${speed},${code},${e.glyph}`;
  }
  return `${line}${encodeTrailer(state, sector)}\n`;
}

/** Parses "H <sector> <pid>" and "K <token>"; null for anything malformed. */
export function parseWorkerMessage(line: string): WorkerMessage | null {
  const parts = line.split(' ');
  if (parts[0] === 'K' && parts.length === 2) return { kind: 'key', token: parts[1] ?? '' };
  if (parts[0] !== 'H' || parts.length !== 3) return null;
  const sectorId = Number(parts[1]);
  const pid = Number(parts[2]);
  const valid = Number.isInteger(sectorId) && Number.isInteger(pid) && pid > 1;
  return valid ? { kind: 'hello', sectorId, pid } : null;
}
