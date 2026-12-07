import type { DayDefinition } from "../../../../helpers/utils.ts";

function registerValues(input: string): number[] {
  let register = 1;
  const values: number[] = [];
  for (const instruction of input.trim().split(/\r?\n/)) {
    if (instruction === "noop") {
      values.push(register);
    } else if (instruction.startsWith("addx ")) {
      const value = Number(instruction.slice(5));
      if (!Number.isFinite(value)) throw new Error(`Invalid instruction: ${instruction}`);
      values.push(register, register);
      register += value;
    } else {
      throw new Error(`Invalid instruction: ${instruction}`);
    }
  }
  return values;
}

const part1 = (input: string) =>
  registerValues(input).reduce((total, register, index) => {
    const cycle = index + 1;
    return cycle >= 20 && (cycle - 20) % 40 === 0
      ? total + cycle * register
      : total;
  }, 0);

const part2 = (input: string) => {
  const pixels = registerValues(input).map((register, index) =>
    Math.abs((index % 40) - register) <= 1 ? "#" : ".",
  );
  const rows: string[] = [];
  for (let index = 0; index < pixels.length; index += 40) {
    rows.push(pixels.slice(index, index + 40).join(""));
  }
  return rows.join("\n");
};

export const day: DayDefinition = {
  part1: {
    tests: [{ input: "noop", expected: 0 }],
    solution: part1,
  },
  part2: {
    tests: [{ input: "noop", expected: "#" }],
    solution: part2,
  },
  trimTestInputs: true,
};
