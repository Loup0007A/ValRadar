import type { Echo, RadarMode } from '@/domain/radar';
import { formatChange, formatPercent, plural } from '@/lib/format';

interface ModeText {
  label: string;
  explanation: string;
  /** Titre de la liste des échos les plus proches du centre. */
  closest: string;
  empty: string;
  ring: (value: number) => string;
  describe: (echo: Echo) => string;
}

export const MODES: Record<RadarMode, ModeText> = {
  penuries: {
    label: 'Pénuries',
    explanation:
      "Au centre, ce que les shops n'auront bientôt plus : c'est là qu'il faut vendre. Les gros échos brassent le plus d'argent.",
    closest: 'Les plus urgents',
    empty: 'Aucun objet demandé ne manque avec ces filtres.',
    ring: (days) => `${days} j`,
    describe: ({ value }) => {
      if (value === 0) return 'En rupture partout';
      return value < 1
        ? "Stock pour moins d'un jour"
        : `Stock pour ${plural(Math.round(value), 'jour')}`;
    },
  },
  affaires: {
    label: 'Bonnes affaires',
    explanation:
      "Au centre, les offres les plus bradées par rapport au prix conseillé. Les gros échos font économiser le plus d'argent.",
    closest: 'Les plus bradées',
    empty: 'Aucune offre sous le prix conseillé avec ces filtres.',
    ring: (discount) => `−${formatPercent(discount)}`,
    describe: ({ value, owner }) => `${formatChange(-value)} chez ${owner ?? 'un joueur'}`,
  },
  prix: {
    label: 'Prix qui bougent',
    explanation:
      "Au centre, les prix qui ont le plus bougé en 24 h par rapport à la semaine. Vert s'ils baissent, rouge s'ils montent.",
    closest: 'Les plus agités',
    empty: 'Les prix sont calmes avec ces filtres.',
    ring: (change) => `±${formatPercent(change)}`,
    describe: ({ value }) => `${formatChange(value)} depuis hier`,
  },
};
