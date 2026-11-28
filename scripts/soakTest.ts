/**
 * Headless soak: one engine and IPC server feeding 10 real sector workers,
 * sampling every worker's resident memory once a second. Linux only (/proc).
 * Usage: npm run soak -- [--seconds 60] [--heap 40]
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { WORKER } from '../src/config/ipc.ts';
import { MAX_SECTORS, TICK_MS } from '../src/config/simulation.ts';
import { createSimulation, type Simulation } from '../src/engine/createSimulation.ts';
import { encodeFrame, encodeInit } from '../src/ipc/frameCodec.ts';
import { IpcServer } from '../src/ipc/ipcServer.ts';
import { buildRenderConfig } from '../src/renderer/renderConfig.ts';
import { buildWorkerLaunch } from '../src/spawner/workerCommand.ts';
import { prepareWorkerScript, type WorkerScript } from '../src/spawner/workerScript.ts';
import type { WorkerLaunch } from '../src/types/spawner.ts';

const CEILING_MB = 55;
/** Samples before this are start-up noise. */
const WARMUP_SECONDS = 10;
/** Largest rise between the early and late medians still counted as flat. */
const FLAT_MB = 1.5;

interface Worker {
  child: ChildProcess;
  bytes: number;
  samples: number[];
  peak: number;
}

function option(name: string, fallback: number): number {
  const index = process.argv.indexOf(name);
  return index >= 0 ? Number(process.argv[index + 1]) : fallback;
}

/** The production launch, with only the heap cap swapped. */
function withHeap(launch: WorkerLaunch, heap: string): WorkerLaunch {
  const argv = launch.argv.map((arg) => (arg === WORKER.heapOption ? heap : arg));
  return { ...launch, argv, env: { NODE_OPTIONS: heap } };
}

function startWorker(launch: WorkerLaunch): Worker {
  const [command = '', ...args] = launch.argv;
  const child = spawn(command, args, {
    env: { ...process.env, ...launch.env }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const worker: Worker = { child, bytes: 0, samples: [], peak: 0 };
  child.stdout?.on('data', (chunk: Buffer) => {
    worker.bytes += chunk.length;
  });
  return worker;
}

function memoryMb(pid: number, field: 'VmRSS' | 'VmHWM'): number {
  const status = readFileSync(`/proc/${pid}/status`, 'utf8');
  const match = new RegExp(`${field}:\\s+(\\d+) kB`).exec(status);
  if (!match) throw new Error(`No ${field} for worker ${pid}.`);
  return Number(match[1]) / 1024;
}

function sample(workers: Worker[]): void {
  for (const worker of workers) {
    const { pid, exitCode } = worker.child;
    if (pid === undefined || exitCode !== null) throw new Error('A worker exited early.');
    worker.samples.push(memoryMb(pid, 'VmRSS'));
    worker.peak = memoryMb(pid, 'VmHWM');
  }
}

/** Deploys a squad so the full rule set runs while frames stream. */
function startSimulation(): Simulation {
  const simulation = createSimulation(MAX_SECTORS, 7);
  simulation.engine.dispatch({ action: 'DIGIT', value: 1 });
  simulation.engine.dispatch({ action: 'DIGIT', value: 1 });
  return simulation;
}

function startServer(): IpcServer {
  return new IpcServer({
    sectors: MAX_SECTORS, initLine: encodeInit(buildRenderConfig()),
    onKey: () => undefined, onConnect: () => undefined, onDisconnect: () => undefined,
  });
}

function broadcast(simulation: Simulation, server: IpcServer): void {
  simulation.engine.step();
  const { state } = simulation.context;
  for (const sector of state.sectors) server.send(sector.id, encodeFrame(state, sector));
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Prints one worker's figures and returns whether it stayed flat and capped. */
function report(worker: Worker, index: number): boolean {
  const steady = worker.samples.slice(WARMUP_SECONDS);
  const third = Math.max(1, Math.floor(steady.length / 3));
  const early = median(steady.slice(0, third));
  const late = median(steady.slice(-third));
  const passed = late - early <= FLAT_MB && worker.peak <= CEILING_MB && worker.bytes > 0;
  console.log(`S${String(index + 1).padEnd(3)} early ${early.toFixed(1)}  late ${late.toFixed(1)}`
    + `  growth ${(late - early).toFixed(1)}  peak ${worker.peak.toFixed(1)} MB`
    + `  drawn ${(worker.bytes / 1024 / 1024).toFixed(1)} MB  ${passed ? 'ok' : 'FAIL'}`);
  return passed;
}

async function soak(workers: Worker[], server: IpcServer, duration: number): Promise<void> {
  for (let second = 0; second < duration; second++) {
    await sleep(1000);
    sample(workers);
  }
  for (let id = 1; id <= MAX_SECTORS; id++) {
    if (!server.isConnected(id)) throw new Error(`Sector ${id} never stayed connected.`);
  }
  const results = workers.map(report);
  if (results.includes(false)) process.exitCode = 1;
}

function launchWorkers(socket: string, script: WorkerScript, heap: string): Worker[] {
  return Array.from({ length: MAX_SECTORS }, (_, i) =>
    startWorker(withHeap(buildWorkerLaunch(i + 1, socket, script), heap)));
}

async function main(): Promise<void> {
  if (process.platform !== 'linux') throw new Error('The soak test reads /proc: Linux only.');
  const duration = option('--seconds', 60);
  if (!(duration >= WARMUP_SECONDS + 3)) throw new Error('--seconds must be at least 13.');
  const heapMb = option('--heap', 0);
  const heap = heapMb > 0 ? `--max-old-space-size=${heapMb}` : WORKER.heapOption;
  const folder = mkdtempSync(join(tmpdir(), 'matrix-soak-'));
  const socket = join(folder, 'soak.sock');
  const server = startServer();
  await server.listen(socket);
  const script = prepareWorkerScript();
  const simulation = startSimulation();
  const timer = setInterval(() => broadcast(simulation, server), TICK_MS);
  const workers = launchWorkers(socket, script, heap);
  console.log(`${MAX_SECTORS} workers, ${duration}s, ${heap}`);
  try {
    await soak(workers, server, duration);
  } finally {
    clearInterval(timer);
    await server.close();
    for (const worker of workers) worker.child.kill();
    script.dispose();
    rmSync(folder, { recursive: true, force: true });
  }
}

await main();
