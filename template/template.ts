import type { DayDefinition } from "../helpers/utils.ts";

export const day: DayDefinition = {
  part1: {
    tests: [
      // { input: "example input", expected: 0 },
    ],
    solution: (input) => {
      const lines = input.trim().split(/\r?\n/);
      return lines.length;
    },
  },
  part2: {
    tests: [],
    solution: (input) => {
      const lines = input.trim().split(/\r?\n/);
      return lines.length;
    },
  },
  trimTestInputs: true,
};
