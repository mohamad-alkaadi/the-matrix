import type { EventBus } from '../engine/eventBus.ts';
import type { SimulationEventMap } from './events.ts';
import type { SimulationState } from './state.ts';

/** Returns a float in [0, 1). Injected so simulations are reproducible. */
export type Rng = () => number;

export interface MechanicContext {
  bus: EventBus<SimulationEventMap>;
  state: SimulationState;
  rng: Rng;
}

export type Mechanic = (context: MechanicContext) => void;
