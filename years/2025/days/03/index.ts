import type { DayDefinition } from "../../../../helpers/utils.ts";

function maximizeJoltage(line: string, digitsToKeep: number): number {
  if (!/^\d+$/.test(line) || line.length < digitsToKeep) {
    throw new Error(`Invalid battery bank: ${line}`);
  }

  let start = 0;
  let joltage = "";
  for (let position = 0; position < digitsToKeep; position++) {
    const lastStart = line.length - (digitsToKeep - position);
    let bestIndex = start;
    for (let index = start + 1; index <= lastStart; index++) {
      if (line[index] > line[bestIndex]) bestIndex = index;
    }
    joltage += line[bestIndex];
    start = bestIndex + 1;
  }
  return Number(joltage);
}

function totalJoltage(input: string, digitsToKeep: number): number {
  return input
    .trim()
    .split(/\r?\n/)
    .reduce((total, bank) => total + maximizeJoltage(bank, digitsToKeep), 0);
}

const part1 = (input: string) => totalJoltage(input, 2);
const part2 = (input: string) => totalJoltage(input, 12);

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "123", expected: 23 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "123456789012", expected: 123_456_789_012 }],
    solution: part2,
  },
  trimTestInputs: true,
};
