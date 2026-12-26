import { z } from 'zod';

/** Seuls les champs utilisés par ValRadar sont décrits : l'API peut en ajouter sans rien casser. */

export const shopSchema = z.object({
  id: z.string(),
  name: z.string(),
  material: z.string(),
  ownerName: z.string(),
  price: z.number(),
  type: z.enum(['sell', 'buy']),
  /** Stock restant pour une vente, place restante pour un achat. */
  remainingStock: z.number(),
  stackAmount: z.number().positive(),
  world: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

export const shopPriceSchema = z.object({
  /** Forme « matériau:empreinte ». */
  itemKey: z.string(),
  sales7d: z.number().nullable(),
  volume7d: z.number().nullable(),
  average24h: z.number().nullable(),
  average7d: z.number().nullable(),
  median7d: z.number().nullable(),
  /** Bornes des offres d'achat et de vente en stock ; 0 sans offre. */
  currentLowestPrice: z.number().nullable(),
  currentHighestPrice: z.number().nullable(),
});

export const auctionSchema = z.object({
  id: z.string(),
  name: z.string(),
  material: z.string(),
  itemKey: z.string(),
  status: z.string(),
  amount: z.number().positive(),
  sellerName: z.string(),
  unitPrice: z.number(),
  expiredAt: z.string().nullable(),
});

export const playerSchema = z.object({
  player: z.string(),
  seen: z.object({
    online: z.boolean(),
    firstSeenAt: z.string().nullable(),
    lastSeenAt: z.string().nullable(),
  }),
  serverlevel: z.number().nullable(),
  money: z.number().nullable(),
  playtime: z.object({ recordedSeconds: z.number().nullable() }),
  guild: z.object({ name: z.string().nullable() }).nullable(),
});

export const boardListSchema = z.object({ boards: z.array(z.object({ id: z.string() })) });
export const boardEntriesSchema = z.object({
  entries: z.array(z.object({ playerName: z.string() })),
});
export const guildListSchema = z.object({ guilds: z.array(z.object({ id: z.string() })) });
export const guildSchema = z.object({
  members: z.object({ list: z.array(z.object({ player: z.string() })) }),
});

export type ApiShop = z.infer<typeof shopSchema>;
export type ApiShopPrice = z.infer<typeof shopPriceSchema>;
export type ApiAuction = z.infer<typeof auctionSchema>;
export type ApiPlayer = z.infer<typeof playerSchema>;
