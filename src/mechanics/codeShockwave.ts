import { SHOCKWAVE } from '../config/progression.ts';
import { TICK_RATE, seconds } from '../config/simulation.ts';
import { STATUS } from '../config/status.ts';
import { resetToCivilian } from '../entities/entityFactory.ts';
import { findEntity } from '../entities/sectorQueries.ts';
import { addLog, findSector, isLive } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Anomaly, Sector } from '../types/state.ts';
import { unlockShockwave } from './neoProgression.ts';

/** Destroys every Smith clone within reach and returns how many fell. */
function shatter(context: MechanicContext, sector: Sector, column: number): number {
  let count = 0;
  for (let d = -SHOCKWAVE.shatterRadius; d <= SHOCKWAVE.shatterRadius; d++) {
    const entity = sector.entities[column + d];
    if (entity?.status !== STATUS.agent || !entity.isSmith) continue;
    resetToCivilian(context.state, entity, context.rng);
    context.bus.emit('agentAbsorbed', { sectorId: sector.id });
    count++;
  }
  return count;
}

/** Returns false when nothing happened, so the cooldown is not spent. */
function discharge(context: MechanicContext, sector: Sector, column: number): boolean {
  if (!context.state.smith.active) {
    sector.shockTicks = seconds(SHOCKWAVE.freezeSeconds);
    addLog(context.state, `Code Shockwave: Agents in sector ${sector.id} are frozen.`);
    return true;
  }
  const count = shatter(context, sector, column);
  addLog(context.state, count > 0
    ? `Code Shockwave shattered ${count} Smith clone(s) in sector ${sector.id}.`
    : 'Code Shockwave: no Smith clone is close enough.');
  return count > 0;
}

function refusal(anomaly: Anomaly): string {
  if (!anomaly.shockwaveUnlocked) return `Code Shockwave needs an anomaly at power ${SHOCKWAVE.unlockPower}.`;
  if (anomaly.shockwaveCooldown <= 0) return '';
  return `Code Shockwave recharging: ${Math.ceil(anomaly.shockwaveCooldown / TICK_RATE)}s.`;
}

function cast(context: MechanicContext): void {
  const { anomaly } = context.state;
  if (!isLive(context.state) || !anomaly) return;
  unlockShockwave(context.state);
  const reason = refusal(anomaly);
  if (reason) return addLog(context.state, reason);
  const sector = findSector(context.state, anomaly.sectorId);
  const body = sector ? findEntity(sector, anomaly.entityId) : undefined;
  if (!sector || !body) return addLog(context.state, 'The One is off-grid: no Shockwave.');
  if (discharge(context, sector, body.column)) {
    anomaly.shockwaveCooldown = seconds(SHOCKWAVE.cooldownSeconds);
  }
}

function holdAgents(sector: Sector): void {
  for (const entity of sector.entities) {
    if (entity.status === STATUS.agent) entity.held = true;
  }
  sector.shockTicks--;
}

function sustain(context: MechanicContext): void {
  const { anomaly, sectors } = context.state;
  if (anomaly && anomaly.shockwaveCooldown > 0) anomaly.shockwaveCooldown--;
  for (const sector of sectors) {
    if (sector.shockTicks > 0) holdAgents(sector);
  }
}

/** F: the Neo freezes its sector's Agents, or shatters nearby Smiths in the siege. */
export function registerCodeShockwave(context: MechanicContext): void {
  context.bus.on('command', ({ action }) => {
    if (action === 'SHOCKWAVE') cast(context);
  });
  context.bus.on('tick', () => sustain(context));
}
