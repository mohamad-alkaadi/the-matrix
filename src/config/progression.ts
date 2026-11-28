/** How a Standard Neo climbs toward breaching and shielding power. */
export const NEO_PROGRESSION = {
  /** Granted once per sector that falls into Limbo while this Neo lives. */
  limboGain: 10,
  /** Granted for every Agent defeated or absorbed in the Neo's sector. */
  agentGain: 5,
} as const;

export const SHOCKWAVE = {
  /** Standard Neo power that unlocks the ability; Prime Neo always has it. */
  unlockPower: 80,
  freezeSeconds: 4,
  cooldownSeconds: 15,
  /** During the siege, Smiths within this many columns of the Neo shatter. */
  shatterRadius: 3,
} as const;
