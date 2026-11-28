import { unlinkSync } from 'node:fs';
import { createServer, type Server, type Socket } from 'node:net';
import { IPC } from '../config/ipc.ts';
import type { WorkerMessage } from '../types/ipc.ts';
import { SHUTDOWN_LINE } from './frameCodec.ts';
import { listenExclusive } from './listen.ts';
import { openWorkerLink, sendToLink, type WorkerLink } from './workerLink.ts';

export interface IpcHandlers {
  sectors: number;
  initLine: string;
  onKey(token: string): void;
  onConnect(sectorId: number): void;
  onDisconnect(sectorId: number): void;
}

export class IpcServer {
  private readonly server: Server;
  private readonly sockets = new Set<Socket>();
  private readonly workers = new Map<number, WorkerLink>();
  private readonly handlers: IpcHandlers;
  private path = '';

  constructor(handlers: IpcHandlers) {
    this.handlers = handlers;
    this.server = createServer((socket) => this.accept(socket));
  }

  async listen(path: string): Promise<void> {
    await listenExclusive(this.server, path);
    this.path = path;
  }

  send(sectorId: number, line: string): void {
    const link = this.workers.get(sectorId);
    if (link) sendToLink(link, line);
  }

  isConnected(sectorId: number): boolean {
    return this.workers.has(sectorId);
  }

  /** Asks workers to exit, waits briefly, then kills stragglers and removes the socket. */
  async close(): Promise<void> {
    const closed = new Promise<void>((resolve) => this.server.close(() => resolve()));
    for (const socket of this.sockets) socket.end(SHUTDOWN_LINE);
    const timer = setTimeout(() => this.disposeSync(), IPC.shutdownGraceMs);
    await closed;
    clearTimeout(timer);
    this.disposeSync();
  }

  /** Last resort cleanup, safe to call from a process "exit" handler. */
  disposeSync(): void {
    for (const link of this.workers.values()) killQuietly(link.pid);
    this.workers.clear();
    for (const socket of this.sockets) socket.destroy();
    if (this.path && process.platform !== 'win32') unlinkQuietly(this.path);
    this.path = '';
  }

  private accept(socket: Socket): void {
    this.sockets.add(socket);
    const link = openWorkerLink(socket, (from, message) => this.receive(from, message));
    socket.on('close', () => this.drop(link));
  }

  private receive(link: WorkerLink, message: WorkerMessage): void {
    if (message.kind === 'key') {
      if (link.sectorId > 0) this.handlers.onKey(message.token);
      return;
    }
    const { sectorId, pid } = message;
    if (sectorId < 1 || sectorId > this.handlers.sectors || this.workers.has(sectorId)) {
      link.socket.end(SHUTDOWN_LINE);
      return;
    }
    Object.assign(link, { sectorId, pid });
    this.workers.set(sectorId, link);
    sendToLink(link, this.handlers.initLine);
    this.handlers.onConnect(sectorId);
  }

  private drop(link: WorkerLink): void {
    this.sockets.delete(link.socket);
    if (this.workers.get(link.sectorId) !== link) return;
    this.workers.delete(link.sectorId);
    this.handlers.onDisconnect(link.sectorId);
  }
}

function killQuietly(pid: number): void {
  try {
    process.kill(pid, 'SIGTERM');
  } catch {
    // The worker already exited.
  }
}

function unlinkQuietly(path: string): void {
  try {
    unlinkSync(path);
  } catch {
    // Already removed by server.close().
  }
}
