/** Works out "7*6" or "(2+3)*4": whole numbers, + - * / and parentheses. */
export function evaluateSum(sum: string): number {
  const tokens = sum.match(/\d+|\S/g) ?? [];
  let at = 0;

  function atom(): number {
    const token = tokens[at++];
    if (token === "(") {
      const value = addition();
      if (tokens[at++] !== ")") throw new Error(`Missing ) in "${sum}"`);
      return value;
    }
    if (token === undefined || !/^\d+$/.test(token)) {
      throw new Error(`Expected a number in "${sum}"`);
    }
    return Number(token);
  }

  function multiplication(): number {
    let value = atom();
    while (tokens[at] === "*" || tokens[at] === "/") {
      const isTimes = tokens[at++] === "*";
      const next = atom();
      if (!isTimes && next === 0) throw new Error(`Divides by 0 in "${sum}"`);
      value = isTimes ? value * next : value / next;
    }
    return value;
  }

  function addition(): number {
    let value = multiplication();
    while (tokens[at] === "+" || tokens[at] === "-") {
      const isPlus = tokens[at++] === "+";
      const next = multiplication();
      value = isPlus ? value + next : value - next;
    }
    return value;
  }

  const value = addition();
  if (at < tokens.length) throw new Error(`Can't read "${sum}"`);
  return value;
}
