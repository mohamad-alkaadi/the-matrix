const letters: Record<string, string> = {
  a: 'LEFT', d: 'RIGHT', w: 'SPRINT', s: 'HOLD', ' ': 'HOLD', x: 'RELEASE',
  e: 'EXTRACT', b: 'SCRAMBLE', h: 'HARDLINE', f: 'SHOCKWAVE', g: 'GARRISON', r: 'RECALL', p: 'PAUSE', n: 'RESTART', q: 'QUIT',
};

function buildKeymap(): Record<string, string> {
  const keymap: Record<string, string> = {
    '\r': 'SCAN', '\n': 'SCAN', '\x03': 'QUIT',
    '\x1b[D': 'LEFT', '\x1b[C': 'RIGHT', '\x1b[A': 'SPRINT', '\x1b[B': 'HOLD',
  };
  for (const [key, token] of Object.entries(letters)) {
    keymap[key] = token;
    keymap[key.toUpperCase()] = token;
  }
  for (let digit = 0; digit <= 9; digit++) keymap[String(digit)] = `DIGIT${digit}`;
  return keymap;
}

export const KEYMAP: Record<string, string> = buildKeymap();

export const WORKER_HELP = 'ENTER scan  Q quit';

export const COMMAND_HELP: string[] = [
  'A/D or ←/→ move   W/↑ sprint   S/↓/SPACE freeze in place   ENTER scan, ENTER again recruit',
  'X release target   1-9,0 route squad to sector   E ring payphone   G guard   R recall   P pause   Q quit',
  'B then sector: Signal Scramble   H then sector: Emergency Hardline   (sector 0 means ten)',
  'F: Code Shockwave (Neo at power 80+) freezes his sector\'s Agents or shatters nearby Smiths',
];
