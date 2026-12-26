import type { BoardsArchive } from '@/api/archive';

/** Les six facettes d'un joueur et les classements qui les mesurent. */
const FACETS = [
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
] as const;

export type FacetName = (typeof FACETS)[number]['label'];
export const FACET_NAMES: readonly FacetName[] = FACETS.map(({ label }) => label);

export interface Facet {
  label: FacetName;
  /** De 0 (hors des 100 premiers partout) à 100 (premier partout). */
  score: number;
}

export interface PlayerShape {
  name: string;
  facets: Facet[];
}

/** La forme de tous les joueurs présents dans au moins un des classements concernés. */
export function describeShapes({ boards }: BoardsArchive): PlayerShape[] {
  const shapes = new Map<string, PlayerShape>();
  FACETS.forEach(({ boards: ids }, facet) => {
    for (const id of ids) {
      boards[id]?.forEach(([name], index) => {
        let shape = shapes.get(name);
        if (!shape) {
          shape = { name, facets: FACETS.map(({ label }) => ({ label, score: 0 })) };
          shapes.set(name, shape);
        }
        const target = shape.facets[facet];
        if (target) target.score += (100 - index) / ids.length;
      });
    }
  });
  return [...shapes.values()];
}

export function describeShape(archive: BoardsArchive, player: string): Facet[] {
  const wanted = player.toLowerCase();
  return (
    describeShapes(archive).find(({ name }) => name.toLowerCase() === wanted)?.facets ??
    FACETS.map(({ label }) => ({ label, score: 0 }))
  );
}
