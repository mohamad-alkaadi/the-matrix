import { STATUS } from '../src/config/status.ts';
import { createSimulation, type Simulation } from '../src/engine/createSimulation.ts';
import { placeMember } from '../src/entities/squadOps.ts';
import { leaderEntity } from '../src/entities/squadQueries.ts';
import type { Action } from '../src/types/events.ts';
import type { Member } from '../src/types/state.ts';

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

/** Adds a travelling follower (or a guard) to the squad in its current sector. */
export function addFollower(sim: Simulation, guard = false): Member {
  const { state } = sim.context;
  const member: Member = {
    id: state.nextMemberId++, name: `T${state.nextMemberId}`, stealth: 0.5, noise: 10,
    capability: 50, sectorId: 0, garrisoned: guard, isLeader: false,
  };
  state.squad.members.push(member);
  placeMember(sim.context, member, state.sectors[state.squad.sectorId - 1]!);
  return member;
}

/** Makes the first Agent in sector 1 attack the leader and win. */
export function defeatLeader(sim: Simulation): void {
  const { context } = sim;
  const sector = context.state.sectors[0]!;
  const agent = sector.entities.find((e) => e.status === STATUS.agent)!;
  const target = leaderEntity(context.state)!;
  const rng = context.rng;
  context.rng = () => 0.999;
  context.bus.emit('agentCollision', { sectorId: 1, agent, target });
  context.rng = rng;
}
