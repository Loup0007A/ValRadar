import { setTimeout as sleep } from 'node:timers/promises';
import type { BoardsArchive } from '@/api/archive';
import {
  ApiError,
  fetchBoardEntries,
  fetchBoardIds,
  fetchGuild,
  fetchGuilds,
  fetchPlayer,
} from '@/api/client';
import type { Visit } from '@/domain/activity';
import { isKnownBoard } from '@/domain/boards';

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

export interface BoardsReport {
  boards: BoardsArchive['boards'];
  names: Set<string>;
}

export async function collectBoards(): Promise<BoardsReport> {
  const boards: BoardsArchive['boards'] = {};
  const names = new Set<string>();
  for (const id of await politely(fetchBoardIds)) {
    const entries = await politely(() => fetchBoardEntries(id));
    for (const { playerName } of entries) names.add(playerName);
    if (isKnownBoard(id)) {
      // À zéro point, la place dans le classement n'a pas de sens.
      boards[id] = entries
        .filter(({ score }) => score > 0)
        .map(({ playerName, score }) => [playerName, score]);
    }
  }
  return { boards, names };
}

/**
 * Ni l'API ni valane.fr ne listent tous les joueurs. On part de ceux qu'ils citent : classements,
 * guildes et propriétaires de shops.
 */
export async function collectVisits(knownNames: ReadonlySet<string>): Promise<Visit[]> {
  const names = new Set(knownNames);
  for (const { id } of await politely(fetchGuilds)) {
    const { members } = await politely(() => fetchGuild(id));
    for (const { player } of members.list) names.add(player);
  }

  const visits: Visit[] = [];
  let failures = 0;
  for (const name of names) {
    try {
      const { seen, playtime, money } = await politely(() => fetchPlayer(name));
      const lastSeen = seen.online ? Date.now() : Date.parse(seen.lastSeenAt ?? '');
      const firstSeen = Date.parse(seen.firstSeenAt ?? '');
      if (firstSeen <= lastSeen) {
        visits.push({
          firstSeen,
          lastSeen,
          isOnline: seen.online,
          playtimeHours: (playtime.recordedSeconds ?? 0) / 3600,
          money: money ?? 0,
        });
      }
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) failures++;
    }
  }
  if (failures > names.size * (1 - MIN_SUCCESS_RATE)) {
    throw new Error(`${failures} profils illisibles sur ${names.size}`);
  }
  return visits;
}
