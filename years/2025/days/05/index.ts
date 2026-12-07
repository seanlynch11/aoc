import type { DayDefinition } from "../../../../helpers/utils.ts";

type Range = { start: number; end: number };

function parseInput(input: string): { ranges: Range[]; ids: number[] } {
  const [rawRanges, rawIds] = input.trim().split(/\r?\n\r?\n/);
  if (!rawRanges || rawIds === undefined) throw new Error("Invalid inventory input.");

  const ranges = rawRanges.split(/\r?\n/).map((line) => {
    const match = /^(\d+)-(\d+)$/.exec(line);
    if (!match) throw new Error(`Invalid ID range: ${line}`);
    return { start: Number(match[1]), end: Number(match[2]) };
  });
  const ids = rawIds
    .split(/\r?\n/)
    .filter(Boolean)
    .map((id) => {
      const value = Number(id);
      if (!Number.isInteger(value)) throw new Error(`Invalid ID: ${id}`);
      return value;
    });
  return { ranges, ids };
}

const part1 = (input: string) => {
  const { ranges, ids } = parseInput(input);
  return ids.filter((id) =>
    ranges.some(({ start, end }) => id >= start && id <= end),
  ).length;
};

const part2 = (input: string) => {
  const { ranges } = parseInput(input);
  const sorted = ranges.toSorted((a, b) => a.start - b.start);
  const merged: Range[] = [];
  for (const range of sorted) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end + 1) {
      previous.end = Math.max(previous.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged.reduce((total, { start, end }) => total + end - start + 1, 0);
};

const sample = "1-3\n6-8\n\n2\n5\n7";

export const day: DayDefinition = {
  part1: {
    tests: [{ input: sample, expected: 2 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: sample, expected: 6 }],
    solution: part2,
  },
  trimTestInputs: true,
};
