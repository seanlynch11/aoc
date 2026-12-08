const parseInput = (rawInput: string) => rawInput;

const testValues = (
  goal: number,
  items: number[],
  prevTotal: number,
): boolean => {
  let nextVal = items.shift();
  if (!nextVal) {
    return prevTotal == goal;
  }

  return (
    testValues(goal, [...items], prevTotal * nextVal) ||
    testValues(goal, [...items], prevTotal + nextVal)
  );
};
export const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const lines = input
    .split("\n")
    .map((line) => line.match(/\d+/g)?.map((value) => parseInt(value)));

  const total = lines.reduce((tot, numbers) => {
    if (!numbers) {
      return tot;
    }
    let [goal, nextVal, ...items] = numbers;

    return testValues(goal, items, nextVal) ? tot + goal : tot;
  }, 0);

  return total;
};

const testOperations = (
  goal: number,
  items: number[],
  prevTotal: number,
): boolean => {
  let nextVal = items.shift();
  if (!nextVal) {
    return prevTotal == goal;
  }

  return (
    testOperations(goal, [...items], prevTotal * nextVal) ||
    testOperations(goal, [...items], prevTotal + nextVal) ||
    testOperations(goal, [...items], parseInt("" + prevTotal + nextVal))
  );
};
export const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const lines = input
    .split("\n")
    .map((line) => line.match(/\d+/g)?.map((value) => parseInt(value)));

  const total = lines.reduce((tot, numbers) => {
    if (!numbers) {
      return tot;
    }
    let [goal, nextVal, ...items] = numbers;
    return testOperations(goal, items, nextVal) ? tot + goal : tot;
  }, 0);

  return total;
};
