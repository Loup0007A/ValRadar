import type { BoardsArchive } from '@/api/archive';

/** Les six facettes d'un joueur et les classements qui les mesurent. */
const FACETS: { label: string; boards: string[] }[] = [
  { label: 'Fortune', boards: ['slimeeco_balance_value'] },
  { label: 'Assiduité', boards: ['statistic_hours_played', 'quests_completed', 'prestige'] },
  {
    label: 'Métiers',
    boards: [
      'slimejobs_collection_levels_total',
      'slimejobs_collection_levels_mining',
      'slimejobs_collection_levels_farming',
      'slimejobs_collection_levels_foraging',
      'slimejobs_collection_levels_fishing',
    ],
  },
  {
    label: 'Donjon',
    boards: [
      'skill_donjon',
      'skill_power',
      'slimedata_player_donjonskills',
      'slimedata_player_shopcouronnes',
    ],
  },
  {
    label: 'Combat',
    boards: ['statistic_mob_kills', 'statistic_player_kills', 'statistic_kill_entity_ender_dragon'],
  },
  {
    label: 'Mini-jeux',
    boards: [
      'slimedata_player_slimeevents_chatgames_wins',
      'slimedata_player_slimegames_deacoudre_wins',
      'slimedata_player_slimegames_duel_wins',
      'slimedata_player_slimegames_spleef_wins',
      'slimedata_player_slimegames_sumo_wins',
    ],
  },
];

export interface Facet {
  label: string;
  /** De 0 (hors des 100 premiers partout) à 100 (premier partout). */
  score: number;
}

export function describeShape({ boards }: BoardsArchive, player: string): Facet[] {
  const wanted = player.toLowerCase();
  return FACETS.map(({ label, boards: ids }) => {
    const scores = ids.map((id) => {
      const index = boards[id]?.findIndex(([name]) => name.toLowerCase() === wanted) ?? -1;
      return index < 0 ? 0 : 100 - index;
    });
    return { label, score: scores.reduce((sum, score) => sum + score, 0) / scores.length };
  });
}
