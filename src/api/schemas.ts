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
  guild: z
    .object({ id: z.string().nullable(), name: z.string().nullable(), role: z.string().nullable() })
    .nullable(),
  recommandation: z.string().nullable(),
});

export const boardListSchema = z.object({ boards: z.array(z.object({ id: z.string() })) });
export const boardEntriesSchema = z.object({
  entries: z.array(
    z.object({ playerName: z.string(), score: z.number(), formattedScore: z.string() }),
  ),
});
const guildBaseSchema = z.object({
  id: z.string(),
  name: z.string(),
  prefix: z.string().nullable(),
  tier: z.number(),
  master: z.string().nullable(),
});
export const guildSummarySchema = guildBaseSchema.extend({
  members: z.object({ count: z.number(), max: z.number().nullable() }),
});
export const guildSchema = guildBaseSchema.extend({
  bank: z.number().nullable(),
  members: z.object({
    count: z.number(),
    max: z.number().nullable(),
    list: z.array(
      z.object({ player: z.string(), role: z.string().nullable(), online: z.boolean() }),
    ),
  }),
  allies: z.object({ list: z.array(z.object({ id: z.string(), name: z.string() })) }),
});

export type ApiShop = z.infer<typeof shopSchema>;
export type ApiShopPrice = z.infer<typeof shopPriceSchema>;
export type ApiAuction = z.infer<typeof auctionSchema>;
export type ApiPlayer = z.infer<typeof playerSchema>;
export type ApiBoardEntry = z.infer<typeof boardEntriesSchema>['entries'][number];
export type ApiGuildSummary = z.infer<typeof guildSummarySchema>;
export type ApiGuild = z.infer<typeof guildSchema>;
