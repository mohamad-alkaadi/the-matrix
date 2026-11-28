import { AGENTS } from '../config/agents.ts';
import { SMITH } from '../config/endgame.ts';
import { PURSUIT } from '../config/pursuit.ts';
import { seconds } from '../config/simulation.ts';
import { resetToCivilian, turnIntoAgent } from '../entities/entityFactory.ts';
import { civilianToward, dash, launchPursuit } from '../entities/pursuitOps.ts';
import { randomInt } from '../entities/random.ts';
import { countAgents, findEntity } from '../entities/sectorQueries.ts';
import { addLog, findSector } from '../entities/stateOps.ts';
import type { Entity } from '../types/entity.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Pursuer } from '../types/pursuit.ts';
import type { Sector } from '../types/state.ts';

function isStalled(sector: Sector): boolean {
  return sector.scanFreezeTicks > 0 || sector.shockTicks > 0;
}

/** Writes the runner into the destination on the edge facing its origin. */
function arrive(context: MechanicContext, runner: Pursuer): void {
  const sector = findSector(context.state, runner.toId);
  if (!sector || isStalled(sector)) return;
  const edge = runner.direction > 0 ? 0 : sector.entities.length - 1;
  const host = civilianToward(sector, edge, runner.direction);
  if (!host) return;
  turnIntoAgent(host, runner.smith);
  host.alert = true;
  host.cooldownTicks = seconds(AGENTS.arrivalSeconds);
  Object.assign(runner, {
    stage: 'enter', entityId: host.id, ticks: seconds(PURSUIT.edgeSeconds), steps: PURSUIT.entryColumns,
  });
}

/** Runs to the boundary, lingers there, then leaves this window. */
function leave(context: MechanicContext, runner: Pursuer, sector: Sector, entity: Entity): void {
  if (dash(context, sector, entity, runner.direction)) return;
  if (--runner.ticks > 0) return;
  resetToCivilian(context.state, entity, context.rng);
  runner.stage = 'transit';
  runner.ticks = seconds(PURSUIT.gapSeconds);
}

/** Shows itself on the entry edge, dashes inward, then hunts normally. */
function enter(context: MechanicContext, runner: Pursuer, sector: Sector, entity: Entity): void {
  if (runner.ticks > 0) {
    runner.ticks--;
    return;
  }
  if (runner.steps-- > 0 && dash(context, sector, entity, runner.direction)) return;
  entity.alert = false;
  runner.stage = 'idle';
}

/** Moves a runner that is visible in a window; one that was destroyed is dropped. */
function run(context: MechanicContext, runner: Pursuer): void {
  const exiting = runner.stage === 'exit';
  const sector = findSector(context.state, exiting ? runner.fromId : runner.toId);
  const entity = sector ? findEntity(sector, runner.entityId) : undefined;
  if (!sector || !entity?.alert) {
    runner.stage = 'idle';
    return;
  }
  if (isStalled(sector)) return;
  entity.speedScale *= PURSUIT.speedScale;
  if (exiting) leave(context, runner, sector, entity);
  else enter(context, runner, sector, entity);
}

function advance(context: MechanicContext, runner: Pursuer): void {
  if (runner.stage === 'transit') {
    if (runner.ticks > 0) runner.ticks--;
    else arrive(context, runner);
  } else if (runner.stage !== 'idle') run(context, runner);
}

function abandon(context: MechanicContext): void {
  for (const sector of context.state.sectors) {
    for (const entity of sector.entities) entity.alert = false;
  }
  for (const runner of context.state.pursuit.runners) runner.stage = 'idle';
}

/** During the siege a Smith regularly spills into a neighbouring window. */
function cascade(context: MechanicContext): void {
  const { state, rng } = context;
  if (!state.smith.active || state.sectors.length < 2) return;
  if (--state.pursuit.cascadeTicks > 0) return;
  state.pursuit.cascadeTicks = seconds(PURSUIT.cascadeSeconds);
  const fromId = randomInt(rng, 1, state.sectors.length);
  const step = rng() < 0.5 ? -1 : 1;
  const from = findSector(state, fromId);
  const to = findSector(state, fromId + step) ?? findSector(state, fromId - step);
  if (from && to && countAgents(to, true) < SMITH.maxPerSector) launchPursuit(context, from, to, 1, true);
}

function chase(context: MechanicContext, jump: SimulationEventMap['squadRouted']): void {
  const { squad, smith } = context.state;
  const pursued = smith.active || squad.trace >= AGENTS.huntTrace;
  const from = findSector(context.state, jump.from);
  const to = findSector(context.state, jump.to);
  if (!pursued || !from || !to) return;
  if (launchPursuit(context, from, to, PURSUIT.perJump) === 0) return;
  addLog(context.state, `Agents are chasing you from sector ${from.id} into ${to.id}!`);
}

function update(context: MechanicContext): void {
  const { phase, pursuit } = context.state;
  if (phase !== 'running') return abandon(context);
  cascade(context);
  for (const runner of pursuit.runners) advance(context, runner);
}

/** Agents visibly cross window boundaries to follow the squad or the swarm. */
export function registerCrossSectorPursuit(context: MechanicContext): void {
  context.bus.on('squadRouted', (jump) => chase(context, jump));
  context.bus.on('smithProtocolStart', () => {
    context.state.pursuit.cascadeTicks = seconds(1);
  });
  context.bus.on('tick', () => update(context));
}
