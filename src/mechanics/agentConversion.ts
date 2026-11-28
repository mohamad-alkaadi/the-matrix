import { RECRUITMENT } from '../config/radar.ts';
import { resetToCivilian, turnIntoAgent } from '../entities/entityFactory.ts';
import { addLog } from '../entities/stateOps.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function convert(context: MechanicContext, attempt: SimulationEventMap['recruitAttempt']): void {
  const { entity } = attempt;
  if (attempt.resolved || entity.intelligence >= RECRUITMENT.unstableIntelligence) return;
  attempt.resolved = true;
  const { state, rng } = context;
  if (rng() < RECRUITMENT.agentSnapChance) {
    turnIntoAgent(entity, false);
    state.squad.trace = Math.min(100, state.squad.trace + RECRUITMENT.agentSnapTrace);
    addLog(state, 'The mind could not take it: the candidate snapped into an Agent!');
    return;
  }
  resetToCivilian(state, entity, rng);
  addLog(state, 'The candidate rejected the truth and vanished.');
}

/** Candidates with INT below 5 are likely to turn into Agents. */
export function registerAgentConversion(context: MechanicContext): void {
  context.bus.on('recruitAttempt', (attempt) => convert(context, attempt));
}
