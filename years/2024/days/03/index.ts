const parseInput = (rawInput: string) => rawInput;

export const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const total = input.match(/mul\(\d+,\d+\)/g)?.reduce((sum, match) => {
    const [first, second] = match.slice(4, -1).split(",").map(Number);
    return sum + first * second;
  }, 0);
  return total;
};

export const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);
  let active = true;
  const matches = input.match(/mul\(\d+,\d+\)|don't\(\)|do\(\)/g) ?? [];
  const total = matches?.reduce((sum, match) => {
    if (match === "don't()") {
      active = false;
    } else if (match === "do()") {
      active = true;
    } else {
      if (active) {
        const [first, second] = match.slice(4, -1).split(",").map(Number);
        sum += first * second;
      }
    }
    return sum;
  }, 0);
  return total;
};
