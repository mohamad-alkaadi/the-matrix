# Matrix Multi-Terminal Simulation — Engineering Constitution

## 1. Project Identity & Core Loop

A cross-platform (Linux, macOS, Windows PowerShell) multi-terminal strategy simulation written in strict TypeScript and Node.js.

- **CLI Entry:** `npx tsx src/index.ts --sectors <1-10>` (optional `--tmux` fallback on Linux/macOS).
- **Master Process:** Runs the simulation engine, tracks Global Stability (0%–100%), manages squad routing/extraction, and renders the Analytical Command View.
- **Worker Processes (1 to 10):** Dedicated OS terminal windows rendering real-time ANSI Matrix rain where every column represents a live entity in that sector.

## 2. Strict Coding Standards (Mandatory)

- **Strict TypeScript:** `strict: true`, `noImplicitAny: true`, explicit return types on exported functions. Never use `any`.
- **25-Line Function Limit:** Every function or method MUST be **25 lines or fewer** with a single clear responsibility. Decompose complex logic into small, pure helper functions.
- **Modular Domain Layout:** Keep one primary responsibility per file inside `src/types/`, `src/config/`, `src/engine/`, `src/entities/`, `src/mechanics/`, `src/ipc/`, `src/spawner/`, and `src/renderer/`.
- **First-Principles Zero-Bloat:** Do NOT install heavy TUI libraries (`ink`, `blessed`, `react`, `chalk`, `lodash`). Use native Node.js modules (`node:net`, `node:child_process`, `node:os`) and raw ANSI escape sequences.

## 3. Low-Memory Budget (< 8 GB RAM Target)

The simulation must run smoothly with 10 concurrent terminal windows on machines with under 8 GB of total system RAM:

- **Worker Heap Cap:** Spawn every `sectorRainWorker.ts` child process with `NODE_OPTIONS="--max-old-space-size=48"` so each worker process stays within a verified ceiling of 55 MB RSS (Node 24 baseline). Check with `npm run soak`.
- **Zero-Allocation Hot Paths:** Never allocate large arrays, objects, or regexes inside the 20–30 FPS tick/render loops. Reuse pre-allocated buffers and mutate entity state in place.
- **Differential ANSI Rendering:** Buffer the full frame into a single string or `Buffer` and execute **one** `process.stdout.write()` per frame using cursor positioning (`\x1b[H`), skipping unchanged cells.
- **Native IPC:** Communicate between Master and Workers over Unix Domain Sockets (`/tmp/matrix-sim.sock`) on Linux/macOS and Named Pipes (`\\.\pipe\matrix-sim`) on Windows using compact serialized frames—never HTTP or heavy WebSocket servers.
- **Clean Process Lifecycle:** Trap `SIGINT`, `SIGTERM`, and `exit` to cleanly close sockets and terminate all spawned OS terminal windows so zero zombie processes remain.

## 4. Extensibility Architecture (Room for New Ideas)

Design every system so new mechanics, roles, or endgame events can be added without modifying the core tick loop:

- **Event-Driven Hook Bus (`src/engine/eventBus.ts`):** Core systems emit typed lifecycle events (`tick`, `entityMove`, `freezeScan`, `agentCollision`, `stabilityThreshold`, `sectorCollapsed`, `smithProtocolStart`).
- **Pluggable Mechanics (`src/mechanics/`):** Implement each gameplay rule (Hot/Cold Radar, `INT < 5` Agent conversion, Limbo state, Auto-Recovery, 80% Disruption Wall, Smith Protocol) as an independent module subscribing to the Event Bus.
- **Declarative Config (`src/config/`):** Keep all probabilities, thresholds, colors, and entity stats in centralized constant files for rapid balancing.
