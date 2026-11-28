import { DETECTION } from '../config/agents.ts';
import { seconds } from '../config/simulation.ts';
import { relocateSquad } from '../entities/squadOps.ts';
import { addLog, isLive } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function begin(context: MechanicContext): void {
  const { squad } = context.state;
  if (!isLive(context.state) || squad.sectorId === 0 || squad.extractTicks > 0) return;
  squad.extractTicks = seconds(DETECTION.extractSeconds);
  addLog(context.state, 'Extraction requested. Hold on...');
}

function progress(context: MechanicContext): void {
  const { squad } = context.state;
  if (squad.extractTicks === 0) return;
  squad.extractTicks--;
  if (squad.extractTicks > 0) return;
  relocateSquad(context, 0);
  squad.trace = 0;
  squad.lockdownTicks = 0;
  addLog(context.state, 'Squad extracted. Route to a sector to redeploy.');
}

/** Pulls the travelling squad off-grid after a short channel. */
export function registerExtraction(context: MechanicContext): void {
  context.bus.on('command', ({ action }) => {
    if (action === 'EXTRACT') begin(context);
  });
  context.bus.on('tick', () => progress(context));
}
