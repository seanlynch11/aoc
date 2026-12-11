import { lines } from "#helpers/utils.ts";

export const part1 = (rawInput: string) => {
  const sortable = getSortable(rawInput);
  const highest = sortable.toSorted((a, b) => b[1] - a[1]);
  return highest[0][0] * highest[1][0] * highest[2][0];
};

export const part2 = (rawInput: string) => {
  const sortable = getSortable(rawInput);
  const lowest = sortable.toSorted((a, b) => a[1] - b[1]);
  return lowest[0][0] * lowest[1][0] * lowest[2][0];
};

const getSortable = (rawInput: string) => {
  const registry = new Map<number, number>();
  lines(rawInput)
    .filter(Boolean)
    .map(Number)
    .forEach((line) => {
      if (!registry.has(line)) {
        registry.set(line, 1);
      } else {
        registry.set(line, (registry.get(line) || 0) + 1);
      }
    });

  return Array.from(registry.entries());
};
