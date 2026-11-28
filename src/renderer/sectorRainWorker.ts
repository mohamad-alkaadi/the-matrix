/**
 * One sector window. A deliberately thin renderer: it imports only node builtins
 * and erased types so plain `node` can run it within the worker heap cap.
 * All rules live in the master; all colors and keys arrive in the init frame.
 */
import { createConnection, type Socket } from 'node:net';
import type { RenderConfig } from '../types/ipc.ts';

const HEADER = 5;
const RECORD = 6;
const MAX_VALUES = 1024;
const BLANK = 32;
const ENTER_SCREEN = '\x1b[?1049h\x1b[?25l\x1b[?7l\x1b[2J';
const LEAVE_SCREEN = '\x1b[0m\x1b[?7h\x1b[?25h\x1b[?1049l';

interface Grid {
  cols: number;
  rows: number;
  chars: Uint16Array;
  colors: Uint8Array;
  shownChars: Uint16Array;
  shownColors: Uint8Array;
  moves: string[];
}

const frame = new Int32Array(MAX_VALUES);
const glyphCache: string[] = [];
let valueCount = 0;
let config: RenderConfig | null = null;
let palette: string[] = [];
let grid = createGrid();
let blocked = false;
let statusKey = -1;
let statusLine = '';

function createGrid(): Grid {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  const size = cols * rows;
  const moves = Array.from({ length: size }, (_, i) =>
    `\x1b[${Math.floor(i / cols) + 1};${(i % cols) + 1}H`);
  return {
    cols, rows, moves,
    chars: new Uint16Array(size),
    colors: new Uint8Array(size),
    shownChars: new Uint16Array(size),
    shownColors: new Uint8Array(size),
  };
}

/** Parses comma separated non-negative integers into the preallocated buffer. */
function parseFrame(line: string): void {
  let value = 0;
  let count = 0;
  for (let i = 1; i <= line.length && count < MAX_VALUES; i++) {
    const code = i < line.length ? line.charCodeAt(i) : 44;
    if (code === 44) {
      frame[count++] = value;
      value = 0;
    } else {
      value = value * 10 + code - 48;
    }
  }
  valueCount = count;
}

function putCell(col: number, row: number, char: number, color: number): void {
  if (col < 0 || col >= grid.cols) return;
  const index = row * grid.cols + col;
  grid.chars[index] = char;
  grid.colors[index] = color;
}

/** Palette index 0 is blank; each status then owns head, body and tail shades. */
function shadeFor(status: number, depth: number, length: number): number {
  const shade = depth === 0 ? 0 : depth < length / 2 ? 1 : 2;
  return 1 + status * 3 + shade;
}

function screenColumn(column: number, settings: RenderConfig): number {
  const stride = Math.max(1, Math.floor(grid.cols / settings.sectorWidth));
  const margin = Math.max(0, Math.floor((grid.cols - stride * settings.sectorWidth) / 2));
  return margin + column * stride;
}

function cellGlyph(offset: number, row: number, settings: RenderConfig): number {
  const seed = (frame[offset] ?? 0) * 31 + row * 17 + (frame[offset + 5] ?? 0);
  return settings.glyphBase + (seed % settings.glyphCount);
}

function drawColumn(offset: number, settings: RenderConfig): void {
  const rainRows = Math.max(1, grid.rows - 1);
  const col = screenColumn(frame[offset + 1] ?? 0, settings);
  const head = Math.floor(((frame[offset + 2] ?? 0) * rainRows) / (settings.worldHeight * 10));
  const status = frame[offset + 4] ?? 0;
  const wanted = settings.trailMin + ((frame[offset + 3] ?? 0) >> 2);
  const length = Math.min(wanted, settings.trailMax, rainRows);
  const headGlyph = settings.headGlyphs[status] ?? '';
  for (let depth = 0; depth < length; depth++) {
    const row = (((head - depth) % rainRows) + rainRows) % rainRows;
    const fixed = depth === 0 && headGlyph !== '';
    const char = fixed ? headGlyph.charCodeAt(0) : cellGlyph(offset, row, settings);
    putCell(col, row, char, shadeFor(status, depth, length));
  }
}

/** First palette index after the per status shades: the status line color. */
function statusShade(settings: RenderConfig): number {
  return 1 + settings.colors.length * 3;
}

/** Index of the optional trailer: payphone column, payphone y, tell code. */
function trailerValue(settings: RenderConfig, index: number): number {
  const at = HEADER + settings.sectorWidth * RECORD + index;
  return at < valueCount ? (frame[at] ?? 0) : 0;
}

/** Centres the ringing glyph on its column, kept fully on screen. */
function drawPayphone(settings: RenderConfig): void {
  const column = trailerValue(settings, 0) - 1;
  if (column < 0) return;
  const text = settings.payphoneGlyph;
  const rainRows = Math.max(1, grid.rows - 1);
  const row = Math.floor((trailerValue(settings, 1) * rainRows) / (settings.worldHeight * 10));
  const centred = screenColumn(column, settings) - (text.length >> 1);
  const start = Math.max(0, Math.min(grid.cols - text.length, centred));
  const phase = Math.floor((frame[0] ?? 0) / settings.payphoneBlinkTicks) % 2;
  const color = statusShade(settings) + 1 + phase;
  for (let i = 0; i < text.length; i++) putCell(start + i, row, text.charCodeAt(i), color);
}

/** Overlays the biometric pulse at the right end of the status bar. */
function drawTell(settings: RenderConfig): void {
  const code = trailerValue(settings, 2);
  const tell = settings.tells[code - 1];
  if (!tell) return;
  const color = statusShade(settings) + 1 + settings.payphoneColors.length + code - 1;
  const start = grid.cols - tell.text.length;
  for (let i = 0; i < tell.text.length; i++) {
    putCell(start + i, grid.rows - 1, tell.text.charCodeAt(i), color);
  }
}

function flagText(labels: string[], separator: string): string {
  const flags = frame[4] ?? 0;
  let text = '';
  labels.forEach((label, bit) => {
    if (flags & (1 << bit)) text += `${separator}${label}`;
  });
  return text;
}

function radarBar(width: number): string {
  return '#'.repeat(Math.round(((frame[3] ?? 0) * width) / 100)).padEnd(width, '.');
}

/** Room left of the biometric pulse, which owns the right end of the bar. */
function statusWidth(settings: RenderConfig): number {
  return Math.max(0, grid.cols - (settings.tells[0]?.text.length ?? 0) - 1);
}

/** The most descriptive status text that fits; the compact form is cut if needed. */
function fitStatus(settings: RenderConfig): string {
  const width = statusWidth(settings);
  const stability = 100 - (frame[2] ?? 0);
  const help = ` | ${settings.help}`;
  const full = ` SECTOR ${frame[1]} | STABILITY ${stability}% | RADAR [${radarBar(10)}]`
    + flagText(settings.flagLabels, ' | ');
  if (full.length + help.length <= width) return full + help;
  if (full.length <= width) return full;
  const compact = ` S${frame[1]} ${stability}% R[${radarBar(5)}]`
    + flagText(settings.flagShortLabels, ' ');
  if (compact.length + help.length <= width) return compact + help;
  return compact.slice(0, width);
}

function drawStatus(settings: RenderConfig): void {
  const key = ((frame[2] ?? 0) * 101 + (frame[3] ?? 0)) * 2 ** settings.flagLabels.length + (frame[4] ?? 0);
  if (key !== statusKey) {
    statusKey = key;
    statusLine = fitStatus(settings);
  }
  const row = grid.rows - 1;
  const color = statusShade(settings);
  for (let col = 0; col < grid.cols; col++) {
    putCell(col, row, col < statusLine.length ? statusLine.charCodeAt(col) : BLANK, color);
  }
}

function compose(settings: RenderConfig): void {
  grid.chars.fill(BLANK);
  grid.colors.fill(0);
  const end = Math.min(valueCount, HEADER + settings.sectorWidth * RECORD);
  for (let at = HEADER; at + RECORD <= end; at += RECORD) drawColumn(at, settings);
  drawPayphone(settings);
  drawStatus(settings);
  drawTell(settings);
}

function glyph(code: number): string {
  return (glyphCache[code] ??= String.fromCharCode(code));
}

/** Writes only the cells that changed, in a single write. */
function flush(): void {
  let out = '';
  let previous = -2;
  let color = -1;
  for (let i = 0; i < grid.chars.length; i++) {
    const char = grid.chars[i] ?? BLANK;
    const shade = grid.colors[i] ?? 0;
    if (char === grid.shownChars[i] && shade === grid.shownColors[i]) continue;
    if (i !== previous + 1 || i % grid.cols === 0) out += grid.moves[i];
    if (shade !== color) out += palette[(color = shade)];
    out += glyph(char);
    grid.shownChars[i] = char;
    grid.shownColors[i] = shade;
    previous = i;
  }
  if (out !== '') write(out);
}

function write(out: string): void {
  if (process.stdout.write(out)) return;
  blocked = true;
  process.stdout.once('drain', () => {
    blocked = false;
  });
}

function render(): void {
  if (!config || blocked || valueCount < HEADER) return;
  compose(config);
  flush();
}

function applyInit(line: string): void {
  const settings = JSON.parse(line.slice(1)) as RenderConfig;
  palette = [
    '\x1b[0m', ...settings.colors.flat(), settings.statusLineColor,
    ...settings.payphoneColors, ...settings.tells.map((tell) => tell.color),
  ];
  config = settings;
}

/** Handles every complete line, then renders only the newest frame. */
function createReceiver(): (chunk: string) => void {
  let pending = '';
  return (chunk: string): void => {
    pending += chunk;
    let start = 0;
    let latest = '';
    for (let end = pending.indexOf('\n'); end >= 0; end = pending.indexOf('\n', start)) {
      const line = pending.slice(start, end);
      start = end + 1;
      if (line.startsWith('F')) latest = line;
      else if (line.startsWith('I')) applyInit(line);
      else if (line === 'Q') process.exit(0);
    }
    pending = pending.slice(start);
    if (latest === '') return;
    parseFrame(latest);
    render();
  };
}

function sendKey(socket: Socket, input: string): void {
  const token = config?.keymap[input];
  if (token) socket.write(`K ${token}\n`);
}

function forwardInput(socket: Socket, chunk: string): void {
  if (!config && chunk === '\x03') process.exit(0);
  if (chunk.startsWith('\x1b')) sendKey(socket, chunk);
  else for (const char of chunk) sendKey(socket, char);
}

function listenForKeys(socket: Socket): void {
  if (!process.stdin.isTTY) return;
  process.stdin.setRawMode(true);
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => forwardInput(socket, chunk));
}

function onResize(): void {
  grid = createGrid();
  statusKey = -1;
  process.stdout.write('\x1b[0m\x1b[2J');
  render();
}

function trapExit(): void {
  process.on('exit', () => process.stdout.write(LEAVE_SCREEN));
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
    process.on(signal, () => process.exit(0));
  }
  process.stdout.on('error', () => process.exit(0));
}

function readArgument(name: string): string {
  const index = process.argv.indexOf(name);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  if (value) return value;
  process.stderr.write(`sectorRainWorker: missing ${name}\n`);
  process.exit(1);
}

function main(): void {
  const path = readArgument('--socket');
  const sector = Number(readArgument('--sector'));
  trapExit();
  process.stdout.write(ENTER_SCREEN);
  process.stdout.on('resize', onResize);
  const socket = createConnection(path, () => socket.write(`H ${sector} ${process.pid}\n`));
  socket.setEncoding('utf8');
  const receive = createReceiver();
  socket.on('data', (chunk: string) => receive(chunk));
  socket.on('error', () => process.exit(1));
  socket.on('close', () => process.exit(0));
  listenForKeys(socket);
}

main();
