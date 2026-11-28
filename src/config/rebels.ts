import type { RebelProfile } from '../types/state.ts';

export const STARTING_PROFILES: readonly RebelProfile[] = [
  { name: 'Morpheus', title: 'Mentor: high stealth, low noise', stealth: 0.9, noise: 8, capability: 55 },
  { name: 'Trinity', title: 'Infiltrator: lethal and quick', stealth: 0.6, noise: 16, capability: 80 },
  { name: 'Niobe', title: 'Captain: balanced', stealth: 0.7, noise: 13, capability: 65 },
  { name: 'Ghost', title: 'Gunman: quiet marksman', stealth: 0.8, noise: 11, capability: 58 },
  { name: 'Switch', title: 'Breacher: loud and strong', stealth: 0.35, noise: 24, capability: 92 },
];

export const RECRUIT_NAMES: readonly string[] = [
  'Apoc', 'Dozer', 'Tank', 'Mouse', 'Link', 'Sparks', 'Roland', 'Ajax',
  'Binary', 'Vector', 'Cipher', 'Hex', 'Nova', 'Quill', 'Rook', 'Sable',
];

export const SQUAD = {
  /** Leader, recruits and a living anomaly together. */
  maxMembers: 5,
  /** A teammate's noise is this share of their capability. */
  noisePerCapability: 0.3,
  teammateStealth: 0.5,
  sprintSeconds: 1.5,
  sprintScale: 3,
  transitSeconds: 3,
} as const;

export const CANDIDATES = {
  perSector: 3,
  replenishSeconds: 6,
  minCapability: 20,
  maxCapability: 95,
  maxIntelligence: 10,
} as const;
