import { TICK_MS, VIEW_EVERY_TICKS } from '../config/simulation.ts';
import { parseCommandToken } from '../ipc/commandToken.ts';
import { encodeFrame, encodeInit } from '../ipc/frameCodec.ts';
import { IpcServer } from '../ipc/ipcServer.ts';
import { composeCommandView } from '../renderer/commandView.ts';
import { LineScreen } from '../renderer/lineScreen.ts';
import { buildRenderConfig } from '../renderer/renderConfig.ts';
import type { TerminalSpawner } from '../types/spawner.ts';
import { createSimulation, type Simulation } from './createSimulation.ts';

/** Binds one running simulation to its worker links and the command view. */
export class MasterSession {
  readonly server: IpcServer;
  readonly screen = new LineScreen();
  readonly notices: string[] = [];
  spawner: TerminalSpawner | null = null;
  onQuit: () => void = () => undefined;
  private readonly simulation: Simulation;
  private timer: NodeJS.Timeout | undefined;
  private ticks = 0;

  constructor(sectors: number, seed: number) {
    this.simulation = createSimulation(sectors, seed);
    this.server = new IpcServer({
      sectors,
      initLine: encodeInit(buildRenderConfig()),
      onKey: (token) => this.press(token),
      onConnect: () => this.render(),
      onDisconnect: (id) => this.notify(`Sector ${id} window disconnected.`),
    });
  }

  start(): void {
    this.screen.enter();
    this.timer = setInterval(() => this.step(), TICK_MS);
    this.render();
  }

  press(token: string): void {
    const command = parseCommandToken(token);
    if (!command) return;
    if (command.action === 'QUIT') return this.onQuit();
    this.simulation.engine.dispatch(command);
    this.render();
  }

  notify(message: string): void {
    this.notices.push(message);
    if (this.notices.length > 3) this.notices.shift();
  }

  async shutdown(): Promise<void> {
    clearInterval(this.timer);
    await this.server.close();
    this.dispose();
  }

  dispose(): void {
    clearInterval(this.timer);
    this.server.disposeSync();
    this.spawner?.dispose();
    this.screen.leave();
  }

  private step(): void {
    const { state } = this.simulation.context;
    this.simulation.engine.step();
    for (const sector of state.sectors) {
      if (this.server.isConnected(sector.id)) this.server.send(sector.id, encodeFrame(state, sector));
    }
    if (++this.ticks % VIEW_EVERY_TICKS === 0) this.render();
  }

  private render(): void {
    if (this.timer === undefined) return;
    this.screen.draw(composeCommandView(this.simulation.context.state, {
      isLinked: (id) => this.server.isConnected(id),
      notices: this.notices,
      rows: process.stdout.rows,
    }));
  }
}
