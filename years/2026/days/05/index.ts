export const part1 = (input: string) => {
  let buttons = input.match(/(?<=\[).*?(?=\])/g) || [];
  const combos = enumeratePermutations(buttons, 3);
  // console.log(combos);
  const results = new Set<number>();
  combos.forEach((combo) => {
    let dec = 0;
    combo.forEach((button) => {
      dec = router(dec, button);
    });
    results.add(dec);
  });

  return [...results].reduce((total, val) => total + val, 0);
};

export const part2 = (input: string) => {
  let buttons = input.match(/(?<=\[).*?(?=\])/g) || [];

  const seen = new Set<number>();
  seen.add(0);
  const newlySeen = [0];

  while (newlySeen.length) {
    const nextEval = newlySeen.shift()!;
    const nextVals = buttons.map((button) => {
      return router(nextEval, button);
    });
    nextVals.forEach((val) => {
      if (!seen.has(val) && val < 10000) {
        seen.add(val);
        newlySeen.push(val);
      }
    });
  }

  return [...seen].reduce((total, val) => total + val, 0);
};

const router = (dec: number, button: string) => {
  if (button.includes("*")) {
    const value = Number(button.split("*")[1]);
    return mult(dec, value);
  }

  if (button.includes("/")) {
    const value = Number(button.split("/")[1]);
    return div(dec, value);
  }

  if (button === "oct") {
    return oct(dec);
  }

  if (button === "bksp") {
    return bksp(dec);
  }

  if (button.includes("->")) {
    let [a, b] = button.split("->");
    return aToB(dec, Number(a), Number(b));
  }

  return append(dec, Number(button));
};

const enumeratePermutations = (options: string[], size: number): string[][] => {
  if (options.length === 0 || size <= 0) return [];

  const result: string[][] = [];
  let level: string[][] = [[]];

  for (let len = 1; len <= size; len++) {
    const nextLevel: string[][] = [];

    for (const perm of level) {
      for (const option of options) {
        const nextPerm = [...perm, option];
        nextLevel.push(nextPerm);
        result.push(nextPerm);
      }
    }

    level = nextLevel;
  }

  return result;
};

const oct = (dec: number) => {
  return Number(dec.toString(8));
};

const bksp = (dec: number) => {
  return Math.floor(dec / 10);
};

const aToB = (dec: number, a: number, b: number) => {
  return Number(dec.toString().replaceAll(a.toString(), b.toString()));
};

const div = (dec: number, value: number) => {
  return Math.floor(dec / value);
};

const mult = (dec: number, value: number) => {
  return dec * value;
};

const append = (dec: number, value: number) => {
  if (dec == 0) return value;
  return dec * 10 + value;
};
