import type { DayDefinition } from "@helpers/types.ts";

const parseInput = (rawInput: string) => rawInput;

const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);

  return 3;
};

const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);

  return 1;
};

export const day: DayDefinition = {
  part1: {
    tests: [
      {
        sampleFile: "1",
        expected: 1,
      },
      {
        sampleFile: "2",
        expected: 1,
      },
    ],
    solution: part1,
  },
  part2: {
    tests: [
      // {
      //   input: ``,
      //   expected: "",
      // },
    ],
    solution: part2,
  },
  trimTestInputs: true,
};
