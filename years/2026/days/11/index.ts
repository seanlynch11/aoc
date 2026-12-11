import { lines } from "#helpers/utils.ts";

const START = 2026;
const END = 2026;

export const part1 = (input: string) => {
  const inputLines = lines(input).map((line) =>
    line.substring(6).split(" if "),
  );

  let val = START;
  for (const [operation, condition] of inputLines) {
    if (shouldPerformOperation(val, condition)) {
      val = performOperation(val, operation);
    }
  }

  return val;
};

export const part2 = (input: string) => {
  const inputLines = lines(input)
    .map((line) => line.substring(6).split(" if "))
    .toReversed();

  let vals = new Set<number>([END]);
  for (const [operation, condition] of inputLines) {
    const nextVals = new Set<number>();
    for (const val of vals) {
      const previousVal = performReverseOperation(val, operation);
      if (shouldPerformOperation(previousVal, condition)) {
        nextVals.add(previousVal);
      }

      if (!shouldPerformOperation(val, condition)) {
        nextVals.add(val);
      }
    }
    vals = nextVals;
  }

  return vals.size;
};

const performOperation = (value: number, operation: string) => {
  if (operation.includes(" - ")) {
    const [a, b] = operation.replace("acc", value.toString()).split(" - ");
    return Number(a) - Number(b);
  }
  if (operation.includes(" + ")) {
    const [a, b] = operation.replace("acc", value.toString()).split(" + ");
    return Number(a) + Number(b);
  }

  return value;
};

const performReverseOperation = (value: number, operation: string) => {
  if (operation.includes(" - ")) {
    const [a, b] = operation.split(" - ");
    if (a === "acc") {
      return value + Number(b);
    }
    if (b === "acc") {
      return Number(a) - value;
    }
    return value;
  }

  if (operation.includes(" + ")) {
    const [a, b] = operation.split(" + ");
    if (a === "acc") {
      return value - Number(b);
    }
    if (b === "acc") {
      return value - Number(a);
    }
    return value;
  }

  return value;
};

const shouldPerformOperation = (value: number, condition: string): boolean => {
  if (!condition) {
    return true;
  }

  if (condition.includes(" < ")) {
    const [a, b] = condition.replace("acc", value.toString()).split(" < ");
    return Number(a) < Number(b);
  }
  if (condition.includes(" > ")) {
    const [a, b] = condition.replace("acc", value.toString()).split(" > ");
    return Number(a) > Number(b);
  }

  return false;
};
