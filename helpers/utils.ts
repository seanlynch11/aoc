export type Solver = (input: string) => unknown | Promise<unknown>;

export interface TestCase {
  input: string;
  expected: unknown;
}

export interface Part {
  solution: Solver;
  tests?: TestCase[];
}

export interface DayDefinition {
  part1: Part;
  part2: Part;
  trimTestInputs?: boolean;
}

export type Point = readonly [row: number, column: number];

export function lines(input: string): string[] {
  return input.trim().split(/\r?\n/);
}

export function grid(input: string): string[][] {
  return lines(input).map((line) => [...line]);
}

export function inBounds<T>(
  values: readonly (readonly T[])[],
  [row, column]: Point,
): boolean {
  return (
    row >= 0 &&
    row < values.length &&
    column >= 0 &&
    column < (values[row]?.length ?? 0)
  );
}

export function neighbors4([row, column]: Point): Point[] {
  return [
    [row - 1, column],
    [row, column + 1],
    [row + 1, column],
    [row, column - 1],
  ];
}

export function sum(values: Iterable<number>): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

export function product(values: Iterable<number>): number {
  let total = 1;
  for (const value of values) total *= value;
  return total;
}
