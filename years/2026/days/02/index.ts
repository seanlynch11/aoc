import type { DayDefinition } from "../../../../helpers/utils.ts";

const parseInput = (rawInput: string) => rawInput;

type letter = "r" | 'o' | 'y' | 'g' | 'b' | 'v'

const order: Record<letter, number> = { 'r': 0, 'o': 1, 'y': 2, 'g': 3, 'b': 4, 'v': 5 }
const sortOrder: Record<letter, number> = { 'r': 6, 'o': 1, 'y': 2, 'g': 3, 'b': 4, 'v': 5 }

const partPosition = (input: letter[]) => {
  let position = 0;
  let current: letter = 'r';
  let next: letter | undefined;
  while (input.length) {
    next = input.shift();
    if (!next) break
    const nextOrder = order[next];
    const currentOrder = order[current];
    const diff = nextOrder - currentOrder;
    position += diff > 0 ? diff : 6 + diff;
    current = next;
  }

  return position;
}
const part1 = (rawInput: string) => {
  const input = parseInput(rawInput).split('') as letter[];
  return partPosition(input);
};

const part2 = (rawInput: string) => {
  const input = (parseInput(rawInput).split('') as letter[]).toSorted((a, b) => {
    const bOrder = sortOrder[b];
    const aOrder = sortOrder[a];
    return bOrder - aOrder;

  });

  return partPosition(input);
};

export const day: DayDefinition = {
  part1: {
    tests: [
      {
        input: `roygbv`,
        expected: 11,
      },
      {
        input: `vbgyor`,
        expected: 30,
      },
      {
        input: `vvvvvv`,
        expected: 35,
      },
    ],
    solution: part1,
  },
  part2: {
    tests: [
      {
        input: `rybryb`,
        expected: 32,
      },
      {
        input: `vrvbvg`,
        expected: 33,
      },
      {
        input: `groovyyoyo`,
        expected: 55,
      },
      {
        input: `roygbvroygbvroygbv`,
        expected: 103,
      },
    ],
    solution: part2,
  },
  trimTestInputs: true,
};
