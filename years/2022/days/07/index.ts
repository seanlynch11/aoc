type Directory = {
  files: number;
  children: Map<string, Directory>;
};

function directorySizes(input: string): number[] {
  const root: Directory = { files: 0, children: new Map() };
  const path: Directory[] = [root];

  for (const line of input.trim().split(/\r?\n/)) {
    if (line === "$ cd /") {
      path.length = 1;
    } else if (line === "$ cd ..") {
      if (path.length > 1) path.pop();
    } else if (line.startsWith("$ cd ")) {
      const name = line.slice(5);
      const current = path.at(-1)!;
      let child = current.children.get(name);
      if (!child) {
        child = { files: 0, children: new Map() };
        current.children.set(name, child);
      }
      path.push(child);
    } else {
      const file = /^(\d+)\s/.exec(line);
      if (file) path.at(-1)!.files += Number(file[1]);
    }
  }

  const sizes: number[] = [];
  function visit(directory: Directory): number {
    const total =
      directory.files +
      [...directory.children.values()].reduce(
        (sum, child) => sum + visit(child),
        0,
      );
    sizes.push(total);
    return total;
  }
  visit(root);
  return sizes;
}

export const part1 = (input: string) =>
  directorySizes(input)
    .filter((size) => size <= 100_000)
    .reduce((sum, size) => sum + size, 0);

export const part2 = (input: string) => {
  const sizes = directorySizes(input);
  const rootSize = Math.max(...sizes);
  const needed = 30_000_000 - (70_000_000 - rootSize);
  const candidate = Math.min(...sizes.filter((size) => size >= needed));
  if (!Number.isFinite(candidate))
    throw new Error("No directory can free enough space.");
  return candidate;
};
