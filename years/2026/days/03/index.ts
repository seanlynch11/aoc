import { grid, lines } from "#helpers/utils.ts";

const TREE = "#";

const parseInput = (rawInput: string): string[] => lines(rawInput);

export const part1 = (rawInput: string) => {
  const lineInput = parseInput(rawInput);
  const treePositions = lineInput.map((line, rowNum) => {
    // find all indexes of trees in the line with regex
    return [...line.matchAll(new RegExp(TREE, "g"))].map((m) => m.index);
  });

  const pairs = treePositions.map((line, rowNum) => {
    if (line.length < 2) return;

    return line.flatMap((start, i, arr) =>
      arr.slice(i + 1).map((end) => [start, end]),
    );
  });

  const squares = pairs.reduce((squaresCount, line, rowNum) => {
    line?.forEach((pair) => {
      const [start, end] = pair;
      const rowToCheck = rowNum + (end - start);
      if (
        pairs[rowToCheck]?.some((pairToCheck) =>
          pairToCheck.every((num) => pair.includes(num)),
        )
      ) {
        squaresCount++;
      }
    });
    return squaresCount;
  }, 0);

  return squares;
};

// Squares can be found rotated on the grid at any angle
export const part2 = (rawInput: string) => {
  const lineInput = parseInput(rawInput);
  const treePositions = lineInput.map((line, rowNum) => {
    // find all indexes of trees in the line with regex
    return [...line.matchAll(new RegExp(TREE, "g"))].map((m) => m.index);
  });

  const trees = new Set(
    treePositions.flatMap((columns, y) => columns.map((x) => `${x},${y}`)),
  );
  const hasTree = (x: number, y: number) => trees.has(`${x},${y}`);
  const points = treePositions.flatMap((columns, y) =>
    columns.map((x) => ({ x, y })),
  );
  const squares = new Set<string>();

  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i];
      const b = points[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;

      for (const sign of [1, -1]) {
        const px = -dy * sign;
        const py = dx * sign;
        const c = { x: b.x + px, y: b.y + py };
        const d = { x: a.x + px, y: a.y + py };

        if (hasTree(c.x, c.y) && hasTree(d.x, d.y)) {
          squares.add(
            [a, b, c, d]
              .map(({ x, y }) => `${x},${y}`)
              .sort()
              .join("|"),
          );
        }
      }
    }
  }

  return squares.size;
};
