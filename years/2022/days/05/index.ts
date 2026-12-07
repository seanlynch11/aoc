import type { DayDefinition } from "../../../../helpers/utils.ts";

type Move = { count: number; from: number; to: number };

function parseInput(input: string): { stacks: string[][]; moves: Move[] } {
  const [rawStacks, rawMoves] = input.trimEnd().split(/\r?\n\r?\n/);
  if (!rawStacks || !rawMoves) throw new Error("Invalid crate input.");
  const rows = rawStacks.split(/\r?\n/);
  const stackCount = rows.at(-1)?.trim().split(/\s+/).length ?? 0;
  const stacks = Array.from({ length: stackCount }, () => [] as string[]);

  for (let row = rows.length - 2; row >= 0; row--) {
    for (let stack = 0; stack < stackCount; stack++) {
      const crate = rows[row][stack * 4 + 1];
      if (crate && crate !== " ") stacks[stack].push(crate);
    }
  }

  const moves = rawMoves
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const values = line.match(/\d+/g)?.map(Number);
      if (!values || values.length !== 3) throw new Error(`Invalid move: ${line}`);
      const [count, from, to] = values;
      return { count, from: from - 1, to: to - 1 };
    });
  return { stacks, moves };
}

function rearrange(input: string, preserveOrder: boolean): string {
  const { stacks, moves } = parseInput(input);
  for (const { count, from, to } of moves) {
    const source = stacks[from];
    const destination = stacks[to];
    if (!source || !destination || count > source.length) {
      throw new Error("Move references an invalid stack or crate count.");
    }
    const crates = source.splice(source.length - count, count);
    destination.push(...(preserveOrder ? crates : crates.reverse()));
  }
  return stacks.map((stack) => stack.at(-1) ?? "").join("");
}

const part1 = (input: string) => rearrange(input, false);
const part2 = (input: string) => rearrange(input, true);

const sample = "[A] [C]\n[B] [D]\n 1   2\n\nmove 2 from 1 to 2";

export const day: DayDefinition = {
  part1: {
    tests: [{ input: sample, expected: "B" }],
    solution: part1,
  },
  part2: {
    tests: [{ input: sample, expected: "A" }],
    solution: part2,
  },
  trimTestInputs: true,
};
