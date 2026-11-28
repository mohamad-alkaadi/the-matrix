import type { Mechanic, MechanicContext } from '../types/mechanic.ts';
import { registerAgentConversion } from './agentConversion.ts';
import { registerAgents } from './agents.ts';
import { registerAnomalyClashes } from './anomalyClashes.ts';
import { registerAnomalyDiscovery } from './anomalyDiscovery.ts';
import { registerAnomalyDistortion } from './anomalyDistortion.ts';
import { registerAutoRecovery } from './autoRecovery.ts';
import { registerCandidates } from './candidates.ts';
import { registerCombat } from './combat.ts';
import { registerDetection } from './detection.ts';
import { registerDisruption } from './disruption.ts';
import { registerEscalation } from './escalation.ts';
import { registerExtraction } from './extraction.ts';
import { registerJoining } from './joining.ts';
import { registerLimbo } from './limbo.ts';
import { registerObserver } from './observer.ts';
import { registerOutcome } from './outcome.ts';
import { registerRadar } from './radar.ts';
import { registerRosterLimit } from './rosterLimit.ts';
import { registerRouting } from './routing.ts';
import { registerScan } from './scan.ts';
import { registerSettlement } from './settlement.ts';
import { registerSetup } from './setup.ts';
import { registerSmithProtocol } from './smithProtocol.ts';
import { registerSquadControl } from './squadControl.ts';
import { registerStability } from './stability.ts';
import { registerSwarmAssault } from './swarmAssault.ts';
import { registerWall } from './wall.ts';

/**
 * Subscription order is execution order. Disruption sources must precede
 * settlement; agentConversion must precede joining.
 */
const MECHANICS: readonly Mechanic[] = [
  registerSetup, registerObserver, registerSquadControl, registerRouting,
  registerCandidates, registerRadar, registerScan, registerAgentConversion, registerJoining,
  registerAgents, registerCombat, registerEscalation, registerExtraction, registerDetection,
  registerAnomalyDiscovery, registerRosterLimit, registerAnomalyDistortion, registerAnomalyClashes,
  registerDisruption, registerAutoRecovery, registerSmithProtocol, registerSwarmAssault,
  registerSettlement, registerWall, registerLimbo, registerStability, registerOutcome,
];

export function registerMechanics(context: MechanicContext): void {
  for (const register of MECHANICS) register(context);
}
