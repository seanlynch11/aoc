function markerPosition(input: string, size: number): number {
  const stream = input.trim();
  for (let end = size; end <= stream.length; end++) {
    if (new Set(stream.slice(end - size, end)).size === size) return end;
  }
  throw new Error(`No marker of length ${size} found.`);
}

export const part1 = (input: string) => markerPosition(input, 4);
export const part2 = (input: string) => markerPosition(input, 14);
