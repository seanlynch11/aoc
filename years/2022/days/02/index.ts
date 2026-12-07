import type { DayDefinition } from "../../../../helpers/utils.ts";

const shapeScore: Record<string, number> = { X: 1, Y: 2, Z: 3 };
const opponentScore: Record<string, number> = { A: 1, B: 2, C: 3 };

function rounds(input: string): Array<[string, string]> {
  return input
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [opponent, player] = line.split(/\s+/);
      if (!opponent || !player) throw new Error(`Invalid round: ${line}`);
      return [opponent, player];
    });
}

const part1 = (input: string) =>
  rounds(input).reduce((total, [opponent, player]) => {
    const theirs = opponentScore[opponent];
    const mine = shapeScore[player];
    if (!theirs || !mine) throw new Error("Invalid rock-paper-scissors shape.");
    const outcome = mine === theirs ? 3 : (mine - theirs + 3) % 3 === 1 ? 6 : 0;
    return total + mine + outcome;
  }, 0);

const part2 = (input: string) =>
  rounds(input).reduce((total, [opponent, outcome]) => {
    const theirs = opponentScore[opponent];
    if (!theirs || !["X", "Y", "Z"].includes(outcome)) {
      throw new Error("Invalid rock-paper-scissors round.");
    }
    const mine =
      outcome === "Y"
        ? theirs
        : outcome === "Z"
          ? (theirs % 3) + 1
          : ((theirs + 1) % 3) + 1;
    const score = outcome === "X" ? 0 : outcome === "Y" ? 3 : 6;
    return total + mine + score;
  }, 0);

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "A Y", expected: 8 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "A Y", expected: 4 }],
    solution: part2,
  },
  trimTestInputs: true,
};
