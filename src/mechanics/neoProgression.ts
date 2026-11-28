import { TIERS } from '../config/anomaly.ts';
import { NEO_PROGRESSION, SHOCKWAVE } from '../config/progression.ts';
import { addLog } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Anomaly, SimulationState } from '../types/state.ts';

/** Latches the Code Shockwave once the Neo is strong enough. */
export function unlockShockwave(state: SimulationState): void {
  const { anomaly } = state;
  if (!anomaly || anomaly.shockwaveUnlocked || anomaly.tier !== 'standard') return;
  if (anomaly.power < SHOCKWAVE.unlockPower) return;
  anomaly.shockwaveUnlocked = true;
  addLog(state, 'The One sees the code: press F for a Code Shockwave.');
}

function empower(context: MechanicContext, anomaly: Anomaly, amount: number): void {
  anomaly.power = Math.min(TIERS[anomaly.tier].maxPower, anomaly.power + amount);
  unlockShockwave(context.state);
}

/** False Prophets resonate like a Standard Neo, but Agents add nothing to them. */
function absorb(context: MechanicContext, sectorId: number): void {
  const { anomaly } = context.state;
  if (!anomaly || anomaly.tier === 'prime' || anomaly.sectorId !== sectorId) return;
  anomaly.resonance += NEO_PROGRESSION.agentGain;
  if (anomaly.tier !== 'standard') return;
  const room = Math.max(0, anomaly.agentCeiling - anomaly.power);
  empower(context, anomaly, Math.min(NEO_PROGRESSION.agentGain, room));
}

/** Each sector counts once, so a sector hovering at the threshold cannot be farmed. */
function decode(context: MechanicContext, sectorId: number): void {
  const { anomaly } = context.state;
  const bit = 1 << sectorId;
  if (!anomaly || anomaly.tier === 'prime' || anomaly.decodedMask & bit) return;
  anomaly.decodedMask |= bit;
  anomaly.resonance += NEO_PROGRESSION.limboGain;
  anomaly.agentCeiling += NEO_PROGRESSION.limboGain;
  if (anomaly.tier === 'falseProphet' && anomaly.power >= TIERS.falseProphet.maxPower) return;
  addLog(context.state, `Anomaly resonance spikes as Sector ${sectorId} enters Limbo`);
  empower(context, anomaly, NEO_PROGRESSION.limboGain);
}

/**
 * With every sector already in Limbo none is left to fall, so a newcomer reads
 * its own sector at once; otherwise it could never pass the Agent cap.
 */
function decodeSaturated(context: MechanicContext, sectorId: number): void {
  if (context.state.sectors.every((sector) => sector.limbo)) decode(context, sectorId);
}

/** Standard Neo climbs by Agents falling beside it, then needs Limbo to awaken. */
export function registerNeoProgression(context: MechanicContext): void {
  context.bus.on('agentDefeated', ({ sectorId }) => absorb(context, sectorId));
  context.bus.on('agentAbsorbed', ({ sectorId }) => absorb(context, sectorId));
  context.bus.on('sectorLimbo', ({ sectorId }) => decode(context, sectorId));
  context.bus.on('anomalyManifest', ({ sectorId }) => decodeSaturated(context, sectorId));
  // Clash wins raise power too, so the threshold is also checked every tick.
  context.bus.on('tick', () => unlockShockwave(context.state));
}
