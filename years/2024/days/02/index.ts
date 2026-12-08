const parseInput = (rawInput: string) => rawInput;

export const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);
  return input.split("\n").reduce((sum, row) => {
    let lastNum;
    let lastDiff;
    for (const item of row.match(/\d+/g) ?? []) {
      const nextNum = parseInt(item);
      let nextDiff;
      if (lastNum === undefined) {
        lastNum = nextNum;
        continue;
      }
      nextDiff = lastNum - nextNum;
      if (Math.abs(nextDiff) < 1 || Math.abs(nextDiff) > 3) {
        return sum;
      }
      if (!lastDiff) {
        lastNum = nextNum;
        lastDiff = nextDiff;
        continue;
      }
      if ((lastDiff < 0 && nextDiff > 0) || (lastDiff > 0 && nextDiff < 0)) {
        return sum;
      }
      lastNum = nextNum;
      lastDiff = nextDiff;
    }
    return ++sum;
  }, 0);
};

const testRow = (row: string[], canSkip = true): boolean => {
  let lastNum: number | undefined;
  let isIncreasing;
  // console.log(row, canSkip);
  for (let i = 0; i < row.length; i++) {
    let nextNum = parseInt(row[i]);
    if (lastNum === undefined) {
      lastNum = nextNum;
      continue;
    }
    let nextDiff = nextNum - lastNum;
    if (Math.abs(nextDiff) < 1 || Math.abs(nextDiff) > 3) {
      // console.log('retrying without numbers');
      return (
        canSkip &&
        row.some((item, idx) =>
          testRow([...row.slice(0, idx), ...row.slice(idx + 1)], false),
        )
      );
    }
    if (
      isIncreasing != undefined &&
      ((nextDiff < 0 && isIncreasing) || (nextDiff > 0 && !isIncreasing))
    ) {
      return (
        canSkip &&
        row.some((item, idx) =>
          testRow([...row.slice(0, idx), ...row.slice(idx + 1)], false),
        )
      );
    }
    if (isIncreasing === undefined) {
      isIncreasing = nextDiff > 0;
    }
    lastNum = nextNum;
  }
  return true;
};

export const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);
  return input.split("\n").reduce((sum, row) => {
    const parsedRow = row.match(/\d+/g) ?? [];
    return testRow(parsedRow, true) ? ++sum : sum;
  }, 0);
};
