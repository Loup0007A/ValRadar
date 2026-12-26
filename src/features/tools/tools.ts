import type { SpriteName } from '@/components/pixel/sprites';

export interface Tool {
  to: string;
  icon: SpriteName;
  color: string;
  title: string;
  text: string;
}

export const TOOLS: Tool[] = [
  {
    to: '/carte',
    icon: 'map',
    color: '#5da84f',
    title: 'Carte des shops',
    text: 'Explore les îles des commerçants, de jour comme de nuit.',
  },
  {
    to: '/radar',
    icon: 'radar',
    color: '#3f9d6a',
    title: 'Radar du marché',
    text: 'Pénuries, bonnes affaires et prix qui bougent.',
  },
  {
    to: '/liste',
    icon: 'basket',
    color: '#a9793f',
    title: 'Liste de courses',
    text: "Écris ce qu'il te faut, elle trouve où l'acheter.",
  },
  {
    to: '/balance',
    icon: 'scale',
    color: '#e8b53d',
    title: 'Balance de troc',
    text: "Vérifie un échange avant de l'accepter.",
  },
  {
    to: '/meteo',
    icon: 'cloud',
    color: '#6fb4e8',
    title: 'Météo du marché',
    text: "Acheter ou vendre ? Regarde le temps qu'il fait.",
  },
  {
    to: '/ciel',
    icon: 'night',
    color: '#cfe0ff',
    title: 'Ciel des joueurs',
    text: 'Les meilleurs joueurs du serveur en constellations.',
  },
  {
    to: '/shop',
    icon: 'chest',
    color: '#a9793f',
    title: 'Shop virtuel',
    text: "Remplis un coffre et vois ce qu'il rapporterait.",
  },
  {
    to: '/marche',
    icon: 'wall',
    color: '#4a8fdc',
    title: 'Mur du marché',
    text: 'Tout ce qui se vend, en blocs grands comme les ventes.',
  },
  {
    to: '/atelier',
    icon: 'block',
    color: '#8c9490',
    title: "Atelier d'île",
    text: 'Construis ton île bloc par bloc et partage-la.',
  },
  {
    to: '/moi',
    icon: 'face',
    color: '#d9a27a',
    title: 'Mes shops',
    text: 'Quoi remplir, quel prix changer et qui te fait concurrence.',
  },
  {
    to: '/duel',
    icon: 'sword',
    color: '#d3d6d0',
    title: 'Duel de joueurs',
    text: 'Compare fortunes, niveaux et points forts.',
  },
  {
    to: '/jeu',
    icon: 'dice',
    color: '#d3dcd7',
    title: 'Plus cher ou moins cher ?',
    text: 'Connais-tu vraiment les prix du serveur ?',
  },
];
