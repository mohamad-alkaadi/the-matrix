/** Line level differential renderer for the master terminal. */
const ENTER = '\x1b[?1049h\x1b[?25l\x1b[?7l\x1b[2J';
const LEAVE = '\x1b[0m\x1b[?7h\x1b[?25h\x1b[?1049l';

export interface Output {
  readonly rows?: number;
  write(text: string): unknown;
}

export class LineScreen {
  private readonly output: Output;
  private shown: string[] = [];
  private active = false;

  constructor(output: Output = process.stdout) {
    this.output = output;
  }

  enter(): void {
    this.active = true;
    this.output.write(ENTER);
  }

  leave(): void {
    if (!this.active) return;
    this.active = false;
    this.output.write(LEAVE);
  }

  /** Forces a full repaint, e.g. after the terminal is resized. */
  invalidate(): void {
    this.shown = [];
    this.output.write('\x1b[0m\x1b[2J');
  }

  draw(lines: readonly string[]): void {
    const height = this.output.rows ?? 40;
    const count = Math.min(height, Math.max(lines.length, this.shown.length));
    let out = '';
    for (let i = 0; i < count; i++) {
      const line = lines[i] ?? '';
      if (line === this.shown[i]) continue;
      out += `\x1b[${i + 1};1H${line}\x1b[0m\x1b[K`;
      this.shown[i] = line;
    }
    if (out !== '') this.output.write(out);
  }
}
