import { TICK_RATE, WORLD_HEIGHT } from '../config/simulation.ts';
import { isUnfolding } from '../entities/stateOps.ts';
import type { PlayerCommand, SimulationEventMap } from '../types/events.ts';
import type { Sector, SimulationState } from '../types/state.ts';
import type { EventBus } from './eventBus.ts';

/**
 * The core loop. Gameplay never goes here: add a mechanic that subscribes to the bus.
 */
export class SimulationEngine {
  readonly state: SimulationState;
  private readonly bus: EventBus<SimulationEventMap>;
  private readonly tickPayload = { tick: 0, dt: 1 / TICK_RATE };

  constructor(state: SimulationState, bus: EventBus<SimulationEventMap>) {
    this.state = state;
    this.bus = bus;
  }

  dispatch(command: PlayerCommand): void {
    this.bus.emit('command', command);
  }

  step(): void {
    const { state } = this;
    if (state.paused) return;
    state.tick++;
    for (const sector of state.sectors) resetModifiers(sector);
    if (isUnfolding(state)) {
      this.tickPayload.tick = state.tick;
      this.bus.emit('tick', this.tickPayload);
    }
    for (const sector of state.sectors) advanceRain(sector, this.tickPayload.dt);
  }
}

function resetModifiers(sector: Sector): void {
  for (const entity of sector.entities) {
    entity.speedScale = 1;
    entity.held = false;
  }
}

function advanceRain(sector: Sector, dt: number): void {
  if (sector.scanFreezeTicks > 0) return;
  for (const entity of sector.entities) {
    if (entity.held) continue;
    entity.y += entity.speed * entity.speedScale * dt;
    if (entity.y < WORLD_HEIGHT) continue;
    entity.y %= WORLD_HEIGHT;
    entity.glyph = (entity.glyph + 7) % 256;
  }
}
