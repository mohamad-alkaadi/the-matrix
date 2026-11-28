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

function absorb(context: MechanicContext, sectorId: number): void {
  const { anomaly } = context.state;
  if (anomaly?.tier !== 'standard' || anomaly.sectorId !== sectorId) return;
  empower(context, anomaly, NEO_PROGRESSION.agentGain);
}

/** Each sector counts once, so a sector hovering at the threshold cannot be farmed. */
function decode(context: MechanicContext, sectorId: number): void {
  const { anomaly } = context.state;
  const bit = 1 << sectorId;
  if (anomaly?.tier !== 'standard' || anomaly.decodedMask & bit) return;
  anomaly.decodedMask |= bit;
  addLog(context.state, `Sector ${sectorId} decoded into Limbo: The One grows stronger.`);
  empower(context, anomaly, NEO_PROGRESSION.limboGain);
}

/** Standard Neo climbs by decoding sectors and by Agents falling beside it. */
export function registerNeoProgression(context: MechanicContext): void {
  context.bus.on('agentDefeated', ({ sectorId }) => absorb(context, sectorId));
  context.bus.on('agentAbsorbed', ({ sectorId }) => absorb(context, sectorId));
  context.bus.on('sectorLimbo', ({ sectorId }) => decode(context, sectorId));
  // Clash wins raise power too, so the threshold is also checked every tick.
  context.bus.on('tick', () => unlockShockwave(context.state));
}
