import { SWARM } from '../config/endgame.ts';
import { seconds } from '../config/simulation.ts';
import { takeCasualty } from '../entities/casualties.ts';
import { addLog } from '../entities/stateOps.ts';
import { protectionLevel } from '../entities/swarmQueries.ts';
import type { MechanicContext } from '../types/mechanic.ts';

/** Escorts die defending the leader; unguarded squads lose their outposts first. */
function assault(context: MechanicContext): void {
  const level = protectionLevel(context.state);
  if (level === 'shield') return;
  if (level === 'none') {
    takeCasualty(context, true, 'The swarm broke through');
  } else if (context.rng() < SWARM.escortBreachChance) {
    takeCasualty(context, false, 'The swarm tore into your escort');
  } else {
    addLog(context.state, 'Your escort held off the swarm.');
  }
}

function countdown(context: MechanicContext): void {
  const { smith, phase } = context.state;
  if (!smith.active || phase !== 'running' || --smith.assaultTicks > 0) return;
  smith.assaultTicks = seconds(SWARM.assaultSeconds);
  assault(context);
}

/** Periodic Smith attacks that demand a shield or an escort. */
export function registerSwarmAssault(context: MechanicContext): void {
  context.bus.on('smithProtocolStart', () => {
    context.state.smith.assaultTicks = seconds(SWARM.assaultSeconds);
  });
  context.bus.on('tick', () => countdown(context));
}
