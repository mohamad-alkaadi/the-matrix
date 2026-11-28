import { IPC } from '../config/ipc.ts';

export function socketPath(platform: NodeJS.Platform = process.platform): string {
  return platform === 'win32' ? IPC.windowsPath : IPC.posixPath;
}
