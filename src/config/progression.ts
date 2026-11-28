/** How a Standard Neo climbs toward breaching and shielding power. */
export const NEO_PROGRESSION = {
  /** Granted once per sector that falls into Limbo while this Neo lives. */
  limboGain: 10,
  /**
   * The whole reward for every Agent defeated or absorbed in the Neo's sector;
   * TIERS.standard.gain stays 0 so a clash win is not paid twice.
   */
  agentGain: 5,
  /**
   * Agents alone cannot lift a Standard Neo past this, which sits below the
   * breach power. Each decoded sector raises the cap by limboGain.
   */
  agentCap: 75,
} as const;

export const SHOCKWAVE = {
  /** Standard Neo power that unlocks the ability; Prime Neo always has it. */
  unlockPower: 80,
  freezeSeconds: 4,
  cooldownSeconds: 15,
  /** During the siege, Smiths within this many columns of the Neo shatter. */
  shatterRadius: 3,
} as const;
