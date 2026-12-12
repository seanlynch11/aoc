import { Console } from "node:console";
import { openSync, writeSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { parentPort, workerData } from "node:worker_threads";

export type Job = {
  modulePath: string;
  part: "part1" | "part2";
  /** Samples that define an expected value for this part. */
  samples: { name: string; input: string; expected: unknown }[];
  /** When set, runs after all samples pass (or when there are none). */
  realInput?: string;
  /** Append console output here with synchronous writes from this thread. */
  logFile?: string;
};

export type WorkerMessage =
  | { type: "missing" }
  | {
      type: "sample";
      name: string;
      ok: boolean;
      expected: unknown;
      actual: unknown;
      ms: number;
      error?: string;
    }
  | { type: "real"; answer: unknown; ms: number }
  | { type: "error"; where: string; message: string };

const job = workerData as Job;
const send = (message: WorkerMessage): void => parentPort?.postMessage(message);
const describe = (error: unknown): string =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

if (job.logFile) {
  const fd = openSync(job.logFile, "a");
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      writeSync(fd, chunk);
      done();
    },
  });
  globalThis.console = new Console({
    stdout: sink,
    stderr: sink,
    colorMode: true,
  });
  writeSync(fd, `── ${job.part} ──\n`);
}

const module = (await import(pathToFileURL(job.modulePath).href)) as Record<
  string,
  unknown
>;
const solver = module[job.part];
if (typeof solver !== "function") {
  send({ type: "missing" });
} else {
  let allPassed = true;
  for (const sample of job.samples) {
    const startedAt = performance.now();
    try {
      const actual = await solver(sample.input);
      const ok = isDeepStrictEqual(actual, sample.expected);
      allPassed &&= ok;
      send({
        type: "sample",
        name: sample.name,
        ok,
        expected: sample.expected,
        actual,
        ms: performance.now() - startedAt,
      });
    } catch (error) {
      allPassed = false;
      send({
        type: "sample",
        name: sample.name,
        ok: false,
        expected: sample.expected,
        actual: undefined,
        ms: performance.now() - startedAt,
        error: describe(error),
      });
    }
  }

  if (allPassed && job.realInput !== undefined) {
    const startedAt = performance.now();
    try {
      const answer = await solver(job.realInput);
      send({ type: "real", answer, ms: performance.now() - startedAt });
    } catch (error) {
      send({ type: "error", where: "real input", message: describe(error) });
    }
  }
}
