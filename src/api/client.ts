import { z } from 'zod';
import {
  auctionSchema,
  boardEntriesSchema,
  boardListSchema,
  guildSchema,
  guildSummarySchema,
  playerSchema,
  shopPriceSchema,
  shopSchema,
  type ApiAuction,
  type ApiBoardEntry,
  type ApiGuild,
  type ApiGuildSummary,
  type ApiPlayer,
  type ApiShop,
  type ApiShopPrice,
} from './schemas';

const BASE_URL = 'https://api.valane.fr/api/v1/module';
const PAGE_SIZE = 500;
const MAX_PAGES = 20;
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`L'API Valane a répondu ${status}`);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function get(path: string, signal?: AbortSignal): Promise<unknown> {
  const request = () => {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    return fetch(`${BASE_URL}${path}`, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  };
  let response = await request();
  if (response.status === 429) {
    // L'API accepte 2 requêtes par seconde : une courte pause suffit.
    await new Promise((resolve) => setTimeout(resolve, 1_200));
    response = await request();
  }
  if (!response.ok) throw new ApiError(response.status);
  const { data } = z.object({ data: z.unknown() }).parse(await response.json());
  return data;
}

/** Lit toutes les pages d'une liste. Une ligne invalide est ignorée sans faire échouer les autres. */
async function getAll<T>(
  path: string,
  key: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
  pageSize = PAGE_SIZE,
): Promise<T[]> {
  const rows: T[] = [];
  let offset = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await get(`${path}?limit=${pageSize}&offset=${offset}`, signal);
    const { limit } = z.object({ limit: z.number().positive() }).parse(data);
    const pageRows = z.array(z.unknown()).parse((data as Record<string, unknown>)[key]);
    for (const row of pageRows) {
      const parsed = schema.safeParse(row);
      if (parsed.success) rows.push(parsed.data);
    }
    offset += pageRows.length;
    // Le serveur peut plafonner la taille de page : on compare à la limite qu'il a appliquée.
    if (pageRows.length < limit) break;
  }
  return rows;
}

export const fetchShops = (signal?: AbortSignal): Promise<ApiShop[]> =>
  getAll('/shop/shops', 'shops', shopSchema, signal);

export const fetchShopPrices = (signal?: AbortSignal): Promise<ApiShopPrice[]> =>
  getAll('/shop/prices', 'prices', shopPriceSchema, signal);

export const fetchAuctions = (signal?: AbortSignal): Promise<ApiAuction[]> =>
  getAll('/hdv/items', 'items', auctionSchema, signal);

export async function fetchPlayer(name: string, signal?: AbortSignal): Promise<ApiPlayer> {
  return playerSchema.parse(await get(`/playerinfo/players/${encodeURIComponent(name)}`, signal));
}

export async function fetchBoardIds(): Promise<string[]> {
  const { boards } = boardListSchema.parse(await get('/leaderboard/boards?limit=100'));
  return boards.map(({ id }) => id);
}

/** L'API s'arrête aux 100 premiers joueurs de chaque classement. */
export async function fetchBoardEntries(boardId: string): Promise<ApiBoardEntry[]> {
  const path = `/leaderboard/boards/${encodeURIComponent(boardId)}/entries?limit=100`;
  return boardEntriesSchema.parse(await get(path)).entries;
}

export const fetchGuilds = (signal?: AbortSignal): Promise<ApiGuildSummary[]> =>
  getAll('/guild/guilds', 'guilds', guildSummarySchema, signal, 100);

export async function fetchGuild(id: string, signal?: AbortSignal): Promise<ApiGuild> {
  return guildSchema.parse(await get(`/guild/guilds/${encodeURIComponent(id)}`, signal));
}
