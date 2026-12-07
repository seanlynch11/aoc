import type { DayDefinition } from "../../../../helpers/utils.ts";

function markerPosition(input: string, size: number): number {
  const stream = input.trim();
  for (let end = size; end <= stream.length; end++) {
    if (new Set(stream.slice(end - size, end)).size === size) return end;
  }
  throw new Error(`No marker of length ${size} found.`);
}

const part1 = (input: string) => markerPosition(input, 4);
const part2 = (input: string) => markerPosition(input, 14);

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "abcd", expected: 4 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "abcdefghijklmn", expected: 14 }],
    solution: part2,
  },
  trimTestInputs: true,
};
