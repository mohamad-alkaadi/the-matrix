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
import { registerExtraction } from './extraction.ts';
import { registerJoining } from './joining.ts';
import { registerLimbo } from './limbo.ts';
import { registerOutcome } from './outcome.ts';
import { registerRadar } from './radar.ts';
import { registerRouting } from './routing.ts';
import { registerScan } from './scan.ts';
import { registerSettlement } from './settlement.ts';
import { registerSetup } from './setup.ts';
import { registerSmithProtocol } from './smithProtocol.ts';
import { registerSquadControl } from './squadControl.ts';
import { registerStability } from './stability.ts';
import { registerWall } from './wall.ts';

/**
 * Subscription order is execution order. Disruption sources must precede
 * settlement; agentConversion must precede joining.
 */
const MECHANICS: readonly Mechanic[] = [
  registerSetup, registerSquadControl, registerRouting,
  registerCandidates, registerRadar, registerScan, registerAgentConversion, registerJoining,
  registerAgents, registerCombat, registerExtraction, registerDetection,
  registerAnomalyDiscovery, registerAnomalyDistortion, registerAnomalyClashes,
  registerDisruption, registerAutoRecovery, registerSmithProtocol,
  registerSettlement, registerWall, registerLimbo, registerStability, registerOutcome,
];

export function registerMechanics(context: MechanicContext): void {
  for (const register of MECHANICS) register(context);
}
