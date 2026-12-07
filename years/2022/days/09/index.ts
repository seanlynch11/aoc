import type { DayDefinition } from "../../../../helpers/utils.ts";

type Point = [x: number, y: number];
const directions: Record<string, Point> = {
  R: [1, 0],
  U: [0, 1],
  L: [-1, 0],
  D: [0, -1],
};

function positionsVisited(input: string, ropeLength: number): number {
  const rope: Point[] = Array.from({ length: ropeLength }, () => [0, 0]);
  const visited = new Set(["0|0"]);

  for (const line of input.trim().split(/\r?\n/)) {
    const [direction, distanceValue] = line.split(/\s+/);
    const delta = directions[direction];
    const distance = Number(distanceValue);
    if (!delta || !Number.isInteger(distance) || distance < 0) {
      throw new Error(`Invalid rope movement: ${line}`);
    }

    for (let step = 0; step < distance; step++) {
      rope[0][0] += delta[0];
      rope[0][1] += delta[1];
      for (let index = 1; index < rope.length; index++) {
        const previous = rope[index - 1];
        const current = rope[index];
        const dx = previous[0] - current[0];
        const dy = previous[1] - current[1];
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          current[0] += Math.sign(dx);
          current[1] += Math.sign(dy);
        }
      }
      const tail = rope.at(-1)!;
      visited.add(`${tail[0]}|${tail[1]}`);
    }
  }

  return visited.size;
}

const part1 = (input: string) => positionsVisited(input, 2);
const part2 = (input: string) => positionsVisited(input, 10);

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "R 1", expected: 1 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "R 1", expected: 1 }],
    solution: part2,
  },
  trimTestInputs: true,
};
