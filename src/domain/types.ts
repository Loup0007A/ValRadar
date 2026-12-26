export interface Location {
  world: string;
  x: number;
  y: number;
  z: number;
}

export interface Offer {
  id: string;
  source: 'shop' | 'auction';
  owner: string;
  unitPrice: number;
  /** Quantité vendue, ou encore acceptée par un shop acheteur. */
  quantity: number;
  /** Absent pour une annonce de l'hôtel des ventes. */
  location?: Location;
  expiresAt?: string;
}

/**
 * L'API nomme un objet sans dire quelle variante il est (deux « Livre enchanté » différents ont le
 * même nom). `mixed` : les shops de ce nom vendent des variantes différentes, donc incomparables.
 */
export type Identity = 'same' | 'mixed' | 'unknown';

export interface History {
  median: number;
  sales: number;
  volume: number;
}

export type Confidence = 'high' | 'medium' | 'low';

export interface Estimate {
  price: number;
  confidence: Confidence;
  basis: 'history' | 'auctions' | 'shops';
  /** Nombre de ventes ou d'offres derrière le prix. */
  sampleSize: number;
}

export interface Item {
  id: string;
  name: string;
  material: string;
  /** Shops vendeurs en stock, du moins cher au plus cher. */
  sellers: Offer[];
  /** Shops acheteurs qui ont encore de la place, du mieux payé au moins payé. */
  buyers: Offer[];
  /** Annonces de l'hôtel des ventes, de la moins chère à la plus chère. */
  auctions: Offer[];
  emptyShops: number;
  identity: Identity;
  history: History | null;
  estimate: Estimate | null;
}
