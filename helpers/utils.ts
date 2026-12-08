import type { Point } from "#helpers/types.ts";

/**
 * Splits a string input into an array of lines.
 * @param input The input string.
 * @returns An array of lines.
 */
export function lines(input: string): string[] {
  return input.trim().split(/\r?\n/);
}

/**
 * Converts a string input into a 2D grid of characters.
 * @param input The input string.
 * @returns A 2D array of characters.
 */
export function grid(input: string): string[][] {
  return lines(input).map((line) => [...line]);
}

/**
 * Checks if a given point is within the bounds of a 2D array.
 * @param values The 2D array to check against.
 * @param point The point to check, represented as [row, column].
 * @returns True if the point is within bounds, false otherwise.
 */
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

/**
 * Returns the four neighboring points (up, right, down, left) of a given point.
 * @param point The point to find neighbors for, represented as [row, column].
 * @returns An array of neighboring points.
 */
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
