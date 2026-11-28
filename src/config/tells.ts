import { UI } from './palette.ts';

export interface TellFrame {
  text: string;
  color: string;
}

const calm = (dot: string): TellFrame => ({ text: ` BIO ${dot} `, color: UI.statusLine });
const flare = (dot: string): TellFrame => ({ text: ` BIO ${dot} `, color: UI.statusLineAlarm });

/** An even swell and fade: the mind can take the truth. */
export const STABLE_TELL: readonly TellFrame[] = [calm('·'), calm('•'), calm('●'), calm('•')];

/** An irregular, red-tinted stutter: this mind may snap. */
export const UNSTABLE_TELL: readonly TellFrame[] = [
  calm('•'), flare('●'), calm(' '), calm('•'), calm('●'), flare('·'), flare('●'),
  calm('·'), calm(' '), flare('•'), calm('●'),
];

/** Frame code n on the wire is TELL_FRAMES[n - 1]. */
export const TELL_FRAMES: readonly TellFrame[] = [...STABLE_TELL, ...UNSTABLE_TELL];

export const TELL_STEP_TICKS = 3;
