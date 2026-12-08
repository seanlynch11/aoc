import type { DayDefinition } from "@helpers/types.ts";

type Point = { row: number; column: number };

function parseGrid(input: string): string[][] {
  return input
    .trim()
    .split(/\r?\n/)
    .map((line) => [...line]);
}

function isRoll(grid: string[][], { row, column }: Point): boolean {
  return grid[row]?.[column] === "@";
}

function neighborCount(grid: string[][], { row, column }: Point): number {
  let count = 0;
  for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
    for (let columnOffset = -1; columnOffset <= 1; columnOffset++) {
      if (rowOffset === 0 && columnOffset === 0) continue;
      if (
        isRoll(grid, { row: row + rowOffset, column: column + columnOffset })
      ) {
        count++;
      }
    }
  }
  return count;
}

const part1 = (input: string) => {
  const grid = parseGrid(input);
  let accessible = 0;
  for (let row = 0; row < grid.length; row++) {
    for (let column = 0; column < grid[row].length; column++) {
      const point = { row, column };
      if (isRoll(grid, point) && neighborCount(grid, point) < 4) accessible++;
    }
  }
  return accessible;
};

const part2 = (input: string) => {
  const grid = parseGrid(input);
  let removed = 0;
  while (true) {
    const toRemove: Point[] = [];
    for (let row = 0; row < grid.length; row++) {
      for (let column = 0; column < grid[row].length; column++) {
        const point = { row, column };
        if (isRoll(grid, point) && neighborCount(grid, point) < 4) {
          toRemove.push(point);
        }
      }
    }
    if (toRemove.length === 0) return removed;
    for (const { row, column } of toRemove) grid[row][column] = ".";
    removed += toRemove.length;
  }
};

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "@.", expected: 1 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "@.", expected: 1 }],
    solution: part2,
  },
  trimTestInputs: true,
};
