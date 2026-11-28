import { RADAR } from '../config/radar.ts';
import { seconds } from '../config/simulation.ts';
import { STATUS } from '../config/status.ts';
import { findEntity } from '../entities/sectorQueries.ts';
import { releasePending } from '../entities/squadOps.ts';
import { hasOpenSlot, leaderEntity } from '../entities/squadQueries.ts';
import { addLog, findSector, isLive } from '../entities/stateOps.ts';
import type { Entity } from '../types/entity.ts';
import type { PlayerCommand } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

function nearestCandidate(sector: Sector, column: number): Entity | undefined {
  for (let d = 0; d <= RADAR.scanRange; d++) {
    const left = sector.entities[column - d];
    if (left?.hiddenCandidate) return left;
    const right = sector.entities[column + d];
    if (right?.hiddenCandidate) return right;
  }
  return undefined;
}

function reveal(context: MechanicContext, sector: Sector, column: number): void {
  const target = nearestCandidate(sector, column);
  if (!target) {
    sector.scanFreezeTicks = seconds(RADAR.missSeconds);
    context.state.squad.trace = Math.min(100, context.state.squad.trace + RADAR.missTrace);
    addLog(context.state, 'Scan found only static.');
    return;
  }
  target.status = STATUS.candidate;
  target.hiddenCandidate = false;
  context.state.squad.pendingTargetId = target.id;
  sector.scanFreezeTicks = seconds(RADAR.revealSeconds);
  addLog(context.state, `Candidate revealed in sector ${sector.id}. ENTER to recruit.`);
  context.bus.emit('candidateRevealed', { sectorId: sector.id, entity: target });
}

function attempt(context: MechanicContext, sector: Sector): void {
  const { squad } = context.state;
  const entity = findEntity(sector, squad.pendingTargetId);
  if (!entity || !hasOpenSlot(context.state)) {
    addLog(context.state, 'Squad is full: target released.');
    releasePending(context);
    return;
  }
  squad.pendingTargetId = 0;
  sector.scanFreezeTicks = 0;
  context.bus.emit('recruitAttempt', { sectorId: sector.id, entity, resolved: false });
}

function handle(context: MechanicContext, command: PlayerCommand): void {
  if (!isLive(context.state)) return;
  if (command.action === 'RELEASE') releasePending(context);
  const leader = leaderEntity(context.state);
  if (command.action !== 'SCAN' || !leader) return;
  context.bus.emit('freezeScan', { sectorId: context.state.squad.sectorId, column: leader.column });
}

function thaw(context: MechanicContext): void {
  const { squad } = context.state;
  for (const sector of context.state.sectors) {
    if (sector.scanFreezeTicks === 0) continue;
    sector.scanFreezeTicks--;
    const expired = sector.scanFreezeTicks === 0 && sector.id === squad.sectorId;
    if (expired && squad.pendingTargetId > 0) releasePending(context);
  }
}

/** ENTER: freeze the rain and reveal a target in gold; ENTER again to recruit. */
export function registerScan(context: MechanicContext): void {
  context.bus.on('command', (command) => handle(context, command));
  context.bus.on('tick', () => thaw(context));
  context.bus.on('freezeScan', ({ sectorId, column }) => {
    const sector = findSector(context.state, sectorId);
    if (!sector) return;
    if (context.state.squad.pendingTargetId > 0) attempt(context, sector);
    else reveal(context, sector, column);
  });
}
