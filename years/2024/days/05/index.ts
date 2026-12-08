const parseInput = (rawInput: string) => rawInput;

type Order = {
  afters: Set<string>;
  befores: Set<string>;
};

const buildOrderLookup = (orders: string) => {
  const orderLookup = new Map<string, Order>();
  orders.split("\n").forEach((order) => {
    const [before, after] = order.match(/\d+/g) ?? [];
    if (before === undefined || after === undefined) return;
    if (!orderLookup.has(before)) {
      orderLookup.set(before, {
        afters: new Set<string>(),
        befores: new Set<string>(),
      });
    }
    if (!orderLookup.has(after)) {
      orderLookup.set(after, {
        afters: new Set<string>(),
        befores: new Set<string>(),
      });
    }
    orderLookup.get(before)?.afters.add(after);
    orderLookup.get(after)?.befores.add(before);
  });
  return orderLookup;
};

export const part1 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const [orders, updates] = input.split("\n\n");

  const orderLookup = buildOrderLookup(orders);

  let total = 0;
  updates.split("\n").forEach((update) => {
    const updateList = update.match(/\d+/g);
    if (!updateList) {
      return;
    }

    let priorItem: string | undefined;
    for (let item of updateList) {
      if (priorItem === undefined) {
        priorItem = item;
        continue;
      }
      if (orderLookup.get(item)?.afters.has(priorItem)) {
        return;
      }
      priorItem = item;
    }
    total += parseInt(updateList[Math.floor(updateList.length / 2)]);
  });

  return total;
};

export const part2 = (rawInput: string) => {
  const input = parseInput(rawInput);
  const [orders, updates] = input.split("\n\n");

  const orderLookup = buildOrderLookup(orders);

  let total = 0;
  const badUpdates = updates.split("\n").map((update) => {
    const updateList = update.match(/\d+/g);
    if (!updateList) {
      return;
    }

    let priorItem: string | undefined;
    for (let item of updateList) {
      if (priorItem === undefined) {
        priorItem = item;
        continue;
      }
      if (orderLookup.get(item)?.afters.has(priorItem)) {
        return updateList;
      }
      priorItem = item;
    }
  });
  badUpdates
    .filter(
      (update): update is RegExpMatchArray =>
        update !== undefined && update.length > 0,
    )
    .forEach((update) => {
      update.sort((a, b) => {
        if (orderLookup.get(a)?.afters.has(b)) {
          return -1;
        } else {
          return 1;
        }
      });
      total += parseInt(update[Math.floor(update.length / 2)]);
    });

  return total;
};
