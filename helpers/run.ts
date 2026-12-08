import assert from "node:assert/strict";
import { constants as fsConstants, existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { DayDefinition } from "@helpers/types.ts";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
type PartName = "part1" | "part2";

async function loadDay(year: string, day: string): Promise<DayDefinition> {
  const dayName = getDayName(year, day);
  const modulePath = resolve(root, "years", year, "days", dayName, "index.ts");
  const module = (await import(pathToFileURL(modulePath).href)) as {
    day?: DayDefinition;
  };
  if (!module.day) {
    throw new Error(`No day definition exported from ${modulePath}`);
  }
  return module.day;
}

function getDayName(year: string, day: string): string {
  const dayNumber = Number(day);
  if (
    !/^\d{4}$/.test(year) ||
    !Number.isInteger(dayNumber) ||
    dayNumber < 1 ||
    dayNumber > 25
  ) {
    throw new Error("Usage: pnpm start <year> <day>");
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
  const template = await readFile(templatePath, "utf8");
  const solution = template.replace(
    '"../helpers/utils.ts"',
    '"../../../../helpers/utils.ts"',
  );

  try {
    await writeFile(solutionPath, solution, { flag: "wx" });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new Error(`${year} day ${dayName} is already initialized.`);
    }
    throw error;
  }
  console.log(`Initialized ${year} day ${dayName} at ${solutionPath}`);
}

async function runTests(
  year: string,
  dayNumber: string,
  selectedPart?: PartName,
): Promise<number> {
  const day = await loadDay(year, dayNumber);
  const dayName = String(Number(dayNumber)).padStart(2, "0");
  const dayDirectory = resolve(root, "years", year, "days", dayName);
  let count = 0;

  const parts: readonly (readonly [PartName, DayDefinition["part1"]])[] =
    selectedPart
      ? [[selectedPart, day[selectedPart]]]
      : [
          ["part1", day.part1],
          ["part2", day.part2],
        ];
  for (const [partName, part] of parts) {
    for (const [index, test] of (part.tests ?? []).entries()) {
      const rawInput =
        "sampleFile" in test
          ? await readFile(
              resolve(dayDirectory, "samples", test.sampleFile),
              "utf8",
            )
          : test.input;
      const input = day.trimTestInputs ? dedent(rawInput) : rawInput;
      const actual = await part.solution(input);
      assert.deepStrictEqual(
        actual,
        test.expected,
        `${year} day ${dayName} ${partName} sample ${index + 1}`,
      );
      count++;
    }
  }

  console.log(`${year} day ${dayName}: ${count} sample tests passed`);
  return count;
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

async function runAllTests(year?: string, day?: string): Promise<void> {
  if (year && day) {
    await runTests(year, day);
    return;
  }

  const years = year
    ? [year]
    : (await readdir(resolve(root, "years"), { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
  let total = 0;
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
      total += await runTests(currentYear, currentDay);
    }
  }
  console.log(`Total sample tests: ${total}`);
}

async function solveDay(
  year: string,
  dayNumber: string,
  partValue?: string,
): Promise<void> {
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

  const day = await loadDay(year, dayNumber);
  const dayName = String(Number(dayNumber)).padStart(2, "0");

  const input = await readInput(year, dayNumber);
  const timings: Partial<Record<PartName, number>> = {};
  const parts: readonly (readonly [PartName, DayDefinition["part1"]])[] =
    selectedPart
      ? [[selectedPart, day[selectedPart]]]
      : [
          ["part1", day.part1],
          ["part2", day.part2],
        ];
  for (const [partName, part] of parts) {
    const startedAt = performance.now();
    const answer = await part.solution(input);
    const elapsed = performance.now() - startedAt;
    if (answer === undefined) {
      throw new Error(`${year} day ${dayName} ${partName} returned no answer`);
    }
    timings[partName] = elapsed;
    console.log(`${partName}: ${answer} (${formatTiming(elapsed)})`);
  }
  await updateTimingReadme(year, dayName, timings);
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
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const response = await prompt.question(
      `Submit ${year} day ${String(Number(day)).padStart(2, "0")} ${part} answer "${answer}"? [y/N] `,
    );
    return response.trim().toLowerCase() === "y";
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

  const definition = await loadDay(year, day);
  const input = await readInput(year, day);
  const answer = await definition[partName].solution(input);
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

const [mode, year, day, part] = process.argv.slice(2);
if (mode === "start" && year && day) {
  await initializeDay(year, day);
} else if (mode === "test") {
  await runAllTests(year, day);
} else if (mode === "solve" && year && day) {
  await solveDay(year, day, part);
} else if (mode === "submit" && year && day && part) {
  await submitAnswer(year, day, part);
} else {
  throw new Error(
    "Usage: pnpm start <year> <day> | pnpm test [year] [day] | pnpm solve <year> <day> [part: 1|2] | pnpm submit <year> <day> <part: 1|2>",
  );
}
