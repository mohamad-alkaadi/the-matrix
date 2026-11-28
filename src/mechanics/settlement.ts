import type { MechanicContext } from '../types/mechanic.ts';

/** Applies the tick's accumulated flux so competing sources net out before clamping. */
export function registerSettlement(context: MechanicContext): void {
  context.bus.on('tick', () => {
    for (const sector of context.state.sectors) {
      sector.disruption = Math.max(0, Math.min(100, sector.disruption + sector.flux));
      sector.flux = 0;
    }
  });
}
