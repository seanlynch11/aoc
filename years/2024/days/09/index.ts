const parseInput = (rawInput: string) => rawInput;

export const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);
  let parsedInput = input.split("").map((x) => parseInt(x));
  let result: number[] = [];
  let fragmentIdx = parsedInput.length - 1 - ((parsedInput.length - 1) % 2);

  parsedInput.forEach((size, idx) => {
    const isFile = !(idx % 2);
    if (isFile) {
      for (let block = 0; block < size; block++) {
        result.push(idx / 2);
      }
    } else {
      for (let block = 0; block < size; block++) {
        if (!parsedInput[fragmentIdx]) {
          parsedInput[fragmentIdx - 1] = 0;
          fragmentIdx -= 2;
        }
        result.push(fragmentIdx / 2);
        parsedInput[fragmentIdx]--;
      }
    }
  });

  return result.reduce((sum, item, idx) => sum + item * idx, 0);
};

export const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);
  let parsedInput = input.split("").map((x) => parseInt(x));
  let result: number[] = [];
  let searchStartIdx = parsedInput.length - 1 - ((parsedInput.length - 1) % 2);

  return result.reduce((sum, item, idx) => sum + item * idx, 0);
};
