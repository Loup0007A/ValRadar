import type { Stop } from './shoppingPlan';

interface Point {
  x: number;
  z: number;
}

const placeOf = (stop: Stop): Point => stop.purchases[0]?.offer.location ?? { x: 0, z: 0 };
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);
const lengthOf = (path: readonly Point[]): number =>
  path.slice(1).reduce((sum, point, index) => sum + distance(path[index] ?? point, point), 0);

const SPAWN: Point = { x: 0, z: 0 };

/**
 * Ordre de visite court en partant du spawn : au plus proche d'abord, puis on dénoue les
 * croisements en retournant des tronçons tant que le trajet raccourcit.
 */
export function orderStops(stops: readonly Stop[]): Stop[] {
  const remaining = [...stops];
  const order: Stop[] = [];
  let here = SPAWN;
  while (remaining.length > 0) {
    const distances = remaining.map((stop) => distance(here, placeOf(stop)));
    const [next] = remaining.splice(distances.indexOf(Math.min(...distances)), 1);
    if (!next) break;
    order.push(next);
    here = placeOf(next);
  }

  const lengthWith = (candidate: readonly Stop[]) => lengthOf([SPAWN, ...candidate.map(placeOf)]);
  let best = order;
  let improved = true;
  while (improved) {
    improved = false;
    for (let from = 0; from < best.length - 1; from++) {
      for (let to = from + 1; to < best.length; to++) {
        const candidate = [
          ...best.slice(0, from),
          ...best.slice(from, to + 1).reverse(),
          ...best.slice(to + 1),
        ];
        if (lengthWith(candidate) < lengthWith(best) - 0.001) {
          best = candidate;
          improved = true;
        }
      }
    }
  }
  return best;
}
