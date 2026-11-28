import { SMITH, WALL } from '../config/endgame.ts';
import { seconds } from '../config/simulation.ts';
import { turnIntoAgent } from '../entities/entityFactory.ts';
import { countAgents, randomCivilian } from '../entities/sectorQueries.ts';
import { addLog } from '../entities/stateOps.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

function spawnSmith(context: MechanicContext, sector: Sector): void {
  if (countAgents(sector, true) >= SMITH.maxPerSector) return;
  const host = randomCivilian(sector, context.rng);
  if (host) turnIntoAgent(host, true);
}

function begin(context: MechanicContext, event: SimulationEventMap['stabilityThreshold']): void {
  const { smith, sectors } = context.state;
  if (smith.active || !event.falling || event.threshold !== WALL.stabilityThreshold) return;
  smith.active = true;
  smith.siegeTicks = seconds(SMITH.siegeSeconds);
  smith.spawnTicks = seconds(SMITH.spawnSeconds);
  for (const sector of sectors) {
    for (let i = 0; i < SMITH.initialPerSector; i++) spawnSmith(context, sector);
  }
  addLog(context.state, 'SMITH PROTOCOL: the swarm is coming. Survive the siege!');
  context.bus.emit('smithProtocolStart', { stability: event.stability });
}

function siege(context: MechanicContext, dt: number): void {
  const { smith, sectors } = context.state;
  if (!smith.active) return;
  if (smith.siegeTicks > 0) smith.siegeTicks--;
  const spawn = --smith.spawnTicks <= 0;
  if (spawn) smith.spawnTicks = seconds(SMITH.spawnSeconds);
  for (const sector of sectors) {
    if (spawn) spawnSmith(context, sector);
    sector.flux -= countAgents(sector, true) * SMITH.recoveryPerSmith * dt;
  }
}

/** Crossing 80% disruption unleashes a self-replicating Agent swarm. */
export function registerSmithProtocol(context: MechanicContext): void {
  context.bus.on('stabilityThreshold', (event) => begin(context, event));
  context.bus.on('tick', ({ dt }) => siege(context, dt));
}
