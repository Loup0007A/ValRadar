import { z } from 'zod';

/**
 * Données que l'API ne garde pas : une tâche GitHub les relève (voir `collector/`) et les publie sur
 * la branche `data`. Le site ne fait que lire ces fichiers.
 */
const SOURCES = [
  'https://raw.githubusercontent.com/Loup0007A/ValRadar/data',
  // Copie livrée avec le site à chaque déploiement : plus ancienne, mais toujours là.
  '/archive',
];

export const marketArchiveSchema = z.object({
  /** Dates des relevés, de la plus ancienne à la plus récente. */
  times: z.array(z.string()),
  /** Prix conseillé de chaque objet, dans l'ordre de `times` ; null s'il était inconnu. */
  prices: z.record(z.string(), z.array(z.number().nullable())),
});

const bucketsSchema = z.array(z.object({ label: z.string(), count: z.number() }));
const shareSchema = z.object({ count: z.number(), total: z.number() });

export const activityArchiveSchema = z.object({
  updatedAt: z.string(),
  knownPlayers: z.number(),
  /** Dernière venue des joueurs connus. */
  lastSeen: bucketsSchema,
  playtime: bucketsSchema,
  /** Année d'arrivée des joueurs vus ces 7 derniers jours. */
  activeByYear: bucketsSchema,
  /** Nombre de départs par heure, de 0 h à 23 h, heure de Paris. */
  leavingHours: z.array(z.number()),
  medianPlaytimeHours: z.number().nullable(),
  medianMoney: z.number().nullable(),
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

/** Place des joueurs dans les 100 premiers de chaque classement, remplacée à chaque relevé. */
export const boardsArchiveSchema = z.object({
  updatedAt: z.string(),
  boards: z.record(z.string(), z.array(z.tuple([z.string(), z.number()]))),
});

export type BoardsArchive = z.infer<typeof boardsArchiveSchema>;
export type MarketArchive = z.infer<typeof marketArchiveSchema>;
export type ActivityArchive = z.infer<typeof activityArchiveSchema>;

const TIMEOUT_MS = 8_000;

async function fetchArchive<T>(file: string, schema: z.ZodType<T>, signal: AbortSignal) {
  let failure: unknown;
  for (const source of SOURCES) {
    try {
      const response = await fetch(`${source}/${file}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
      });
      if (!response.ok) throw new Error(`${source}/${file} : ${response.status}`);
      return schema.parse(await response.json());
    } catch (error) {
      if (signal.aborted) throw error;
      failure = error;
    }
  }
  throw failure;
}

export const fetchMarketArchive = (signal: AbortSignal) =>
  fetchArchive('market.json', marketArchiveSchema, signal);

export const fetchActivityArchive = (signal: AbortSignal) =>
  fetchArchive('activity.json', activityArchiveSchema, signal);

export const fetchBoardsArchive = (signal: AbortSignal) =>
  fetchArchive('boards.json', boardsArchiveSchema, signal);
