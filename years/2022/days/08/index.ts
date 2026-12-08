import type { DayDefinition } from "@helpers/types.ts";

function parseGrid(input: string): number[][] {
  return input
    .trim()
    .split(/\r?\n/)
    .map((row) => [...row].map(Number));
}

const part1 = (input: string) => {
  const trees = parseGrid(input);
  let visible = 0;
  for (let row = 0; row < trees.length; row++) {
    for (let column = 0; column < trees[row].length; column++) {
      const height = trees[row][column];
      const directions = [
        trees[row].slice(0, column),
        trees[row].slice(column + 1),
        trees.slice(0, row).map((line) => line[column]),
        trees.slice(row + 1).map((line) => line[column]),
      ];
      if (directions.some((line) => line.every((tree) => tree < height))) {
        visible++;
      }
    }
  }
  return visible;
};

const part2 = (input: string) => {
  const trees = parseGrid(input);
  let best = 0;
  for (let row = 0; row < trees.length; row++) {
    for (let column = 0; column < trees[row].length; column++) {
      const height = trees[row][column];
      const directions: number[][] = [
        trees[row].slice(0, column).reverse(),
        trees[row].slice(column + 1),
        trees
          .slice(0, row)
          .map((line) => line[column])
          .reverse(),
        trees.slice(row + 1).map((line) => line[column]),
      ];
      const score = directions.reduce((total, direction) => {
        let distance = 0;
        for (const tree of direction) {
          distance++;
          if (tree >= height) break;
        }
        return total * distance;
      }, 1);
      best = Math.max(best, score);
    }
  }
  return best;
};

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "5", expected: 1 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "5", expected: 0 }],
    solution: part2,
  },
  trimTestInputs: true,
};
