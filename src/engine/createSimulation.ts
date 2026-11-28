import { registerMechanics } from '../mechanics/index.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import { createState } from './createState.ts';
import { EventBus } from './eventBus.ts';
import { createRng } from './rng.ts';
import { SimulationEngine } from './simulationEngine.ts';

export interface Simulation {
  engine: SimulationEngine;
  context: MechanicContext;
}

export function createSimulation(sectorCount: number, seed: number): Simulation {
  const rng = createRng(seed);
  const bus = new EventBus<SimulationEventMap>();
  const state = createState(sectorCount, rng);
  const context: MechanicContext = { bus, state, rng };
  registerMechanics(context);
  return { engine: new SimulationEngine(state, bus), context };
}
