import type { Echo, RadarMode } from '@/domain/radar';
import {
  formatChange,
  formatCompactMoney,
  formatNumber,
  formatPercent,
  plural,
} from '@/lib/format';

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
    describe: ({ value, offer }) => `${formatChange(-value)} chez ${offer?.owner ?? 'un joueur'}`,
  },
  reventes: {
    label: 'Reventes',
    explanation:
      "Au centre, ce qu'un shop vend et qu'un autre rachète bien plus cher. Les gros échos rapportent le plus au total.",
    closest: 'Les plus rentables',
    empty: 'Aucune revente rentable avec ces filtres.',
    ring: (multiplier) => `×${formatNumber(multiplier)}`,
    describe: ({ resale }) =>
      resale
        ? `Revendre à ${resale.to.owner} : +${formatCompactMoney(resale.totalProfit)} en tout`
        : '',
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
