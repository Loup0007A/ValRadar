export interface Tile<T> {
  value: T;
  /** Position et taille, en fraction du cadre. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Remplit un cadre de rectangles proportionnels à leur poids et aussi carrés que possible
 * (algorithme « squarified treemap »). `ratio` est la largeur du cadre divisée par sa hauteur.
 */
export function layoutTreemap<T>(
  values: readonly T[],
  weightOf: (value: T) => number,
  ratio: number,
): Tile<T>[] {
  const entries = values
    .map((value) => ({ value, weight: weightOf(value) }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight);
  const total = entries.reduce((sum, { weight }) => sum + weight, 0);
  const tiles: Tile<T>[] = [];
  // On travaille dans un cadre de hauteur 1 et de largeur `ratio`, ramené à des fractions à la fin.
  let [x, y, width, height] = [0, 0, ratio, 1];
  let index = 0;

  while (index < entries.length) {
    const side = Math.min(width, height);
    const areaOf = (at: number) => ((entries[at]?.weight ?? 0) / total) * ratio;
    let end = index + 1;
    let area = areaOf(index);
    let worst = worstRatio(area, area, area, side);
    while (end < entries.length) {
      const nextArea = area + areaOf(end);
      const nextWorst = worstRatio(areaOf(index), areaOf(end), nextArea, side);
      if (nextWorst > worst) break;
      [area, worst] = [nextArea, nextWorst];
      end++;
    }

    const thickness = area / side;
    let offset = 0;
    for (; index < end; index++) {
      const entry = entries[index];
      if (!entry) break;
      const length = areaOf(index) / thickness;
      tiles.push(
        width >= height
          ? {
              value: entry.value,
              x: x / ratio,
              y: y + offset,
              width: thickness / ratio,
              height: length,
            }
          : {
              value: entry.value,
              x: (x + offset) / ratio,
              y,
              width: length / ratio,
              height: thickness,
            },
      );
      offset += length;
    }
    if (width >= height) [x, width] = [x + thickness, width - thickness];
    else [y, height] = [y + thickness, height - thickness];
  }
  return tiles;
}

/** Allongement du rectangle le moins carré d'une rangée. */
function worstRatio(largest: number, smallest: number, area: number, side: number): number {
  const thickness = area / side;
  return Math.max(largest / thickness ** 2, thickness ** 2 / smallest);
}
