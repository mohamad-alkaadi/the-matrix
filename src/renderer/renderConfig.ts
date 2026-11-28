import { KEYMAP, WORKER_HELP } from '../config/controls.ts';
import { FRAME_FLAG_LABELS, FRAME_FLAG_SHORT_LABELS } from '../config/ipc.ts';
import { PAYPHONE } from '../config/extraction.ts';
import { HEAD_GLYPHS, PAYPHONE_COLORS, RAIN_GLYPHS, STATUS_COLORS, TRAIL, UI } from '../config/palette.ts';
import { SECTOR_WIDTH, WORLD_HEIGHT } from '../config/simulation.ts';
import { TELL_FRAMES } from '../config/tells.ts';
import type { RenderConfig } from '../types/ipc.ts';

export function buildRenderConfig(): RenderConfig {
  return {
    sectorWidth: SECTOR_WIDTH,
    worldHeight: WORLD_HEIGHT,
    colors: STATUS_COLORS,
    statusLineColor: UI.statusLine,
    headGlyphs: HEAD_GLYPHS,
    glyphBase: RAIN_GLYPHS.base,
    glyphCount: RAIN_GLYPHS.count,
    trailMin: TRAIL.min,
    trailMax: TRAIL.max,
    keymap: KEYMAP,
    help: WORKER_HELP,
    flagLabels: FRAME_FLAG_LABELS,
    flagShortLabels: FRAME_FLAG_SHORT_LABELS,
    payphoneGlyph: PAYPHONE.glyph,
    payphoneColors: PAYPHONE_COLORS,
    payphoneBlinkTicks: PAYPHONE.blinkTicks,
    tells: TELL_FRAMES,
  };
}
