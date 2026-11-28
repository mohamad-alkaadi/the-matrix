export interface WorkerLaunch {
  sectorId: number;
  title: string;
  /** Executable followed by its arguments. */
  argv: string[];
  env: Record<string, string>;
}

export interface TerminalSpawner {
  readonly name: string;
  open(launch: WorkerLaunch): void;
  /** Closes anything the workers' own exit would leave behind. Must be synchronous. */
  dispose(): void;
  /** Optional hint shown to the player, e.g. how to attach to tmux. */
  readonly hint?: string;
}

export interface CliOptions {
  sectors: number;
  tmux: boolean;
}
