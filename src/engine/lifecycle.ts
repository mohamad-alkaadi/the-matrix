export interface LifecycleHooks {
  /** Graceful async teardown. */
  shutdown(): Promise<void>;
  /** Synchronous last resort, run on process exit. */
  dispose(): void;
}

function fail(error: unknown): void {
  process.exitCode = 1;
  process.stderr.write(`${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
}

/** Routes every way out of the process through one cleanup. Returns the quit function. */
export function trapLifecycle(hooks: LifecycleHooks): (error?: unknown) => void {
  let quitting = false;
  const quit = (error?: unknown): void => {
    if (quitting) return;
    quitting = true;
    void hooks.shutdown().catch(fail).finally(() => {
      if (error !== undefined) fail(error);
      process.exit();
    });
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => quit());
  process.on('uncaughtException', (error) => quit(error));
  process.on('exit', () => hooks.dispose());
  return quit;
}
