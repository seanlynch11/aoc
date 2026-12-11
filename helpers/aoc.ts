import { existsSync, readdirSync } from "node:fs";
import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";


export const root = resolve(fileURLToPath(new URL("..", import.meta.url)));

export type PartName = "part1" | "part2";

export type Sample = {
  name: string;
  input: string;
  expected: Partial<Record<PartName, unknown>>;
};

export function getDayName(year: string, day: string): string {
  const dayNumber = Number(day);
  if (
    !/^\d{4}$/.test(year) ||
    !Number.isInteger(dayNumber) ||
    dayNumber < 1 ||
    dayNumber > 25
  ) {
    throw new Error("Usage: aoc [year] [day]");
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

export async function initializeDay(year: string, day: string): Promise<void> {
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

export function formatValue(value: unknown): string {
  return inspect(value, {
    breakLength: 100,
    colors: false,
    compact: true,
    depth: 4,
    maxArrayLength: 10,
    maxStringLength: 100,
  });
}

export function formatError(error: unknown): string {
  return error instanceof Error
    ? `${error.name}: ${error.message}`
    : formatValue(error);
}

export async function loadSamples(samplesDirectory: string): Promise<Sample[]> {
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

function formatTiming(milliseconds: number): string {
  return `${milliseconds.toFixed(3)} ms`;
}

export async function updateTimingReadme(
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

export function sessionKey(): string {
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

export function isMissingFile(error: unknown): boolean {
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

export async function downloadInput(year: string, day: string): Promise<void> {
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

export async function readInput(year: string, day: string): Promise<string> {
  const inputPath = getInputPath(year, day);
  try {
    return await readFile(inputPath, "utf8");
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }

  await downloadInput(year, day);
  return readFile(inputPath, "utf8");
}

export async function postAnswer(
  year: string,
  day: string,
  partValue: "1" | "2",
  answerText: string,
): Promise<string> {
  const key = sessionKey();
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
  return message;
}

export function latestDirectory(directory: string, pattern: RegExp): string | undefined {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && pattern.test(entry.name))
      .map((entry) => entry.name)
      .sort()
      .at(-1);
  } catch {
    return undefined;
  }
}

export function defaultYear(): string {
  const now = new Date();
  const current = String(now.getFullYear());
  if (now.getMonth() === 11 || existsSync(resolve(root, "years", current))) {
    return current;
  }
  return latestDirectory(resolve(root, "years"), /^\d{4}$/) ?? current;
}

export function defaultDay(year: string): string {
  const now = new Date();
  if (
    now.getMonth() === 11 &&
    String(now.getFullYear()) === year &&
    now.getDate() <= 25
  ) {
    return String(now.getDate());
  }
  return (
    latestDirectory(resolve(root, "years", year, "days"), /^\d{2}$/) ?? "1"
  );
}
