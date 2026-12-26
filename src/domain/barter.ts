import type { Catalog } from './catalog';
import type { Item } from './types';

export interface Load {
  itemId: string;
  quantity: number;
}

export interface Weighed {
  item: Item;
  quantity: number;
  /** Valeur au prix conseillé ; null si l'objet n'a pas de prix connu. */
  value: number | null;
}

export interface Pan {
  loads: Weighed[];
  money: number;
  total: number;
}

export function weigh(loads: readonly Load[], money: number, catalog: Catalog): Pan {
  const weighed = loads.flatMap(({ itemId, quantity }): Weighed[] => {
    const item = catalog.byId.get(itemId);
    if (!item) return [];
    return [{ item, quantity, value: item.estimate ? item.estimate.price * quantity : null }];
  });
  return {
    loads: weighed,
    money,
    total: money + weighed.reduce((sum, { value }) => sum + (value ?? 0), 0),
  };
}

export interface Verdict {
  /** De −1 (tu donnes beaucoup trop) à 1 (tu y gagnes beaucoup). */
  tilt: number;
  /** Ce que tu reçois moins ce que tu donnes. */
  gain: number;
  isFair: boolean;
  /** Objets sans prix connu : tant qu'il y en a, on ne peut pas trancher. */
  unpriced: Item[];
  /** Vrai si un prix repose sur trop peu de données. */
  isUnsure: boolean;
}

/** Sous 5 % d'écart, l'échange est équitable : les prix ne sont pas plus précis que ça. */
const FAIR_GAP = 0.05;

export function judgeTrade(given: Pan, received: Pan): Verdict {
  const gain = received.total - given.total;
  const biggest = Math.max(given.total, received.total);
  const gap = biggest > 0 ? gain / biggest : 0;
  const loads = [...given.loads, ...received.loads];
  const unpriced = loads.filter(({ value }) => value === null).map(({ item }) => item);
  return {
    tilt: unpriced.length > 0 ? 0 : gap,
    gain,
    isFair: unpriced.length === 0 && biggest > 0 && Math.abs(gap) <= FAIR_GAP,
    unpriced,
    isUnsure: loads.some(({ item }) => item.estimate?.confidence === 'low'),
  };
}
