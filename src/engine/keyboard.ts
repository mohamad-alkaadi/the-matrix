import { KEYMAP } from '../config/controls.ts';

function emit(input: string, onToken: (token: string) => void): void {
  const token = KEYMAP[input];
  if (token) onToken(token);
}

/** Reads raw keys from the master terminal. Returns a function that restores it. */
export function listenForKeys(onToken: (token: string) => void): () => void {
  const { stdin } = process;
  if (!stdin.isTTY) return () => undefined;
  const onData = (chunk: string): void => {
    if (chunk.startsWith('\x1b')) emit(chunk, onToken);
    else for (const char of chunk) emit(char, onToken);
  };
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.on('data', onData);
  return () => {
    stdin.off('data', onData);
    stdin.setRawMode(false);
    stdin.pause();
  };
}
