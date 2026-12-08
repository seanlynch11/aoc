function calorieTotals(input: string): number[] {
  return input
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((group) =>
      group.split(/\r?\n/).reduce((total, value) => total + Number(value), 0),
    );
}

export const part1 = (input: string) => Math.max(...calorieTotals(input));

export const part2 = (input: string) =>
  calorieTotals(input)
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((total, value) => total + value, 0);
