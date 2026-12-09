import { lines } from "#helpers/utils.ts";

const MISC = "?";

export const part1 = (input: string) => {
  const inputLines = lines(input);

  let sum = inputLines.reduce((sum, line) => {
    const charSet = new Set(line.replaceAll(MISC, ""));
    if (!charSet.size) return sum + 1;

    return sum + checkLine(line, charSet);
  }, 0);

  return sum;
};

export const part2 = (input: string) => {
  const barcode = lines(input).join("");

  return checkPossibleGroupings(barcode);
};

// Part 1 Helpers

const checkLine = (line: string, charSet: Set<string>): number => {
  if (!line.includes(MISC)) {
    return checkGroupings(line, charSet);
  }

  let size = line.length;

  for (const char of charSet) {
    const newLine = line.replace(MISC, char);
    size = Math.min(size, checkLine(newLine, charSet));
  }

  return size;
};

const checkGroupings = (line: string, charSet: Set<string>): number => {
  for (let size = charSet.size; size <= line.length; size++) {
    const matcher = new RegExp(`.{1,${size}}`, "g");
    const groups = line.match(matcher);
    const isMatching = groups?.every((value, _, array) =>
      array[0].startsWith(value),
    );

    if (isMatching) {
      return size;
    }
  }

  return line.length;
};

// Part 2 Helpers

const checkPossibleGroupings = (line: string): number => {
  const minimumSize = new Set(line.replaceAll(MISC, "")).size;
  if (!minimumSize) return line.length;

  for (let size = minimumSize; size <= line.length; size++) {
    if (canRepeatWithSize(line, size)) return size;
  }

  return line.length;
};

const canRepeatWithSize = (line: string, size: number): boolean => {
  const knownCharacterByPosition = new Map<number, string>();

  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (character === MISC) continue;

    const positionInPattern = index % size;
    const knownCharacter = knownCharacterByPosition.get(positionInPattern);

    if (knownCharacter !== undefined && knownCharacter !== character) {
      return false;
    }

    knownCharacterByPosition.set(positionInPattern, character);
  }

  return true;
};
