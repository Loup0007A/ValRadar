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
    text: 'Explore les îles des commerçants et trace ta tournée.',
  },
  {
    to: '/radar',
    icon: 'radar',
    color: '#3f9d6a',
    title: 'Radar des pénuries',
    text: 'Repère les objets qui vont manquer avant les autres.',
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
