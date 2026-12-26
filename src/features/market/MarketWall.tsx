import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Notice } from '@/components/Notice';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import { CATEGORIES, categoryOf } from '@/domain/category';
import { topSelling, turnover, type Traded } from '@/domain/trade';
import { layoutTreemap, type Tile } from '@/domain/treemap';
import type { Item } from '@/domain/types';
import { formatChange, formatCompact, formatCompactMoney } from '@/lib/format';
import { useWidth } from '@/lib/useWidth';
import ui from '@/styles/ui.module.css';
import styles from './MarketWall.module.css';

const METRICS = {
  argent: { label: 'Argent échangé', value: turnover, format: formatCompactMoney },
  quantite: {
    label: 'Quantité vendue',
    value: ({ history }: Traded) => history.volume,
    format: formatCompact,
  },
  ventes: {
    label: 'Nombre de ventes',
    value: ({ history }: Traded) => history.sales,
    format: formatCompact,
  },
};
type Metric = keyof typeof METRICS;

/** Tous les objets vendus, en blocs : la taille suit la mesure choisie, la couleur suit le prix. */
export function MarketWall({ items }: { items: readonly Item[] }) {
  const [ref, width] = useWidth();
  const [metric, setMetric] = useState<Metric>('argent');
  const [category, setCategory] = useState('');
  const height = Math.round(width < 600 ? width * 1.35 : width * 0.55);
  const { value, format } = METRICS[metric];

  const traded = useMemo(() => topSelling(items, items.length), [items]);
  const categories = CATEGORIES.filter((name) =>
    traded.some(({ material }) => categoryOf(material) === name),
  );
  const tiles = layoutTreemap(
    traded.filter(({ material }) => !category || categoryOf(material) === category),
    // La racine rapproche les tailles : sans elle, deux objets rempliraient presque tout le mur.
    (item) => Math.sqrt(value(item)),
    width / height,
  );

  return (
    <section className={ui.section}>
      <header>
        <h2>Le mur du marché</h2>
        <p className={ui.muted}>
          Plus un bloc est grand, plus l'objet se vend. Les écarts de taille sont adoucis pour que
          les petits restent lisibles.
        </p>
      </header>
      <div className={ui.titleRow}>
        <div className={ui.actions} role="group" aria-label="Taille des blocs">
          {Object.entries(METRICS).map(([key, { label }]) => (
            <button
              key={key}
              type="button"
              className={ui.buttonQuiet}
              aria-pressed={metric === key}
              onClick={() => {
                setMetric(key as Metric);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          className={`${ui.input} ${styles.category}`}
          aria-label="Catégorie du mur"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
          }}
        >
          <option value="">Toutes les catégories</option>
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div ref={ref}>
        {tiles.length > 0 ? (
          <ul className={styles.wall} style={{ height }}>
            {tiles.map((tile) => (
              <Block
                key={tile.value.id}
                tile={tile}
                width={tile.width * width}
                height={tile.height * height}
                text={format(value(tile.value))}
              />
            ))}
          </ul>
        ) : (
          <Notice>Aucune vente cette semaine.</Notice>
        )}
      </div>
      <ul className={`${styles.legend} ${ui.muted}`} aria-label="Couleur des blocs">
        <li>
          <span style={{ background: colorOf(-1) }} /> Moins cher aujourd'hui
        </li>
        <li>
          <span style={{ background: colorOf(0) }} /> Stable ou sans vente aujourd'hui
        </li>
        <li>
          <span style={{ background: colorOf(1) }} /> Plus cher aujourd'hui
        </li>
      </ul>
    </section>
  );
}

interface BlockProps {
  tile: Tile<Traded>;
  /** Taille en pixels, qui décide de ce qui tient dans le bloc. */
  width: number;
  height: number;
  text: string;
}

function Block({ tile: { value: item, ...box }, width, height, text }: BlockProps) {
  const { average, average24h } = item.history;
  const change = average24h === null || average <= 0 ? 0 : average24h / average - 1;
  const hasChange = Math.abs(change) >= 0.01;
  const summary = `${item.name}, ${text}${hasChange ? `, prix ${formatChange(change)} aujourd'hui` : ''}`;
  return (
    <li
      style={{
        left: `${box.x * 100}%`,
        top: `${box.y * 100}%`,
        width: `${box.width * 100}%`,
        height: `${box.height * 100}%`,
      }}
    >
      <Link
        to={`/objets/${item.id}`}
        className={styles.block}
        style={{ background: colorOf(change / FULL_COLOR_CHANGE) }}
        title={summary}
        aria-label={summary}
      >
        {width > 34 && height > 34 && (
          <ItemSprite material={item.material} size={width > 120 && height > 130 ? 48 : 24} />
        )}
        {width > 84 && height > 78 && <span className={styles.name}>{item.name}</span>}
        {width > 84 && height > 100 && (
          <span>
            {text}
            {hasChange && ` (${formatChange(change)})`}
          </span>
        )}
      </Link>
    </li>
  );
}

/** Variation à partir de laquelle la couleur est pleine. */
const FULL_COLOR_CHANGE = 0.2;

/** Bleu quand le prix baisse, orange quand il monte, gris entre les deux. De −1 à 1. */
function colorOf(level: number): string {
  const strength = Math.min(1, Math.abs(level)) * 100;
  return `color-mix(in oklab, ${level > 0 ? '#a8521f' : '#2768a8'} ${strength}%, #34463f)`;
}
