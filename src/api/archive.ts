import { z } from 'zod';

/**
 * Données que l'API ne garde pas : une tâche GitHub les relève (voir `collector/`) et les publie sur
 * la branche `data`. Le site ne fait que lire ces fichiers.
 */
const ARCHIVE_URL = 'https://raw.githubusercontent.com/Loup0007A/ValRadar/data';

export const marketArchiveSchema = z.object({
  /** Dates des relevés, de la plus ancienne à la plus récente. */
  times: z.array(z.string()),
  /** Prix conseillé de chaque objet, dans l'ordre de `times` ; null s'il était inconnu. */
  prices: z.record(z.string(), z.array(z.number().nullable())),
});

const shareSchema = z.object({ count: z.number(), total: z.number() });

export const activityArchiveSchema = z.object({
  updatedAt: z.string(),
  knownPlayers: z.number(),
  /** Dernière venue des joueurs connus. */
  lastSeen: z.array(z.object({ label: z.string(), count: z.number() })),
  /** Part des nouveaux encore revenus au moins `day` jours après leur arrivée. */
  retention: z.array(shareSchema.extend({ day: z.number() })),
  cohorts: z.array(
    z.object({
      week: z.string(),
      size: z.number(),
      /** Joueurs encore là à chaque étape de `retention` ; null si la semaine est trop récente. */
      retained: z.array(z.number().nullable()),
    }),
  ),
  /** Joueurs connus vus dans les 24 h précédant chaque relevé quotidien. */
  daily: z.array(z.object({ date: z.string(), active: z.number() })),
});

export type MarketArchive = z.infer<typeof marketArchiveSchema>;
export type ActivityArchive = z.infer<typeof activityArchiveSchema>;

async function fetchArchive<T>(file: string, schema: z.ZodType<T>, signal: AbortSignal) {
  const response = await fetch(`${ARCHIVE_URL}/${file}`, { signal });
  if (!response.ok) throw new Error(`Archive ${file} : ${response.status}`);
  return schema.parse(await response.json());
}

export const fetchMarketArchive = (signal: AbortSignal) =>
  fetchArchive('market.json', marketArchiveSchema, signal);

export const fetchActivityArchive = (signal: AbortSignal) =>
  fetchArchive('activity.json', activityArchiveSchema, signal);
