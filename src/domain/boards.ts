import type { BoardsArchive } from '@/api/archive';

/** Classements parlants pour un joueur ; les autres font doublon ou restent presque vides. */
const LABELS: Record<string, string> = {
  slimeeco_balance_value: 'Argent',
  statistic_hours_played: 'Temps de jeu',
  prestige: 'Prestige',
  quests_completed: 'Quêtes terminées',
  slimedata_player_recommandation: 'Recommandations',
  slimejobs_collection_levels_total: 'Niveau total des métiers',
  slimejobs_collection_levels_mining: 'Minage',
  slimejobs_collection_levels_farming: 'Agriculture',
  slimejobs_collection_levels_foraging: 'Bûcheronnage',
  slimejobs_collection_levels_fishing: 'Pêche',
  slimejobs_collection_levels_fighting: 'Combat',
  slimejobs_collection_levels_enchanting: 'Enchantement',
  slimejobs_collection_levels_dungeon: 'Métier donjon',
  skill_donjon: 'Niveau donjon',
  skill_power: 'Puissance',
  slimedata_player_donjonskills: 'Monstres tués en donjon',
  slimedata_player_shopcouronnes: 'Couronnes de donjon',
  statistic_mob_kills: 'Monstres tués',
  statistic_player_kills: 'Joueurs tués',
  statistic_fish_caught: 'Poissons pêchés',
  statistic_kill_entity_ender_dragon: 'Dragons tués',
  slimedata_player_slimeevents_chatgames_wins: 'Jeux du chat gagnés',
  slimedata_player_slimegames_combo_wins: 'Combo',
  slimedata_player_slimegames_deacoudre_wins: 'Dé à coudre',
  slimedata_player_slimegames_duel_wins: 'Duels gagnés',
  slimedata_player_slimegames_spleef_wins: 'Spleef',
  slimedata_player_slimegames_sumo_wins: 'Sumo',
  slimedata_player_slimegames_tnttag_wins: 'TNT Tag',
};

export const isKnownBoard = (id: string): boolean => id in LABELS;

export interface Ranking {
  board: string;
  label: string;
  rank: number;
  score: number;
  /** Points à gagner pour prendre la place du dessus ; null pour le premier. */
  toNext: number | null;
}

/** Places d'un joueur dans les 100 premiers, les meilleures d'abord. */
export function rankingsOf(archive: BoardsArchive, player: string): Ranking[] {
  const wanted = player.toLowerCase();
  return Object.entries(archive.boards)
    .flatMap(([board, entries]) => {
      const index = entries.findIndex(([name]) => name.toLowerCase() === wanted);
      const label = LABELS[board];
      const score = entries[index]?.[1];
      if (score === undefined || !label) return [];
      const above = entries[index - 1]?.[1];
      return [
        {
          board,
          label,
          rank: index + 1,
          score,
          toNext: above === undefined ? null : above - score,
        },
      ];
    })
    .sort((a, b) => a.rank - b.rank);
}

export interface Wealth {
  total: number;
  /** Part de la fortune du top 100 détenue par le premier, les 3 premiers et les 10 premiers. */
  shares: { count: number; share: number }[];
}

export function describeWealth(archive: BoardsArchive): Wealth | null {
  const fortunes = archive.boards.slimeeco_balance_value?.map(([, money]) => money) ?? [];
  const sumOf = (count: number) => fortunes.slice(0, count).reduce((sum, money) => sum + money, 0);
  const total = sumOf(fortunes.length);
  if (total <= 0) return null;
  return { total, shares: [1, 3, 10].map((count) => ({ count, share: sumOf(count) / total })) };
}

/** Joueurs présents dans le plus de top 10 à la fois. */
export function mostVersatile(archive: BoardsArchive, count: number) {
  const tally = new Map<string, number>();
  for (const [board, entries] of Object.entries(archive.boards)) {
    if (!isKnownBoard(board)) continue;
    for (const [name] of entries.slice(0, 10)) tally.set(name, (tally.get(name) ?? 0) + 1);
  }
  return [...tally]
    .map(([name, boards]) => ({ name, boards }))
    .sort((a, b) => b.boards - a.boards)
    .slice(0, count);
}
