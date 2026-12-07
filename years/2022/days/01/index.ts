import type { DayDefinition } from "../../../../helpers/utils.ts";

function calorieTotals(input: string): number[] {
  return input
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((group) =>
      group
        .split(/\r?\n/)
        .reduce((total, value) => total + Number(value), 0),
    );
}

const part1 = (input: string) => Math.max(...calorieTotals(input));

const part2 = (input: string) =>
  calorieTotals(input)
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((total, value) => total + value, 0);

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "3\n\n2\n\n1", expected: 3 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "3\n\n2\n\n1", expected: 6 }],
    solution: part2,
  },
  trimTestInputs: true,
};
