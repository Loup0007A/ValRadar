import { useMemo, useState } from 'react';
import { ItemLink } from '@/components/ItemLink';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import type { Catalog } from '@/domain/catalog';
import { CATEGORIES } from '@/domain/category';
import { placeBlips, RINGS, type Blip } from '@/domain/radar';
import { turnover } from '@/domain/trade';
import { formatCompactMoney, formatMoney, formatNumber, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import styles from './RadarPage.module.css';

const SWEEP_SECONDS = 8;
const LIST_COUNT = 6;

export function RadarPage() {
  usePageTitle('Radar');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Radar des pénuries</h1>
        <p className={ui.lead}>
          Chaque écho est un objet qui se vend. Plus il est près du centre, plus vite les shops en
          manqueront : c'est là qu'il faut vendre. Les plus gros brassent le plus d'argent.
        </p>
      </header>
      <MarketView>{(catalog) => <Radar catalog={catalog} />}</MarketView>
    </div>
  );
}

function Radar({ catalog }: { catalog: Catalog }) {
  const blips = useMemo(() => placeBlips(catalog.items), [catalog]);
  const prices = blips.map(({ item }) => item.history.median);
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const [reach, setReach] = useState(100);
  const [category, setCategory] = useState('');
  const [selectedId, setSelectedId] = useState('');
  if (blips.length === 0) return <Notice>Pas assez de ventes récentes pour le radar.</Notice>;

  // Curseur logarithmique : les prix vont de quelques centimes à plusieurs millions.
  const maxPrice = reach === 100 ? high : low * (high / low) ** (reach / 100);
  const visible = blips.filter(
    (blip) =>
      blip.item.history.median <= maxPrice && (category === '' || blip.category === category),
  );
  const selected = visible.find(({ item }) => item.id === selectedId);
  const listed = selected
    ? [selected]
    : visible.toSorted((a, b) => a.daysLeft - b.daysLeft).slice(0, LIST_COUNT);

  return (
    <section className={styles.layout} aria-label="Radar">
      <Screen blips={visible} selectedId={selectedId} onSelect={setSelectedId} />
      <div className={ui.section}>
        <div className={`${ui.panel} ${ui.section}`}>
          <label className={ui.field}>
            Prix maximum : {formatCompactMoney(maxPrice)}
            <input
              type="range"
              className={styles.slider}
              min={0}
              max={100}
              value={reach}
              aria-valuetext={formatMoney(maxPrice)}
              onChange={(event) => {
                setReach(Number(event.target.value));
              }}
            />
          </label>
          <label className={ui.field}>
            Catégorie
            <select
              className={ui.input}
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
              }}
            >
              <option value="">Toutes</option>
              {CATEGORIES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <p className={ui.muted} role="status">
            {plural(visible.length, 'écho')}
          </p>
        </div>
        <div className={ui.titleRow}>
          <h2>{selected ? 'Écho choisi' : 'Les plus urgents'}</h2>
          {selected && (
            <button
              type="button"
              className={styles.reset}
              onClick={() => {
                setSelectedId('');
              }}
            >
              Voir les plus urgents
            </button>
          )}
        </div>
        {listed.length > 0 ? (
          <ul className={ui.rows}>
            {listed.map(({ item, daysLeft }) => (
              <li key={item.id}>
                <ItemLink item={item} detail={describeStock(daysLeft)}>
                  <p className={ui.price}>{formatMoney(item.history.median)}</p>
                  <p className={ui.muted}>{formatNumber(item.history.volume)} par semaine</p>
                </ItemLink>
              </li>
            ))}
          </ul>
        ) : (
          <Notice>Aucun écho avec ces filtres.</Notice>
        )}
      </div>
    </section>
  );
}

const describeStock = (days: number): string => {
  if (days === 0) return 'En rupture partout';
  return days < 1 ? "Stock pour moins d'un jour" : `Stock pour ${plural(Math.round(days), 'jour')}`;
};

interface ScreenProps {
  blips: readonly Blip[];
  selectedId: string;
  onSelect: (id: string) => void;
}

function Screen({ blips, selectedId, onSelect }: ScreenProps) {
  const biggest = Math.max(...blips.map(({ item }) => turnover(item)));
  return (
    <div className={styles.screen}>
      <svg className={styles.rings} viewBox="-100 -100 200 200" aria-hidden>
        <path d="M-100 0H100M0 -100V100" />
        {RINGS.map(({ days, radius }) => (
          <g key={days}>
            <circle r={radius * 100} />
            <text y={-radius * 100 + 6}>{days} j</text>
          </g>
        ))}
      </svg>
      <div className={styles.sweep} style={{ animationDuration: `${SWEEP_SECONDS}s` }} />
      <ul>
        {blips.map(({ item, x, y, turn, daysLeft }) => {
          const size = 18 + Math.round(Math.sqrt(turnover(item) / biggest) * 4) * 6;
          return (
            <li
              key={item.id}
              className={styles.blip}
              style={{
                left: `${50 + x * 50}%`,
                top: `${50 + y * 50}%`,
                animationDuration: `${SWEEP_SECONDS}s`,
                // L'écho s'allume au passage du faisceau.
                animationDelay: `${(turn - 1) * SWEEP_SECONDS}s`,
              }}
            >
              <button
                type="button"
                aria-pressed={item.id === selectedId}
                aria-label={`${item.name}, ${describeStock(daysLeft).toLowerCase()}`}
                title={item.name}
                onClick={() => {
                  onSelect(item.id === selectedId ? '' : item.id);
                }}
              >
                <ItemSprite material={item.material} size={size} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
