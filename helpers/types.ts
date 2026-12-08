export type Solver = (input: string) => unknown | Promise<unknown>;

export type Point = readonly [row: number, column: number];
