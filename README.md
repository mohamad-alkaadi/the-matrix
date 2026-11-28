# The Matrix: Multi-Terminal Simulation

A terminal strategy game. You command a small rebel squad, push every sector of
the Matrix toward collapse, and try to find The One without being told who it is.

## Architecture

- **Master process:** your terminal. It runs the simulation engine, tracks Global
  Stability, handles squad routing and extraction, and draws the Analytical
  Command View.
- **Sector workers:** 1 to 10 separate OS terminal windows. Each draws ANSI rain
  in which every column is a live entity in that sector.
- **Transport:** compact line frames over `node:net`, using a Unix domain socket
  (`/tmp/matrix-sim.sock`) on Linux and macOS or a named pipe
  (`\\.\pipe\matrix-sim`) on Windows. One simulation can run at a time.
- **Extensibility:** each rule is its own module in `src/mechanics/`, subscribed
  to a typed event bus. Tuning values live in `src/config/`.

## Requirements

- Node.js 20.11 or newer
- A terminal with ANSI 256-colour support
- To open sector windows:
  - **Linux:** `gnome-terminal`, `kitty`, `alacritty`, `xterm`, `konsole`,
    `ptyxis` or `x-terminal-emulator`, or `tmux` with `--tmux`
  - **macOS:** Terminal.app or iTerm2, or `tmux` with `--tmux`
  - **Windows:** Windows Terminal (`wt.exe`), falling back to PowerShell

The macOS, Windows and tmux launchers have had less real-world testing than the
Linux desktop path.

### Memory

The target is a machine with less than 8 GB of RAM. Each sector worker runs with
a 48 MB heap cap and uses about 50 MB RSS, within a 55 MB ceiling (Node 24
baseline), so ten windows' workers stay around 500 MB. That figure excludes the
terminal emulator and the master process.

## Quick start

```bash
npm install
```

```bash
npx tsx src/index.ts --sectors 4
```

Run the sectors as tmux panes instead of windows (Linux and macOS). The command
view shows how to attach to them:

```bash
npx tsx src/index.ts --sectors 4 --tmux
```

Type check, 25-line function check and tests:

```bash
npm run verify
```

Measure the memory of ten real workers (Linux only):

```bash
npm run soak
```

## How a run works

1. Pick an operator (`1`-`5`), then a sector to deploy into.
2. Scan for gold candidates and recruit them. Watch the `BIO` pulse in the sector
   window before you commit.
3. An anomaly will eventually appear. Its identity stays `UNVERIFIED`; all you get
   is a signal: `DORMANT`, `RISING`, `SURGING` or `AWAKENED [F]`. Not every
   anomaly gets all the way there.
4. Defeated Agents only take an anomaly so far. Drive a sector into Limbo to push
   further.
5. Global disruption stops at the 80% wall unless an anomaly can breach it.
   Breaching it starts the Smith Protocol: survive the siege, then take every
   sector to 0% stability.

The debrief at the end of a run reveals each anomaly's true identity, power, cap
and fate.

## Controls

Keys work in the command view and in any sector window.

| Key | Action |
| --- | --- |
| `1`-`5` | Choose your operator at the start |
| `1`-`9`, `0` | Deploy or route the squad to a sector (`0` is sector 10) |
| `A` / `D`, `←` / `→` | Move the leader one column |
| `W`, `↑` | Sprint |
| `S`, `↓`, `Space` | Hold position (toggle) |
| `Enter` | Scan for a candidate; press again to recruit |
| `X` | Release the revealed candidate |
| `E` | Ring a payphone; walk the leader onto it to jack out |
| `G` / `R` | Leave the noisiest follower on guard / recall guards here |
| `B`, then sector | Signal Scramble: blind that sector's Agents (40 bandwidth) |
| `H`, then sector | Emergency Hardline: nearby payphone for your squad's sector (60 bandwidth) |
| `F` | Code Shockwave (needs `AWAKENED [F]`) |
| `P` | Pause |
| `N` | Restart, once the run has ended |
| `Q`, `Ctrl+C` | Quit (`Ctrl+C` and `Q` close the sector windows too) |

## Entity colours

Each rain column in a sector window is one entity.

| Colour | Head | Entity |
| --- | --- | --- |
| Green | rain glyph | Human |
| Blue, highlighted | `@` | Your squad leader |
| Blue | `R` | Rebel teammate |
| Gold | `?` | Revealed candidate |
| White-gold | `O` | The anomaly |
| Red | rain glyph | Agent (including Smith clones) |
| Orange | `!` | Agent in high-alert pursuit between sectors |
| Grey | rain glyph | Human lost in Limbo |
| Cyan, blinking | `H` | Ringing payphone |
