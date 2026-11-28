import { DETECTION } from '../config/agents.ts';
import { seconds } from '../config/simulation.ts';
import { removeMember } from '../entities/squadOps.ts';
import { squadNoise } from '../entities/squadQueries.ts';
import { addLog, endSimulation } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Member, SimulationState } from '../types/state.ts';

function traceRate(state: SimulationState): number {
  const { squad } = state;
  if (squad.sectorId === 0) return -DETECTION.offGridDecayPerSecond;
  if (squad.holding) return -DETECTION.holdDecayPerSecond;
  const stealth = squad.members[0]?.stealth ?? 0;
  const base = squadNoise(squad) * DETECTION.tracePerNoise * (1 - stealth * DETECTION.stealthDamping);
  const rate = base + (squad.sprintTicks > 0 ? DETECTION.sprintPerSecond : 0);
  return state.smith.active ? rate * DETECTION.siegeMultiplier : rate;
}

/** Louder squads get less time to extract. */
export function lockdownSeconds(noise: number): number {
  const time = DETECTION.lockdownBaseSeconds - noise * DETECTION.lockdownPerNoiseSeconds;
  return Math.max(DETECTION.lockdownMinSeconds, time);
}

function noisiestTraveller(state: SimulationState): Member | undefined {
  let pick: Member | undefined;
  for (const m of state.squad.members) {
    if (!m.isLeader && !m.garrisoned && (!pick || m.noise > pick.noise)) pick = m;
  }
  return pick;
}

function capture(context: MechanicContext): void {
  const member = noisiestTraveller(context.state);
  if (!member) {
    endSimulation(context.state, 'lost', 'Agents closed in and captured your leader.');
    return;
  }
  removeMember(context, member);
  context.state.squad.trace = DETECTION.traceAfterCapture;
  addLog(context.state, `Extraction window missed: ${member.name} was captured.`);
}

function advanceLockdown(context: MechanicContext): void {
  const { squad } = context.state;
  if (squad.lockdownTicks > 0) {
    squad.lockdownTicks--;
    if (squad.lockdownTicks === 0) capture(context);
  } else if (squad.trace >= 100 && squad.sectorId > 0) {
    squad.lockdownTicks = seconds(lockdownSeconds(squadNoise(squad)));
    addLog(context.state, 'AGENT LOCKDOWN! Extract before the timer expires.');
  }
}

/** Noise builds trace; full trace starts the extraction timer. */
export function registerDetection(context: MechanicContext): void {
  context.bus.on('tick', ({ dt }) => {
    const { squad } = context.state;
    squad.trace = Math.max(0, Math.min(100, squad.trace + traceRate(context.state) * dt));
    advanceLockdown(context);
  });
}
