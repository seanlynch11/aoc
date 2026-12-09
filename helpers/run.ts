import { constants as fsConstants, existsSync, watch } from "node:fs";
import { createInterface } from "node:readline/promises";
import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inspect, isDeepStrictEqual } from "node:util";
import type { Solver } from "#helpers/types.ts";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
type PartName = "part1" | "part2";
type RunnerColor = "cyan" | "green" | "red" | "magenta";
type Sample = {
  name: string;
  input: string;
  expected: Partial<Record<PartName, unknown>>;
};
type TestSummary = { passed: number; failed: number };
type TestResult = {
  part: PartName;
  sample: string;
  elapsedMs: number;
  result: "✅" | "❌";
  expected: unknown;
  actual: unknown;
};

async function loadPart(
  year: string,
  day: string,
  partName: PartName,
  moduleRevision?: string,
): Promise<Solver> {
  const dayName = getDayName(year, day);
  const modulePath = resolve(root, "years", year, "days", dayName, "index.ts");
  const moduleUrl = pathToFileURL(modulePath);
  if (moduleRevision !== undefined) {
    moduleUrl.searchParams.set("watch", moduleRevision);
  }
  const module = (await import(moduleUrl.href)) as Partial<
    Record<PartName, Solver>
  >;
  const solution = module[partName];
  if (typeof solution !== "function") {
    throw new Error(`No ${partName} function exported from ${modulePath}`);
  }
  return solution;
}

function getDayName(year: string, day: string): string {
  const dayNumber = Number(day);
  if (
    !/^\d{4}$/.test(year) ||
    !Number.isInteger(dayNumber) ||
    dayNumber < 1 ||
    dayNumber > 25
  ) {
    throw new Error("Usage: pnpm start <year> <day> [part: 1|2]");
  }
  return String(dayNumber).padStart(2, "0");
}

function getInputPath(year: string, day: string): string {
  return resolve(
    root,
    "years",
    year,
    "days",
    getDayName(year, day),
    "input.txt",
  );
}

async function initializeDay(year: string, day: string): Promise<void> {
  const dayName = getDayName(year, day);
  const dayDirectory = resolve(root, "years", year, "days", dayName);
  const templatePath = resolve(root, "template", "template.ts");
  const solutionPath = resolve(dayDirectory, "index.ts");
  await mkdir(dayDirectory, { recursive: true });
  await mkdir(resolve(dayDirectory, "samples"), { recursive: true });
  const template = await readFile(templatePath, "utf8");

  try {
    await writeFile(solutionPath, template, { flag: "wx" });
    console.log(`Initialized ${year} day ${dayName} at ${solutionPath}`);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      console.log(`${year} day ${dayName} is already initialized.`);
    } else {
      throw error;
    }
  }
}

async function runTests(
  year: string,
  dayNumber: string,
  selectedPart?: PartName,
  selectedSample?: string,
  moduleRevision?: string,
): Promise<TestSummary> {
  const dayName = String(Number(dayNumber)).padStart(2, "0");
  const dayDirectory = resolve(root, "years", year, "days", dayName);
  const allSamples = await loadSamples(resolve(dayDirectory, "samples"));
  const samples =
    selectedSample === undefined
      ? allSamples
      : allSamples.filter((sample) => sample.name === selectedSample);
  if (selectedSample !== undefined && samples.length === 0) {
    throw new Error(
      `Sample ${selectedSample} not found for ${year} day ${dayName}.`,
    );
  }
  if (
    selectedSample !== undefined &&
    selectedPart !== undefined &&
    !Object.hasOwn(samples[0].expected, selectedPart)
  ) {
    throw new Error(
      `Sample ${selectedSample} has no expected answer for ${selectedPart}.`,
    );
  }
  const summary: TestSummary = { passed: 0, failed: 0 };
  const results: TestResult[] = [];

  const parts: readonly PartName[] = selectedPart
    ? [selectedPart]
    : ["part1", "part2"];
  let ranSample = false;
  for (const partName of parts) {
    const solution = await loadPart(
      year,
      dayNumber,
      partName,
      moduleRevision,
    );
    for (const sample of samples) {
      if (!Object.hasOwn(sample.expected, partName)) continue;
      if (ranSample) console.log();
      console.log(
        colorizeRunnerOutput(
          `Running ${year} day ${dayName} ${partName} sample ${sample.name}:`,
          "cyan",
        ),
      );
      ranSample = true;
      const startedAt = performance.now();
      let actual: unknown;
      try {
        actual = await solution(sample.input);
      } catch (error) {
        const elapsedMs = performance.now() - startedAt;
        results.push({
          part: partName,
          sample: sample.name,
          elapsedMs,
          result: "❌",
          expected: sample.expected[partName],
          actual: `threw ${formatError(error)}`,
        });
        summary.failed++;
        console.log(colorizeRunnerOutput("Done.", "green"));
        continue;
      }

      const elapsedMs = performance.now() - startedAt;
      const expected = sample.expected[partName];
      if (isDeepStrictEqual(actual, expected)) {
        results.push({
          part: partName,
          sample: sample.name,
          elapsedMs,
          result: "✅",
          expected,
          actual,
        });
        summary.passed++;
      } else {
        results.push({
          part: partName,
          sample: sample.name,
          elapsedMs,
          result: "❌",
          expected,
          actual,
        });
        summary.failed++;
      }
      console.log(colorizeRunnerOutput("Done.", "green"));
    }
  }

  if (results.length > 0) console.log();
  let printedPartResults = false;
  for (const partName of parts) {
    const partResults = results.filter((result) => result.part === partName);
    if (partResults.length === 0) continue;
    if (printedPartResults) console.log();
    console.log(
      colorizeRunnerOutput(`${year} day ${dayName} ${partName}`, "magenta"),
    );
    console.table(
      partResults.map((result) => ({
        Sample: result.sample,
        expected: formatTableValue(result.expected),
        actual: formatTableValue(result.actual),
        Result: result.result,
        "Time (ms)": Number(result.elapsedMs.toFixed(3)),
      })),
    );
    printedPartResults = true;
  }
  console.log(
    colorizeRunnerOutput(
      `${summary.passed} passed, ${summary.failed} failed`,
      summary.failed === 0 ? "green" : "red",
    ),
  );
  return summary;
}

async function watchTests(
  year: string,
  day: string,
  selectedPart?: PartName,
): Promise<void> {
  const dayName = getDayName(year, day);
  const dayDirectory = resolve(root, "years", year, "days", dayName);
  await access(resolve(dayDirectory, "index.ts"));
  let debounceTimer: NodeJS.Timeout | undefined;
  let runNumber = 0;
  let running = false;
  let rerunRequested = false;
  let stopped = false;

  const run = async (): Promise<void> => {
    if (running) {
      rerunRequested = true;
      return;
    }

    running = true;
    do {
      rerunRequested = false;
      console.log(`\nTesting ${year} day ${dayName}...`);
      try {
        await runTests(
          year,
          day,
          selectedPart,
          undefined,
          String(++runNumber),
        );
      } catch (error) {
        console.error(formatError(error));
      }
    } while (rerunRequested && !stopped);
    running = false;
  };

  const watcher = watch(dayDirectory, (_eventType, filename) => {
    if (filename !== null && filename.toString() !== "index.ts") return;
    if (debounceTimer !== undefined) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      void run();
    }, 100);
  });
  await new Promise<void>((resolvePromise, rejectPromise) => {
    const cleanup = (): void => {
      stopped = true;
      if (debounceTimer !== undefined) clearTimeout(debounceTimer);
      watcher.close();
    };
    const stop = (): void => {
      cleanup();
      process.off("SIGINT", stop);
      console.log("\nStopped watching.");
      resolvePromise();
    };
    const fail = (error: Error): void => {
      cleanup();
      process.off("SIGINT", stop);
      rejectPromise(error);
    };
    process.once("SIGINT", stop);
    watcher.once("error", fail);
    console.log(`Watching ${dayDirectory}/index.ts. Press Ctrl+C to stop.`);
    void run();
  });
}

function colorizeRunnerOutput(text: string, color: RunnerColor): string {
  const forceColor = process.env.FORCE_COLOR;
  if (
    process.env.NO_COLOR !== undefined ||
    process.env.NODE_DISABLE_COLORS !== undefined ||
    forceColor === "0" ||
    (!process.stdout.isTTY && forceColor === undefined)
  ) {
    return text;
  }

  const codes: Record<RunnerColor, string> = {
    cyan: "1;36",
    green: "1;32",
    red: "1;31",
    magenta: "1;35",
  };
  return `\u001b[${codes[color]}m${text}\u001b[0m`;
}

function formatValue(value: unknown): string {
  return inspect(value, {
    breakLength: 100,
    colors: false,
    compact: true,
    depth: 4,
    maxArrayLength: 10,
    maxStringLength: 100,
  });
}

function formatTableValue(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  const formatted = formatValue(value).replace(/\r?\n/g, "\\n");
  return formatted.length > 60 ? `${formatted.slice(0, 57)}...` : formatted;
}

function formatError(error: unknown): string {
  return error instanceof Error
    ? `${error.name}: ${error.message}`
    : formatValue(error);
}

async function loadSamples(samplesDirectory: string): Promise<Sample[]> {
  let entries;
  try {
    entries = await readdir(samplesDirectory, { withFileTypes: true });
  } catch (error) {
    if (isMissingFile(error)) return [];
    throw error;
  }

  const files = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort((first, second) =>
      first.localeCompare(second, undefined, { numeric: true }),
    );
  return Promise.all(
    files.map(async (name) =>
      parseSample(name, await readFile(resolve(samplesDirectory, name), "utf8")),
    ),
  );
}

function parseSample(name: string, contents: string): Sample {
  const normalized = contents.replace(/\r\n/g, "\n");
  const separator = normalized.indexOf("\n---\n", 4);
  if (!normalized.startsWith("---\n") || separator < 0) {
    throw new Error(`Invalid sample frontmatter in ${name}`);
  }

  const expected: Partial<Record<PartName, unknown>> = {};
  for (const line of normalized.slice(4, separator).split("\n")) {
    const match = /^(part1|part2):\s*(.+)$/.exec(line);
    if (!match) throw new Error(`Invalid sample answer in ${name}: ${line}`);
    const partName = match[1] === "part1" ? "part1" : "part2";
    if (Object.hasOwn(expected, partName)) {
      throw new Error(`Duplicate ${partName} answer in sample ${name}`);
    }
    try {
      expected[partName] = JSON.parse(match[2]);
    } catch (error) {
      throw new Error(`Invalid ${partName} answer in sample ${name}`, {
        cause: error,
      });
    }
  }
  if (Object.keys(expected).length === 0) {
    throw new Error(`Sample ${name} has no expected answers`);
  }

  return {
    name,
    input: dedent(normalized.slice(separator + 5)),
    expected,
  };
}

function dedent(input: string): string {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  while (lines[0]?.trim() === "") lines.shift();
  while (lines.at(-1)?.trim() === "") lines.pop();
  const indentation = Math.min(
    ...lines
      .filter((line) => line.trim().length > 0)
      .map((line) => line.length - line.trimStart().length),
  );
  return lines.map((line) => line.slice(indentation)).join("\n");
}

async function runAllTests(
  year?: string,
  day?: string,
  selectedPart?: PartName,
  selectedSample?: string,
): Promise<void> {
  if (
    selectedSample !== undefined &&
    (!year || !day || !selectedPart)
  ) {
    throw new Error(
      "Specify a year, day, and part when selecting a sample.",
    );
  }
  if (year && day) {
    const summary = await runTests(year, day, selectedPart, selectedSample);
    if (summary.failed > 0) process.exitCode = 1;
    return;
  }
  if (selectedPart) {
    throw new Error("Specify a year and day when selecting a test part.");
  }

  const years = year
    ? [year]
    : (await readdir(resolve(root, "years"), { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
  const total: TestSummary = { passed: 0, failed: 0 };
  for (const currentYear of years) {
    const days = day
      ? [day]
      : (
          await readdir(resolve(root, "years", currentYear, "days"), {
            withFileTypes: true,
          })
        )
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name)
          .sort();
    for (const currentDay of days) {
      const summary = await runTests(currentYear, currentDay, selectedPart);
      total.passed += summary.passed;
      total.failed += summary.failed;
    }
  }
  printTestSummary(total);
}

function printTestSummary(summary: TestSummary): void {
  if (summary.failed === 0) {
    console.log(
      colorizeRunnerOutput(
        `Total: ${summary.passed} sample tests passed`,
        "green",
      ),
    );
  } else {
    console.log(
      colorizeRunnerOutput(
        `Total: ${summary.passed} passed, ${summary.failed} failed`,
        "red",
      ),
    );
    process.exitCode = 1;
  }
}

async function solveDay(
  year: string,
  dayNumber: string,
  partValue?: string,
  continueOnPartError = false,
): Promise<PartName[]> {
  const selectedPart: PartName | undefined =
    partValue === undefined
      ? undefined
      : partValue === "1"
        ? "part1"
        : partValue === "2"
          ? "part2"
          : undefined;
  if (partValue !== undefined && !selectedPart) {
    throw new Error("Usage: pnpm solve <year> <day> [part: 1|2]");
  }

  const dayName = String(Number(dayNumber)).padStart(2, "0");

  const input = await readInput(year, dayNumber);
  const timings: Partial<Record<PartName, number>> = {};
  const parts: readonly PartName[] = selectedPart
    ? [selectedPart]
    : ["part1", "part2"];
  const completedParts: PartName[] = [];
  let printedPartOutput = false;
  for (const partName of parts) {
    try {
      const solution = await loadPart(year, dayNumber, partName);
      if (printedPartOutput) console.log();
      console.log(
        colorizeRunnerOutput(
          `Running ${year} day ${dayName} ${partName}:`,
          "cyan",
        ),
      );
      const startedAt = performance.now();
      const answer = await solution(input);
      const elapsed = performance.now() - startedAt;
      if (answer === undefined) {
        throw new Error(`${year} day ${dayName} ${partName} returned no answer`);
      }
      timings[partName] = elapsed;
      completedParts.push(partName);
      console.log(
        colorizeRunnerOutput(`Done. (${formatTiming(elapsed)})`, "green"),
      );
      console.log(colorizeRunnerOutput(`${partName}: ${answer}`, "magenta"));
      printedPartOutput = true;
    } catch (error) {
      if (!continueOnPartError) throw error;
      console.error(formatError(error));
    }
  }
  if (completedParts.length > 0) {
    await updateTimingReadme(year, dayName, timings);
  }
  return completedParts;
}

function formatTiming(milliseconds: number): string {
  return `${milliseconds.toFixed(3)} ms`;
}

async function updateTimingReadme(
  year: string,
  dayName: string,
  timings: Partial<Record<PartName, number>>,
): Promise<void> {
  const readmePath = resolve(root, "years", year, "README.md");
  let readme: string;
  try {
    readme = await readFile(readmePath, "utf8");
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    readme = `# Advent of Code ${year}\n`;
  }

  const startMarker = "<!-- TIMINGS:START -->";
  const endMarker = "<!-- TIMINGS:END -->";
  const sectionPattern = /<!-- TIMINGS:START -->[\s\S]*?<!-- TIMINGS:END -->/;
  const existingSection = readme.match(sectionPattern)?.[0];
  if (
    !existingSection &&
    (readme.includes(startMarker) || readme.includes(endMarker))
  ) {
    throw new Error(`Invalid timing markers in ${readmePath}`);
  }

  const rows = new Map<string, { part1: string; part2: string }>();
  for (const line of existingSection?.split("\n") ?? []) {
    const [, existingDay, part1, part2] =
      /^\|\s*(\d{2})\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/.exec(line) ?? [];
    if (existingDay && part1 && part2) {
      rows.set(existingDay, { part1, part2 });
    }
  }
  const currentRow = rows.get(dayName) ?? { part1: "-", part2: "-" };
  if (timings.part1 !== undefined) {
    currentRow.part1 = formatTiming(timings.part1);
  }
  if (timings.part2 !== undefined) {
    currentRow.part2 = formatTiming(timings.part2);
  }
  rows.set(dayName, currentRow);

  const table = [
    startMarker,
    "## ⏱️ Solution timings",
    "",
    "| Day | Part 1 ⏱️ | Part 2 ⏱️ |",
    "| --- | ---: | ---: |",
    ...[...rows.entries()]
      .sort(([first], [second]) => Number(first) - Number(second))
      .map(([day, timing]) => `| ${day} | ${timing.part1} | ${timing.part2} |`),
    endMarker,
  ].join("\n");
  const updatedReadme = existingSection
    ? readme.replace(sectionPattern, table)
    : `${readme.trimEnd()}\n\n${table}\n`;
  await writeFile(readmePath, updatedReadme);
}

function sessionKey(): string {
  const envPath = resolve(root, ".env");
  if (existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
  const key = process.env.AOC_SESSION_KEY?.trim();
  if (!key) {
    throw new Error("Set AOC_SESSION_KEY in the root .env file first.");
  }
  return key;
}

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function requestInput(year: string, day: string): Promise<string> {
  const key = sessionKey();
  const dayName = getDayName(year, day);
  const response = await fetch(
    `https://adventofcode.com/${year}/day/${Number(dayName)}/input`,
    {
      headers: {
        Cookie: `session=${key}`,
        "User-Agent": "github.com/seanlynch/aoc local Advent of Code runner",
      },
      redirect: "manual",
    },
  );
  if (response.status >= 300 && response.status < 400) {
    throw new Error("AoC redirected the request; check AOC_SESSION_KEY.");
  }
  if (!response.ok) {
    throw new Error(`AoC input request failed with HTTP ${response.status}.`);
  }

  const input = await response.text();
  if (!input.trim() || /^\s*</.test(input)) {
    throw new Error("AoC returned an empty or unexpected input response.");
  }
  return input;
}

async function downloadInput(year: string, day: string): Promise<void> {
  const inputPath = getInputPath(year, day);
  try {
    await access(inputPath);
    console.log(`Input already exists: ${inputPath}`);
    return;
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }

  const input = await requestInput(year, day);
  await mkdir(dirname(inputPath), { recursive: true });
  await writeFile(inputPath, input, { flag: "wx" });
  console.log(`Downloaded input to ${inputPath}`);
}

async function readInput(year: string, day: string): Promise<string> {
  const inputPath = getInputPath(year, day);
  try {
    return await readFile(inputPath, "utf8");
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }

  await downloadInput(year, day);
  return readFile(inputPath, "utf8");
}

async function confirmSubmission(
  year: string,
  day: string,
  part: PartName,
  answer: string,
): Promise<boolean> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error(
      "Submission requires an interactive terminal for confirmation.",
    );
  }
  const response = await askInTerminal(
    `Submit ${year} day ${String(Number(day)).padStart(2, "0")} ${part} answer "${answer}"? [y/N] `,
  );
  return response.trim().toLowerCase() === "y";
}

async function askInTerminal(question: string): Promise<string> {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return await prompt.question(question);
  } finally {
    prompt.close();
  }
}

async function submitAnswer(
  year: string,
  day: string,
  partValue: string,
): Promise<void> {
  const partName: PartName | undefined =
    partValue === "1" ? "part1" : partValue === "2" ? "part2" : undefined;
  if (!partName) {
    throw new Error("Usage: pnpm submit <year> <day> <part: 1|2>");
  }

  const solution = await loadPart(year, day, partName);
  const input = await readInput(year, day);
  const answer = await solution(input);
  if (
    answer === undefined ||
    (typeof answer !== "string" &&
      typeof answer !== "number" &&
      typeof answer !== "bigint") ||
    (typeof answer === "number" && !Number.isFinite(answer)) ||
    String(answer).trim() === ""
  ) {
    throw new Error(
      `${year} day ${getDayName(year, day)} ${partName} returned no valid answer.`,
    );
  }

  const key = sessionKey();
  const answerText = String(answer);
  if (!(await confirmSubmission(year, day, partName, answerText))) {
    console.log("Submission cancelled.");
    return;
  }

  const response = await fetch(
    `https://adventofcode.com/${year}/day/${Number(getDayName(year, day))}/answer`,
    {
      method: "POST",
      headers: {
        Cookie: `session=${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "github.com/seanlynch/aoc local Advent of Code runner",
      },
      body: new URLSearchParams({
        level: partValue,
        answer: answerText,
      }),
      redirect: "manual",
    },
  );
  if (response.status >= 300 && response.status < 400) {
    throw new Error("AoC redirected the submission; check AOC_SESSION_KEY.");
  }
  if (!response.ok) {
    throw new Error(`AoC submission failed with HTTP ${response.status}.`);
  }

  const html = await response.text();
  const article = html.match(/<article[^>]*>\s*<p>([\s\S]*?)<\/p>/i)?.[1];
  if (!article) {
    throw new Error("AoC returned an unexpected response to the submission.");
  }
  const message = article
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  console.log(message);
}

async function interactiveSession(
  year: string,
  day: string,
  partValue?: string,
): Promise<void> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("The start command requires an interactive terminal.");
  }

  const dayName = getDayName(year, day);
  const selectedPart: PartName | undefined =
    partValue === "1" ? "part1" : partValue === "2" ? "part2" : undefined;
  while (true) {
    console.log(
      `\n${year} day ${dayName}: [t]est, [w]atch, [s]olve, [q]uit`,
    );
    const action = (await askInTerminal("> ")).trim().toLowerCase();
    if (action === "q") return;

    try {
      if (action === "t") {
        await runTests(year, day, selectedPart);
      } else if (action === "w") {
        await watchTests(year, day, selectedPart);
      } else if (action === "s") {
        const solvedParts = await solveDay(year, day, partValue, true);
        if (solvedParts.length === 0) {
          console.log("No parts produced an answer to submit.");
          continue;
        }
        const availableChoices = solvedParts.map((solvedPart) =>
          solvedPart === "part1" ? "[1] part 1" : "[2] part 2",
        );
        const bothChoice = solvedParts.length === 2 ? ", [b]oth" : "";
        const submission = (
          await askInTerminal(
            `Submit ${availableChoices.join(", ")}${bothChoice}, or [n]one? `,
          )
        )
          .trim()
          .toLowerCase();
        const partsToSubmit =
          submission === "b" && solvedParts.length === 2
            ? solvedParts
            : solvedParts.filter(
                (solvedPart) =>
                  (submission === "1" && solvedPart === "part1") ||
                  (submission === "2" && solvedPart === "part2"),
              );
        if (submission === "n") continue;
        if (partsToSubmit.length === 0) {
          console.log("Choose an available part or n.");
          continue;
        }
        for (const partToSubmit of partsToSubmit) {
          await submitAnswer(
            year,
            day,
            partToSubmit === "part1" ? "1" : "2",
          );
        }
      } else {
        console.log("Choose t, w, s, or q.");
      }
    } catch (error) {
      console.error(formatError(error));
    }
  }
}

async function main(): Promise<void> {
  const [mode, year, day, part, sample] = process.argv.slice(2);
  if (mode === "start" && year && day) {
    if (part !== undefined && part !== "1" && part !== "2") {
      throw new Error("Usage: pnpm start <year> <day> [part: 1|2]");
    }
    await initializeDay(year, day);
    await downloadInput(year, day);
    await interactiveSession(year, day, part);
  } else if (mode === "test") {
    const selectedPart: PartName | undefined =
      part === undefined
        ? undefined
        : part === "1"
          ? "part1"
          : part === "2"
            ? "part2"
            : undefined;
    if (
      (part !== undefined && (!selectedPart || !year || !day)) ||
      (sample !== undefined && (!year || !day || !selectedPart))
    ) {
      throw new Error(
        "Usage: pnpm test [year] [day] [part: 1|2] [sample]",
      );
    }
    await runAllTests(year, day, selectedPart, sample);
  } else if (mode === "watch" && year && day) {
    await watchTests(year, day);
  } else if (mode === "solve" && year && day) {
    await solveDay(year, day, part);
  } else if (mode === "submit" && year && day && part) {
    await submitAnswer(year, day, part);
  } else {
    throw new Error(
      "Usage: pnpm start <year> <day> [part: 1|2] | pnpm test [year] [day] [part: 1|2] [sample] | pnpm watch <year> <day> | pnpm solve <year> <day> [part: 1|2] | pnpm submit <year> <day> <part: 1|2>",
    );
  }
}

main().catch((error: unknown) => {
  console.error(formatError(error));
  process.exitCode = 1;
});
