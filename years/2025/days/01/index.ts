const parseInput = (rawInput: string) => rawInput;

export const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const lines = input.split("\n");
  let sum = 50;
  let zeros = 0;
  for (const line of lines) {
    const [direction, amount] = [line.charAt(0), parseInt(line.substring(1))];
    sum = (sum + amount * (direction == "L" ? -1 : 1)) % 100;

    if (sum == 0) {
      zeros++;
    }
  }
  return zeros.toString();
};

export const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const lines = input.split("\n");
  let sum = 50;
  let zeros = 0;
  for (const line of lines) {
    const [direction, amount] = [line.charAt(0), parseInt(line.substring(1))];
    const modifier = direction == "L" ? -1 : 1;
    const fullTurns = Math.floor(amount / 100);
    zeros += fullTurns;

    const extraTurns = amount % 100;
    const relativeSum = sum + modifier * extraTurns;
    if (sum != 0 && (relativeSum <= 0 || relativeSum >= 100)) {
      zeros++;
    }

    sum = (100 + relativeSum) % 100;
  }
  return zeros.toString();
};
