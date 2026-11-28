import { createSimulation, type Simulation } from '../src/engine/createSimulation.ts';
import type { Action } from '../src/types/events.ts';

export function press(sim: Simulation, action: Action, value = 0): void {
  sim.engine.dispatch({ action, value });
}

export function run(sim: Simulation, ticks: number): void {
  for (let i = 0; i < ticks; i++) sim.engine.step();
}

/** A running simulation led by Morpheus and deployed into sector 1. */
export function deployed(sectors = 3, seed = 7): Simulation {
  const sim = createSimulation(sectors, seed);
  press(sim, 'DIGIT', 1);
  press(sim, 'DIGIT', 1);
  return sim;
}
