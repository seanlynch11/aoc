import type { DayDefinition } from "@helpers/types.ts";

export const day: DayDefinition = {
  part1: {
    tests: [
      // { sampleFile: "1", expected: 0 },
    ],
    solution: (input: string) => {
      const lines = input.trim().split(/\r?\n/);
      return lines.length;
    },
  },
  part2: {
    tests: [],
    solution: (input: string) => {
      const lines = input.trim().split(/\r?\n/);
      return lines.length;
    },
  },
  trimTestInputs: true,
};
