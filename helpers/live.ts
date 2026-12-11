import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  watch,
  writeFileSync,
} from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Worker } from "node:worker_threads";
import {
  defaultDay,
  defaultYear,
  downloadInput,
  formatError,
  formatValue,
  getDayName,
  initializeDay,
  loadSamples,
  postAnswer,
  readInput,
  root,
  sessionKey,
  updateTimingReadme,
  type PartName,
} from "#helpers/aoc.ts";
import type { Job, WorkerMessage } from "#helpers/worker.ts";

// ---------------------------------------------------------------- answers --

type Answers = {
  accepted: Partial<Record<PartName, string>>;
  rejected: Partial<Record<PartName, string[]>>;
  lockUntil?: number;
};
type Target = { year: string; day: string };

const dayDirectory = ({ year, day }: Target): string =>
  resolve(root, "years", year, "days", day);

async function loadAnswers(target: Target): Promise<Answers> {
  try {
    const parsed = JSON.parse(
      await readFile(resolve(dayDirectory(target), "answers.json"), "utf8"),
    ) as Partial<Answers>;
    return {
      accepted: parsed.accepted ?? {},
      rejected: parsed.rejected ?? {},
      lockUntil: parsed.lockUntil,
    };
  } catch {
    return { accepted: {}, rejected: {} };
  }
}

async function saveAnswers(target: Target, answers: Answers): Promise<void> {
  await writeFile(
    resolve(dayDirectory(target), "answers.json"),
    `${JSON.stringify(answers, null, 2)}\n`,
  );
}

function answerStatus(
  answers: Answers,
  part: PartName,
  answer: string,
): "accepted" | "rejected" | "new" {
  if (answers.accepted[part] === answer) return "accepted";
  if (answers.rejected[part]?.includes(answer)) return "rejected";
  return "new";
}

// ---------------------------------------------------------------- workers --

type RunningJob = { done: Promise<string | undefined>; stop: () => void };

function startJob(
  job: Job,
  onMessage: (message: WorkerMessage) => void,
  onLog: (line: string) => void,
): RunningJob {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    workerData: job,
    stdout: true,
    stderr: true,
  });
  let buffered = "";
  const collect = (chunk: Buffer): void => {
    buffered += chunk.toString();
    const lines = buffered.split("\n");
    buffered = lines.pop() ?? "";
    lines.forEach(onLog);
  };
  worker.stdout.on("data", collect);
  worker.stderr.on("data", collect);
  worker.on("message", onMessage);
  const done = new Promise<string | undefined>((resolveJob) => {
    let failure: string | undefined;
    worker.on("error", (error) => {
      failure = formatError(error).split("\n").slice(0, 3).join(" ");
    });
    worker.on("exit", () => {
      if (buffered) onLog(buffered);
      resolveJob(failure);
    });
  });
  return { done, stop: () => void worker.terminate() };
}

const modulePathFor = (target: Target): string =>
  resolve(dayDirectory(target), "index.ts");

// ----------------------------------------------------------------- scrape --

function decodeHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

async function fetchPuzzlePage(target: Target): Promise<string> {
  const response = await fetch(
    `https://adventofcode.com/${target.year}/day/${Number(target.day)}`,
    {
      headers: {
        Cookie: `session=${sessionKey()}`,
        "User-Agent": "github.com/seanlynch/aoc local Advent of Code runner",
      },
      redirect: "manual",
    },
  );
  if (!response.ok) {
    throw new Error(`Puzzle page request failed with HTTP ${response.status}.`);
  }
  return response.text();
}

/** Best-effort draft: first example block plus the last bolded answer per part. */
function scrapeSample(html: string): string | undefined {
  const articles = html.match(/<article class="day-desc">[\s\S]*?<\/article>/g);
  if (!articles) return undefined;
  const block = /<pre><code>([\s\S]*?)<\/code><\/pre>/.exec(articles[0]);
  if (!block) return undefined;
  const input = decodeHtml(block[1]).replace(/\n+$/, "");

  const answerPattern =
    /<code><em>([^<]+)<\/em><\/code>|<em><code>([^<]+)<\/code><\/em>/g;
  const lastAnswer = (article: string, from: number): string | undefined => {
    const matches = [...article.slice(from).matchAll(answerPattern)];
    const last = matches.at(-1);
    return last ? decodeHtml(last[1] ?? last[2]).trim() : undefined;
  };
  const answers = [
    lastAnswer(articles[0], block.index + block[0].length),
    articles[1] ? lastAnswer(articles[1], 0) : undefined,
  ];
  const frontmatter = answers.flatMap((answer, index) =>
    answer === undefined
      ? []
      : [
          `part${index + 1}: ${
            /^-?\d{1,15}$/.test(answer) ? answer : JSON.stringify(answer)
          }`,
        ],
  );
  if (frontmatter.length === 0) return undefined;
  return `---\n${frontmatter.join("\n")}\n---\n${input}\n`;
}

async function scrapeSamples(target: Target): Promise<boolean> {
  const sample = scrapeSample(await fetchPuzzlePage(target));
  if (!sample) return false;
  const samplesDirectory = resolve(dayDirectory(target), "samples");
  await mkdir(samplesDirectory, { recursive: true });
  await writeFile(resolve(samplesDirectory, "scraped-1"), sample);
  return true;
}

// ------------------------------------------------------------------ state --

type SampleResult = Extract<WorkerMessage, { type: "sample" }>;
type PartView = {
  running: boolean;
  samples: SampleResult[];
  sampleCount: number;
  real?: { answer: unknown; ms: number };
  skippedReal: boolean;
  error?: string;
};
const emptyPart = (): PartView => ({
  running: false,
  samples: [],
  sampleCount: 0,
  skippedReal: false,
});

const PARTS: readonly PartName[] = ["part1", "part2"];

// ----------------------------------------------------------------- render --

const paint = (code: string, text: string): string =>
  `\u001b[${code}m${text}\u001b[0m`;
const dim = (text: string): string => paint("2", text);
const green = (text: string): string => paint("32", text);
const red = (text: string): string => paint("31", text);
const yellow = (text: string): string => paint("33", text);
const bold = (text: string): string => paint("1", text);

function fit(text: string, width: number): string {
  return text.length > width ? `${text.slice(0, Math.max(0, width - 1))}…` : text;
}

const formatMs = (ms: number): string =>
  ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms.toFixed(ms < 10 ? 2 : 0)} ms`;

// ---------------------------------------------------------------- session --

function latestEditedDay(): Target | undefined {
  let best: { target: Target; mtime: number } | undefined;
  const yearsDirectory = resolve(root, "years");
  for (const year of readdirSync(yearsDirectory)) {
    if (!/^\d{4}$/.test(year)) continue;
    const daysDirectory = resolve(yearsDirectory, year, "days");
    if (!existsSync(daysDirectory)) continue;
    for (const day of readdirSync(daysDirectory)) {
      if (!/^\d{2}$/.test(day)) continue;
      try {
        const { mtimeMs } = statSync(resolve(daysDirectory, day, "index.ts"));
        if (!best || mtimeMs > best.mtime) {
          best = { target: { year, day }, mtime: mtimeMs };
        }
      } catch {
        // No solution file yet.
      }
    }
  }
  return best?.target;
}

function pickTarget(yearArg?: string, dayArg?: string): Target {
  if (dayArg !== undefined) {
    const year = yearArg ?? defaultYear();
    return { year, day: getDayName(year, dayArg) };
  }
  const now = new Date();
  const season = now.getMonth() === 11 && now.getDate() <= 25;
  const year = yearArg ?? (season ? String(now.getFullYear()) : undefined);
  if (year !== undefined && (yearArg !== undefined || season)) {
    return { year, day: getDayName(year, defaultDay(year)) };
  }
  const latest = latestEditedDay();
  if (latest) return latest;
  const fallbackYear = defaultYear();
  return { year: fallbackYear, day: getDayName(fallbackYear, defaultDay(fallbackYear)) };
}

export type LogPane = { close: () => void };

/** Streams the log file in a split next to this terminal, if we know how. */
function openLogPane(logFile: string): LogPane | undefined {
  const tail = ["tail", "-n", "+1", "-f", logFile];
  const rexBlock = process.env.REX_BLOCK;
  if (rexBlock) {
    const result = spawnSync(
      "rex",
      ["split", "-b", rexBlock, "--split=right", "--focus=false", "--json", "--", ...tail],
      { encoding: "utf8" },
    );
    if (result.status !== 0) return undefined;
    let blockId: string | undefined;
    try {
      blockId = (JSON.parse(result.stdout) as { block_ids?: string[] }).block_ids?.[0];
    } catch {
      // Leave the pane open if we can't tell which block it is.
    }
    return {
      close: () => {
        if (blockId) spawnSync("rex", ["block", "close", blockId]);
      },
    };
  }
  if (process.env.TMUX) {
    const result = spawnSync(
      "tmux",
      ["split-window", "-h", "-d", "-P", "-F", "#{pane_id}", ...tail],
      { encoding: "utf8" },
    );
    const paneId = result.stdout.trim();
    if (result.status !== 0 || !paneId) return undefined;
    return { close: () => void spawnSync("tmux", ["kill-pane", "-t", paneId]) };
  }
  return undefined;
}

export async function liveSession(
  yearArg?: string,
  dayArg?: string,
  noPane = false,
): Promise<void> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("The live session needs an interactive terminal.");
  }

  let target = pickTarget(yearArg, dayArg);
  await initializeDay(target.year, target.day);
  await downloadInput(target.year, target.day).catch((error: unknown) => {
    console.log(`(no input yet: ${formatError(error)})`);
  });

  let parts: Record<PartName, PartView> = {
    part1: emptyPart(),
    part2: emptyPart(),
  };
  let answers = await loadAnswers(target);
  let message = "";
  let confirm: { part: PartName; answer: string } | undefined;
  let generation = 0;
  let runningJob: RunningJob | undefined;
  let debounce: NodeJS.Timeout | undefined;
  let busy = false;
  const scraped = new Set<string>();

  const logFile = resolve(root, ".aoc", "live.log");
  mkdirSync(resolve(root, ".aoc"), { recursive: true });
  // Never truncate while a `tail -f` may be following (BSD tail stalls on it).
  if (!existsSync(logFile) || statSync(logFile).size > 5_000_000) {
    writeFileSync(logFile, "");
  }
  const logPane = noPane ? undefined : openLogPane(logFile);

  let renderTimer: NodeJS.Timeout | undefined;
  const requestRender = (): void => {
    if (renderTimer) return;
    renderTimer = setTimeout(() => {
      renderTimer = undefined;
      render();
    }, 33);
  };

  const render = (): void => {
    const width = Math.max(40, process.stdout.columns || 80);
    const out: string[] = [];
    out.push(
      `${bold(`AoC ${target.year} · day ${Number(target.day)}`)}  ${dim("watching years/**/index.ts and samples")}`,
    );
    for (const partName of PARTS) {
      const view = parts[partName];
      const number = partName === "part1" ? 1 : 2;
      out.push("");
      out.push(bold(`Part ${number}`) + (view.running ? dim("  running…") : ""));
      const failed = view.samples.filter((sample) => !sample.ok);
      const passed = view.samples.length - failed.length;
      if (view.sampleCount === 0 && !view.running) {
        out.push(dim("  no samples for this part"));
      }
      if (passed > 0) {
        const slowest = Math.max(
          ...view.samples.filter((sample) => sample.ok).map((sample) => sample.ms),
        );
        out.push(
          green(`  ✓ ${passed}/${view.sampleCount} samples`) +
            dim(`  (slowest ${formatMs(slowest)})`),
        );
      }
      for (const sample of failed) {
        const notStarted = sample.actual === undefined && !sample.error;
        const detail = sample.error
          ? `threw ${sample.error}`
          : notStarted
            ? "not started (returned nothing)"
            : `expected ${formatValue(sample.expected)}, got ${formatValue(sample.actual)}`;
        out.push(
          (notStarted ? yellow : red)(fit(`  ✗ sample ${sample.name}: ${detail}`, width)),
        );
      }
      if (view.real) {
        const answerText = String(view.real.answer);
        const status = answerStatus(answers, partName, answerText);
        const badge =
          status === "accepted"
            ? green("✓ accepted")
            : status === "rejected"
              ? red("✗ rejected before")
              : yellow("not submitted");
        out.push(
          `  ${bold("▶")} ${bold(fit(answerText, Math.max(12, width - 40)))}  ${dim(formatMs(view.real.ms))}  ${badge}`,
        );
      } else if (view.skippedReal) {
        out.push(dim("  real input skipped until samples pass"));
      }
      if (view.error) out.push(red(fit(`  ! ${view.error}`, width)));
    }
    out.push("");
    if (confirm) {
      out.push(
        yellow(
          `Submit part ${confirm.part === "part1" ? 1 : 2} answer "${confirm.answer}"? [y/n]`,
        ),
      );
    } else {
      out.push(
        dim(
          logPane
            ? "console.log output streams in the side pane"
            : "console.log output: run `npm run logs` in a second terminal",
        ),
      );
      out.push(dim("[s] submit next part  [1]/[2] submit that part  [f] fetch samples  [r] rerun  [q] quit"));
      out.push(message ? fit(message, width) : "");
    }
    process.stdout.write(`\u001b[H${out.map((line) => `${line}\u001b[K`).join("\n")}\n\u001b[J`);
  };

  const run = async (): Promise<void> => {
    const current = ++generation;
    runningJob?.stop();
    parts = { part1: emptyPart(), part2: emptyPart() };
    confirm = undefined;
    answers = await loadAnswers(target);
    for (const partName of PARTS) parts[partName].running = true;
    appendFileSync(
      logFile,
      `\u001b[H\u001b[2J\u001b[3J── ${target.year} day ${Number(target.day)} · ${new Date().toLocaleTimeString()} ──\n`,
    );
    render();

    let samples;
    try {
      samples = await loadSamples(resolve(dayDirectory(target), "samples"));
      const key = `${target.year}/${target.day}`;
      if (samples.length === 0 && !scraped.has(key)) {
        scraped.add(key);
        try {
          if (await scrapeSamples(target)) {
            samples = await loadSamples(resolve(dayDirectory(target), "samples"));
            message = "Scraped a draft sample into samples/scraped-1 (git-ignored). Check it against the puzzle text.";
          }
        } catch {
          // Offline, no session key, or puzzle not unlocked yet; carry on.
        }
      }
    } catch (error) {
      for (const partName of PARTS) {
        parts[partName].running = false;
        parts[partName].error = formatError(error);
      }
      render();
      return;
    }

    let realInput: string | undefined;
    let inputError: string | undefined;
    try {
      realInput = await readInput(target.year, target.day);
    } catch (error) {
      inputError = `no real input: ${formatError(error)}`;
    }

    for (const partName of PARTS) {
      if (current !== generation) return;
      const view = parts[partName];
      const partSamples = samples
        .filter((sample) => Object.hasOwn(sample.expected, partName))
        .map((sample) => ({
          name: sample.name,
          input: sample.input,
          expected: sample.expected[partName],
        }));
      view.sampleCount = partSamples.length;
      const job = startJob(
        {
          modulePath: modulePathFor(target),
          part: partName,
          samples: partSamples,
          realInput,
          logFile,
        },
        (event) => {
          if (current !== generation) return;
          if (event.type === "sample") view.samples.push(event);
          else if (event.type === "real") {
            view.real = { answer: event.answer, ms: event.ms };
          } else if (event.type === "error") {
            view.error = `${event.where}: ${event.message}`;
          } else {
            view.error = `${partName} isn't exported from index.ts`;
          }
          requestRender();
        },
        (line) => {
          if (current === generation) appendFileSync(logFile, `${line}\n`);
        },
      );
      runningJob = job;
      const failure = await job.done;
      if (current !== generation) return;
      view.running = false;
      if (failure) view.error = failure;
      view.skippedReal =
        realInput !== undefined &&
        !view.real &&
        !view.error &&
        view.samples.some((sample) => !sample.ok);
      if (inputError && !view.error) view.error = inputError;
      render();
    }
  };

  const schedule = (): void => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => void run().catch(report), 150);
  };

  const report = (error: unknown): void => {
    message = formatError(error);
    render();
  };

  const submit = async (forced?: PartName): Promise<void> => {
    answers = await loadAnswers(target);
    const lockedFor = Math.ceil(((answers.lockUntil ?? 0) - Date.now()) / 1000);
    if (lockedFor > 0) {
      message = `AoC is rate-limiting submissions; try again in ${lockedFor}s.`;
      return;
    }
    let partName = forced;
    if (!partName) {
      let solved: number;
      try {
        const html = await fetchPuzzlePage(target);
        solved = (html.match(/Your puzzle answer was/g) ?? []).length;
      } catch {
        solved = Number(Boolean(answers.accepted.part1)) + Number(Boolean(answers.accepted.part2));
      }
      if (solved >= 2) {
        message = green("Both parts are already solved. ⭐⭐");
        return;
      }
      partName = solved === 0 ? "part1" : "part2";
    }
    const view = parts[partName];
    const answer = view.real?.answer;
    if (
      answer === undefined ||
      (typeof answer !== "string" && typeof answer !== "number" && typeof answer !== "bigint") ||
      String(answer).trim() === ""
    ) {
      message = `${partName} has no answer to submit yet (samples must pass first).`;
      return;
    }
    const status = answerStatus(answers, partName, String(answer));
    if (status !== "new") {
      message = status === "accepted" ? "That answer was already accepted." : "That answer was already rejected; don't resubmit it.";
      return;
    }
    confirm = { part: partName, answer: String(answer) };
  };

  const confirmed = async (): Promise<void> => {
    if (!confirm) return;
    const { part: partName, answer } = confirm;
    confirm = undefined;
    message = "Submitting…";
    render();
    const reply = await postAnswer(target.year, target.day, partName === "part1" ? "1" : "2", answer);
    answers = await loadAnswers(target);
    const wait = /You have (?:(\d+)m )?(\d+)s left/.exec(reply);
    if (/too recently/i.test(reply) && wait) {
      answers.lockUntil = Date.now() + (Number(wait[1] ?? 0) * 60 + Number(wait[2])) * 1000;
      message = yellow(`Too soon: ${wait[0].toLowerCase()}`);
    } else if (/not the right answer/i.test(reply)) {
      answers.rejected[partName] = [...(answers.rejected[partName] ?? []), answer];
      answers.lockUntil = Date.now() + 60_000;
      message = red(reply.split(" If you're stuck")[0]);
    } else if (/right answer/i.test(reply)) {
      answers.accepted[partName] = answer;
      message = green(`Correct! Part ${partName === "part1" ? 1 : 2} accepted. ⭐`);
      const ms = parts[partName].real?.ms;
      if (ms !== undefined) {
        await updateTimingReadme(target.year, target.day, { [partName]: ms });
      }
    } else {
      message = reply;
    }
    await saveAnswers(target, answers);
  };

  const fetchSamples = async (): Promise<void> => {
    message = "Fetching samples…";
    render();
    message = (await scrapeSamples(target))
      ? "Wrote samples/scraped-1 (git-ignored). Check it against the puzzle text."
      : "Couldn't find an example block with answers on the puzzle page.";
    schedule();
  };

  const cleanup = (): void => {
    runningJob?.stop();
    logPane?.close();
    watcher.close();
    process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdout.write("\u001b[?25h\u001b[?1049l");
  };

  const watcher = watch(resolve(root, "years"), { recursive: true }, (_event, filename) => {
    const match = /^(\d{4})[\\/]days[\\/](\d{2})[\\/](index\.ts|samples[\\/][^\\/]+)$/.exec(
      filename?.toString() ?? "",
    );
    if (!match) return;
    const changed = { year: match[1], day: match[2] };
    if (changed.year !== target.year || changed.day !== target.day) {
      target = changed;
      message = `Switched to ${target.year} day ${Number(target.day)}.`;
    }
    schedule();
  });

  process.stdout.write("\u001b[?1049h\u001b[?25l");
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdout.on("resize", render);

  await new Promise<void>((resolveSession) => {
    const quit = (): void => {
      cleanup();
      resolveSession();
    };
    process.stdin.on("data", (data: Buffer) => {
      const key = data.toString();
      if (key === "\u0003") return quit();
      if (busy) return;
      void (async () => {
        busy = true;
        try {
          if (confirm) {
            if (key.toLowerCase() === "y") await confirmed();
            else {
              confirm = undefined;
              message = "Cancelled.";
            }
          } else if (key === "q") return quit();
          else if (key === "r") schedule();
          else if (key === "s") await submit();
          else if (key === "1") await submit("part1");
          else if (key === "2") await submit("part2");
          else if (key === "f") await fetchSamples();
        } catch (error) {
          report(error);
        } finally {
          busy = false;
        }
        render();
      })();
    });
    void run().catch(report);
  });
}

// ------------------------------------------------------------------ check --

export async function checkAnswers(yearArg?: string, dayArg?: string): Promise<void> {
  const yearsDirectory = resolve(root, "years");
  let ran = 0;
  let failed = 0;
  for (const year of readdirSync(yearsDirectory).sort()) {
    if (!/^\d{4}$/.test(year) || (yearArg && year !== yearArg)) continue;
    const daysDirectory = resolve(yearsDirectory, year, "days");
    if (!existsSync(daysDirectory)) continue;
    for (const day of readdirSync(daysDirectory).sort()) {
      if (!/^\d{2}$/.test(day) || (dayArg && Number(day) !== Number(dayArg))) continue;
      const target = { year, day };
      const { accepted } = await loadAnswers(target);
      let input: string;
      try {
        input = await readFile(resolve(dayDirectory(target), "input.txt"), "utf8");
      } catch {
        continue;
      }
      for (const partName of PARTS) {
        const expected = accepted[partName];
        if (expected === undefined) continue;
        let actual: unknown;
        let elapsed = 0;
        const job = startJob(
          { modulePath: modulePathFor(target), part: partName, samples: [], realInput: input },
          (event) => {
            if (event.type === "real") {
              actual = event.answer;
              elapsed = event.ms;
            }
          },
          () => {},
        );
        const failure = await job.done;
        ran++;
        const label = `${year} day ${day} ${partName}`;
        if (actual !== undefined && String(actual) === expected) {
          console.log(`✅ ${label}  ${expected}  (${formatMs(elapsed)})`);
        } else {
          failed++;
          console.log(`❌ ${label}  expected ${expected}, got ${actual === undefined ? (failure ?? "nothing") : String(actual)}`);
        }
      }
    }
  }
  console.log(
    ran === 0
      ? "No accepted answers recorded yet. Submit from the live session first."
      : `${ran - failed}/${ran} answers still match`,
  );
  if (failed > 0) process.exitCode = 1;
}
