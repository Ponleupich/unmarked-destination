// Order the chosen places into a short route from start to finish. Pure functions, no DOM.
// `cost(a, b)` returns the estimated hours between two route items. The first and last items never move.

/** Total cost of a route. */
export function routeCost(route, cost) {
  let s = 0;
  for (let i = 1; i < route.length; i++) s += cost(route[i - 1], route[i]);
  return s;
}

/** Where inserting `item` adds the least time: { pos, added }. pos is the index it would take. */
export function cheapestInsertion(route, item, cost) {
  let best = { pos: 1, added: Infinity };
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const added = cost(a, item) + cost(item, b) - cost(a, b);
    if (added < best.added - 1e-9) best = { pos: i, added };
  }
  return best;
}

/** Return a new route with `item` inserted at its cheapest position. */
export function insertCheapest(route, item, cost) {
  const { pos } = cheapestInsertion(route, item, cost);
  return [...route.slice(0, pos), item, ...route.slice(pos)];
}

/**
 * 2-opt improvement: reverse inner stretches while that makes the route shorter.
 * Never returns a longer route; start and finish stay in place.
 */
export function twoOpt(route, cost, maxRounds = 50) {
  let best = route.slice(), bestCost = routeCost(best, cost);
  for (let round = 0; round < maxRounds; round++) {
    let improved = false;
    for (let i = 1; i < best.length - 2; i++) {
      for (let j = i + 1; j < best.length - 1; j++) {
        const cand = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)];
        const c = routeCost(cand, cost);
        if (c < bestCost - 1e-9) { best = cand; bestCost = c; improved = true; }
      }
    }
    if (!improved) break;
  }
  return best;
}

/** Greedy insertion of every item (in the order given), then 2-opt. */
export function buildRoute(start, end, items, cost) {
  let route = [start, end];
  for (const it of items) route = insertCheapest(route, it, cost);
  return twoOpt(route, cost);
}
