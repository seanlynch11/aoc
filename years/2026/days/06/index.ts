import { lines } from "#helpers/utils.ts";

type Coordinate = [number, number];

export const part1 = (input: string) => {
  const { nodes } = parseInput(input);

  removeOutside(nodes);

  return Number([...nodes.keys()][0]);
};

export const part2 = (input: string) => {
  const { lightToFind, lights, nodes } = parseInput(input);
  console.log("find:", lightToFind);
  console.log("lights:", lights);
  console.log(nodes);

  const candidates = new Map<number, Coordinate[]>();

  return;
};

const parseInput = (input: string) => {
  const [lightToFind, light1, light2, light3, ...graphLines] = lines(input);
  const lights = new Map<number, Coordinate>([
    [1, parsePosition(light1)],
    [2, parsePosition(light2)],
    [3, parsePosition(light3)],
  ]);

  return {
    lightToFind,
    lights,
    nodes: getGraph(graphLines),
  };
};

const parsePosition = (line: string): Coordinate => {
  const [x, y] = line.split(",").map(Number);
  return [x, y];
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
