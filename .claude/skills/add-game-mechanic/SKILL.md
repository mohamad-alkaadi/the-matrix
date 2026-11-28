---
name: add-game-mechanic
description: Implement or modify Matrix simulation mechanics, anomaly rules, rebel abilities, or endgame events while keeping the core engine modular and extensible.
---

# Adding a New Simulation Mechanic

Follow these steps whenever introducing a new gameplay feature or balancing rule:

1. **Declare Config First (`src/config/`):**
   - Put all numeric thresholds, probabilities, cooldowns, and color codes into a dedicated or existing config file. Never hardcode magic numbers inside logic files.

2. **Extend Types (`src/types/`):**
   - Add optional or typed fields to `Entity`, `SectorState`, or `SimulationEventMap` without breaking existing IPC packet layouts.

3. **Create an Isolated Mechanic Module (`src/mechanics/<mechanicName>.ts`):**
   - Export an initialization function (e.g., `registerSmithProtocol(bus, state)`) that listens to `EventBus` hooks (`tick`, `freezeScan`, `agentCollision`, `stabilityThreshold`).
   - Keep the core loop in `src/engine/simulationEngine.ts` untouched.

4. **Enforce Function & Memory Discipline:**
   - Every function in the new file must be **25 lines or fewer**.
   - Avoid creating temporary arrays/objects inside `tick` handlers; iterate over existing sector entity arrays in place.

5. **Wire Visual Feedback (`src/renderer/`):**
   - Map any new entity state to an existing or new ANSI color/glyph code in the worker renderer, and surface summary metrics in `commandView.ts`.
