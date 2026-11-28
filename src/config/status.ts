import type { EntityStatus } from '../types/entity.ts';

export const STATUS: Readonly<Record<
  'human' | 'rebel' | 'agent' | 'candidate' | 'neo' | 'limbo' | 'leader', EntityStatus
>> = {
  human: 0,
  rebel: 1,
  agent: 2,
  candidate: 3,
  neo: 4,
  limbo: 5,
  leader: 6,
};
