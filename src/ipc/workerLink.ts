import type { Socket } from 'node:net';
import { IPC } from '../config/ipc.ts';
import type { WorkerMessage } from '../types/ipc.ts';
import { parseWorkerMessage } from './frameCodec.ts';
import { createLineSplitter } from './lineSplitter.ts';

export interface WorkerLink {
  socket: Socket;
  sectorId: number;
  pid: number;
}

/** Wires one accepted socket; `onMessage` receives only well formed messages. */
export function openWorkerLink(
  socket: Socket,
  onMessage: (link: WorkerLink, message: WorkerMessage) => void,
): WorkerLink {
  const link: WorkerLink = { socket, sectorId: 0, pid: 0 };
  const consume = createLineSplitter((line) => {
    const message = parseWorkerMessage(line);
    if (message) onMessage(link, message);
  }, IPC.maxLineLength);
  socket.setEncoding('utf8');
  socket.on('data', (chunk: string) => consume(chunk));
  socket.on('error', () => socket.destroy());
  return link;
}

/** Drops the line when the worker is not draining, so memory stays bounded. */
export function sendToLink(link: WorkerLink, line: string): void {
  if (link.socket.destroyed || link.socket.writableLength > IPC.maxBacklogBytes) return;
  link.socket.write(line);
}
