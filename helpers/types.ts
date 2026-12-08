export type Solver = (input: string) => unknown | Promise<unknown>;

export type TestCase =
  | { input: string; expected: unknown }
  | { sampleFile: string; expected: unknown };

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
