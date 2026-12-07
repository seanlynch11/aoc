import type { DayDefinition } from "../../../../helpers/utils.ts";

type Range = readonly [start: number, end: number];

function parseRange(value: string): Range {
  const [start, end] = value.split("-").map(Number);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new Error(`Invalid range: ${value}`);
  }
  return [start, end];
}

function pairs(input: string): Array<[Range, Range]> {
  return input
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [first, second] = line.split(",");
      if (!first || !second) throw new Error(`Invalid assignment pair: ${line}`);
      return [parseRange(first), parseRange(second)];
    });
}

const part1 = (input: string) =>
  pairs(input).filter(
    ([[aStart, aEnd], [bStart, bEnd]]) =>
      (aStart >= bStart && aEnd <= bEnd) ||
      (bStart >= aStart && bEnd <= aEnd),
  ).length;

const part2 = (input: string) =>
  pairs(input).filter(
    ([[aStart, aEnd], [bStart, bEnd]]) =>
      aStart <= bEnd && bStart <= aEnd,
  ).length;

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "1-3,2-2", expected: 1 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "1-3,2-2", expected: 1 }],
    solution: part2,
  },
  trimTestInputs: true,
};
