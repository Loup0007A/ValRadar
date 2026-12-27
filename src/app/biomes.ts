/** Univers visuel d'une page : une palette et une bannière, décrites dans `styles/biomes.css`. */
export type Biome = 'mine' | 'bazar' | 'port' | 'archipel' | 'village' | 'forge' | 'foret';

/** Selon la première partie de l'adresse, pour qu'une fiche garde l'univers de sa liste. */
const BIOMES: Partial<Record<string, Biome>> = {
  objets: 'mine',
  affaires: 'bazar',
  liste: 'bazar',
  balance: 'bazar',
  shop: 'bazar',
  marche: 'port',
  meteo: 'port',
  carte: 'archipel',
  atelier: 'archipel',
  joueurs: 'village',
  guildes: 'village',
  duel: 'village',
  moi: 'village',
  ciel: 'village',
  outils: 'forge',
  jeu: 'forge',
  radar: 'foret',
};

/** L'accueil n'en a pas : il a sa propre scène, en grand. */
export function biomeOf(pathname: string): Biome | undefined {
  const [, section = ''] = pathname.split('/');
  return section ? (BIOMES[section] ?? 'foret') : undefined;
}
