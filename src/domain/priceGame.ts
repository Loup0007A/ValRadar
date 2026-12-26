import type { Item } from './types';

export interface GameCard {
  item: Item;
  price: number;
}

/** En dessous de cet écart, la réponse tiendrait du hasard. */
const MIN_RATIO = 1.2;

export const gameCards = (items: readonly Item[]): GameCard[] =>
  items.flatMap((item) => (item.estimate ? [{ item, price: item.estimate.price }] : []));

/** Tire une carte dont le prix se distingue assez de la précédente ; null s'il n'y en a pas. */
export function drawCard(
  cards: readonly GameCard[],
  previous: GameCard | null,
  random: () => number,
): GameCard | null {
  const candidates = previous
    ? cards.filter(({ price }) => {
        const ratio = price / previous.price;
        return ratio >= MIN_RATIO || ratio <= 1 / MIN_RATIO;
      })
    : cards;
  return candidates[Math.floor(random() * candidates.length)] ?? null;
}
