---
name: low-ram-ansi-renderer
description: Build or optimize terminal ANSI rain renderers, IPC socket transport, and cross-platform terminal spawners for systems with under 8 GB RAM.
---

# Low-RAM ANSI Renderer & Cross-Platform Spawner Rules

1. **Process Isolation & Memory Ceiling:**
   - `sectorRainWorker.ts` must import **only** built-in `node:*` modules (`node:net`, `node:process`) and pure type definitions.
   - Always pass `NODE_OPTIONS="--max-old-space-size=48"` in the environment when spawning worker terminals.

2. **Flicker-Free Single-Write Rendering:**
   - Hide the cursor on startup (`\x1b[?25l`) and restore it on exit (`\x1b[?25h`).
   - Maintain a flat grid buffer (`cols * rows`) of character codes and ANSI color codes.
   - Diff the current frame against the previous frame; build a single output string containing cursor jumps (`\x1b[row;colH`) only for changed cells and flush with one `process.stdout.write()`.

3. **Compact IPC Frames:**
   - Master broadcasts only minimal delta/entity coordinates per sector (`id, x, y, speed, status, glyph`) over `node:net` (Unix socket on POSIX, Named Pipe on Windows) delimited by `\n`.
   - Workers send back only lightweight keyboard input events (`MOVE`, `PAUSE`, `FREEZE_SCAN`, `EXTRACT`).

4. **Cross-Platform Terminal Launching (`src/spawner/`):**
   - **Windows (`win32`):** Use `wt.exe` (Windows Terminal) if available, falling back to `Start-Process powershell -ArgumentList "-NoExit", "-Command", ...`.
   - **macOS (`darwin`):** Use `osascript` to open new Terminal.app or iTerm2 windows running the worker command.
   - **Linux (`linux`):** Support `--tmux` pane splitting first if requested; otherwise probe `gnome-terminal`, `kitty`, `alacritty`, and `xterm`.
