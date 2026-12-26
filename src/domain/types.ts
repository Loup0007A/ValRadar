export interface Location {
  world: string;
  x: number;
  y: number;
  z: number;
}

export interface Offer {
  id: string;
  source: 'shop' | 'auction';
  /** Ce que fait le propriétaire : vendre ou racheter. */
  side: 'sell' | 'buy';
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

/** Ventes en shop des 7 derniers jours. */
export interface History {
  median: number;
  /** Prix moyen sur 7 jours et sur 24 h, ce dernier null sans vente dans la journée. */
  average: number;
  average24h: number | null;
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
  /** Shops à l'arrêt : vendeurs sans stock ou acheteurs sans place. */
  idle: Offer[];
  identity: Identity;
  history: History | null;
  estimate: Estimate | null;
}
