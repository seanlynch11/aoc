import type { DayDefinition } from "../../../../helpers/utils.ts";

function priority(item: string): number {
  const code = item.charCodeAt(0);
  if (code >= 97 && code <= 122) return code - 96;
  if (code >= 65 && code <= 90) return code - 38;
  throw new Error(`Invalid item type: ${item}`);
}

function commonItem(groups: string[]): string {
  const [first, ...rest] = groups;
  const item = [...new Set(first)].find((value) =>
    rest.every((group) => group.includes(value)),
  );
  if (!item) throw new Error("No common item found.");
  return item;
}

const part1 = (input: string) =>
  input
    .trim()
    .split(/\r?\n/)
    .reduce((total, sack) => {
      const midpoint = sack.length / 2;
      if (!Number.isInteger(midpoint)) throw new Error("Sack has odd length.");
      return (
        total +
        priority(
          commonItem([sack.slice(0, midpoint), sack.slice(midpoint)]),
        )
      );
    }, 0);

const part2 = (input: string) => {
  const sacks = input.trim().split(/\r?\n/);
  if (sacks.length % 3 !== 0) throw new Error("Expected complete groups of 3 sacks.");
  let total = 0;
  for (let index = 0; index < sacks.length; index += 3) {
    total += priority(commonItem(sacks.slice(index, index + 3)));
  }
  return total;
};

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "abca", expected: 1 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "ax\nay\naz", expected: 1 }],
    solution: part2,
  },
  trimTestInputs: true,
};
