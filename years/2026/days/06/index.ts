import { lines } from "#helpers/utils.ts";

export const part1 = (input: string) => {
  const inputLines = lines(input);

  const nodes = getGraph(inputLines);

  removeOutside(nodes);

  return Number([...nodes.keys()][0]);
};

export const part2 = (input: string) => {
  const light1 = [47, 30];
  const light2 = [29, 59];
  const light3 = [56, 35];

  const [lightToFind, ...inputLines] = lines(input);

  const nodes = getGraph(inputLines);
  console.log("find:", lightToFind);
  console.log(nodes);
  return;
};

// create node graph
const getGraph = (lines: string[]) => {
  let nodes = new Map<string, string[]>();
  lines.forEach((line) => {
    let [base, connections] = line.split("-");
    connections.split(",").forEach((connection) => {
      addConnected(nodes, base, connection);
      addConnected(nodes, connection, base);
    });
  });

  return nodes;
};

const addConnected = (
  nodes: Map<string, string[]>,
  base: string,
  connection: string,
) => {
  if (!nodes.has(base)) {
    nodes.set(base, []);
  }
  nodes.get(base)!.push(connection);
};

const removeOutside = (
  nodes: Map<string, string[]>,
  outside: Set<string> = new Set(),
) => {
  // No more nodes, return node
  if (nodes.size == 1) {
    return nodes;
  }

  let nextOutside = new Set<string>();

  // no outside yet, find the outside based on connections and start recursion
  if (!outside.size) {
    for (const [key, value] of nodes.entries()) {
      if (value.length < 4) {
        nextOutside.add(key);
      }
    }
    return removeOutside(nodes, nextOutside);
  }

  // outside defined, lets remove it and keep going with the next outside layer
  outside.forEach((node) => {
    nodes.get(node)?.forEach((connection) => {
      nextOutside.add(connection);
    });
  });
  outside.forEach((node) => {
    nextOutside.delete(node);
  });
  nextOutside.forEach((node) => {
    nodes.set(
      node,
      nodes.get(node)!.filter((node) => !outside.has(node)),
    );
  });
  outside.forEach((node) => {
    nodes.delete(node);
  });

  return removeOutside(nodes, nextOutside);
};
