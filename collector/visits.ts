import { setTimeout as sleep } from 'node:timers/promises';
import {
  ApiError,
  fetchBoardIds,
  fetchBoardPlayers,
  fetchGuildIds,
  fetchGuildPlayers,
  fetchPlayer,
} from '@/api/client';
import type { Visit } from '@/domain/activity';

/** L'API accepte 2 requêtes par seconde : on reste nettement en dessous. */
const PAUSE_MS = 750;
const MAX_ATTEMPTS = 3;
/** Sous ce taux de profils lus, le résultat serait trompeur : mieux vaut garder celui de la veille. */
const MIN_SUCCESS_RATE = 0.9;

async function politely<T>(request: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    await sleep(PAUSE_MS * attempt ** 2);
    try {
      return await request();
    } catch (error) {
      const isFinal = error instanceof ApiError && error.status === 404;
      if (isFinal || attempt === MAX_ATTEMPTS) throw error;
    }
  }
}

/**
 * L'API n'a pas de liste de tous les joueurs. On part de ceux qu'elle cite : classements, guildes et
 * propriétaires de shops.
 */
export async function collectVisits(shopOwners: readonly string[]): Promise<Visit[]> {
  const names = new Set(shopOwners);
  for (const id of await politely(fetchBoardIds)) {
    for (const name of await politely(() => fetchBoardPlayers(id))) names.add(name);
  }
  for (const id of await politely(fetchGuildIds)) {
    for (const name of await politely(() => fetchGuildPlayers(id))) names.add(name);
  }

  const visits: Visit[] = [];
  let failures = 0;
  for (const name of names) {
    try {
      const { seen } = await politely(() => fetchPlayer(name));
      const lastSeen = seen.online ? Date.now() : Date.parse(seen.lastSeenAt ?? '');
      const firstSeen = Date.parse(seen.firstSeenAt ?? '');
      if (firstSeen <= lastSeen) visits.push({ firstSeen, lastSeen });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) failures++;
    }
  }
  if (failures > names.size * (1 - MIN_SUCCESS_RATE)) {
    throw new Error(`${failures} profils illisibles sur ${names.size}`);
  }
  return visits;
}
