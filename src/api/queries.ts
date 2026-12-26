import { useQuery } from '@tanstack/react-query';
import { buildCatalog, type Catalog } from '@/domain/catalog';
import { fetchActivityArchive, fetchBoardsArchive, fetchMarketArchive } from './archive';
import {
  ApiError,
  fetchAuctions,
  fetchGuild,
  fetchGuilds,
  fetchPlayer,
  fetchShopPrices,
  fetchShops,
} from './client';

const REFRESH_MS = 2 * 60_000;

export interface Market {
  catalog: Catalog;
  /** Sources secondaires qui n'ont pas répondu : le site marche sans, mais doit le dire. */
  missing: ('auctions' | 'history')[];
}

async function fetchMarket(signal: AbortSignal): Promise<Market> {
  const [shops, prices, auctions] = await Promise.all([
    fetchShops(signal),
    fetchShopPrices(signal).catch(() => null),
    fetchAuctions(signal).catch(() => null),
  ]);
  const missing: Market['missing'] = [];
  if (!prices) missing.push('history');
  if (!auctions) missing.push('auctions');
  return { catalog: buildCatalog(shops, prices ?? [], auctions ?? []), missing };
}

export function useMarket() {
  return useQuery({
    queryKey: ['market'],
    queryFn: ({ signal }) => fetchMarket(signal),
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
  });
}

export function usePlayer(name: string) {
  return useQuery({
    queryKey: ['player', name.toLowerCase()],
    queryFn: ({ signal }) => fetchPlayer(name, signal),
    enabled: name !== '',
    staleTime: REFRESH_MS,
    retry: retryUnlessRefused,
  });
}

export function useGuilds() {
  return useQuery({
    queryKey: ['guilds'],
    queryFn: ({ signal }) => fetchGuilds(signal),
    staleTime: REFRESH_MS,
  });
}

export function useGuild(id: string) {
  return useQuery({
    queryKey: ['guild', id],
    queryFn: ({ signal }) => fetchGuild(id, signal),
    enabled: id !== '',
    staleTime: REFRESH_MS,
    retry: retryUnlessRefused,
  });
}

/** Insister sur un joueur ou une guilde qui n'existe pas ne sert à rien. */
const retryUnlessRefused = (count: number, error: Error): boolean =>
  !(error instanceof ApiError && error.status < 500) && count < 2;

export function useMarketArchive() {
  return useQuery({
    queryKey: ['archive', 'market'],
    queryFn: ({ signal }) => fetchMarketArchive(signal),
    staleTime: Infinity,
  });
}

export function useActivityArchive() {
  return useQuery({
    queryKey: ['archive', 'activity'],
    queryFn: ({ signal }) => fetchActivityArchive(signal),
    staleTime: Infinity,
  });
}

export function useBoardsArchive() {
  return useQuery({
    queryKey: ['archive', 'boards'],
    queryFn: ({ signal }) => fetchBoardsArchive(signal),
    staleTime: Infinity,
  });
}
