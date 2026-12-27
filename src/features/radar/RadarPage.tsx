import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ItemLink } from '@/components/ItemLink';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { CATEGORIES, categoryOf, type Category } from '@/domain/category';
import type { Catalog } from '@/domain/catalog';
import { scan, type RadarMode } from '@/domain/radar';
import { formatCompactMoney, formatMoney, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { EchoActions } from './EchoActions';
import { MODES } from './modes';
import styles from './RadarPage.module.css';
import { RadarScreen } from './RadarScreen';

const LIST_COUNT = 6;
const isMode = (value: string | null): value is RadarMode => value !== null && value in MODES;

export function RadarPage() {
  usePageTitle('Radar');
  const [params, setParams] = useSearchParams();
  const param = params.get('mode');
  const mode = isMode(param) ? param : 'penuries';
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Radar du marché</h1>
        <p className={ui.lead}>{MODES[mode].explanation}</p>
      </header>
      <section className={ui.section} aria-label="Radar">
        <div className={ui.actions} role="group" aria-label="Ce que le radar cherche">
          {(Object.keys(MODES) as RadarMode[]).map((key) => (
            <button
              key={key}
              type="button"
              className={ui.buttonQuiet}
              aria-pressed={mode === key}
              onClick={() => {
                setParams({ mode: key }, { replace: true, preventScrollReset: true });
              }}
            >
              {MODES[key].label}
            </button>
          ))}
        </div>
        <MarketView>{(catalog) => <Radar key={mode} catalog={catalog} mode={mode} />}</MarketView>
      </section>
    </div>
  );
}

function Radar({ catalog, mode }: { catalog: Catalog; mode: RadarMode }) {
  const [category, setCategory] = useState<Category | null>(null);
  const whole = useMemo(() => scan(catalog.items, mode), [catalog, mode]);
  // Une catégorie seule occupe tout le cadran : ses échos ont enfin la place de s'écarter.
  const { echoes, sectors, rings } = useMemo(
    () =>
      category
        ? scan(
            catalog.items.filter(({ material }) => categoryOf(material) === category),
            mode,
          )
        : whole,
    [catalog, category, mode, whole],
  );
  const [reach, setReach] = useState(100);
  const [selectedId, setSelectedId] = useState('');
  const { ring, describe, closest, empty } = MODES[mode];
  if (whole.echoes.length === 0) {
    return <Notice>Rien à capter dans ce mode pour l'instant. Essaie les autres.</Notice>;
  }

  // Curseur logarithmique : les prix vont de quelques centimes à plusieurs millions.
  const prices = whole.echoes.map(({ price }) => price);
  const [low, high] = [Math.min(...prices), Math.max(...prices)];
  const maxPrice = reach === 100 ? high : low * (high / low) ** (reach / 100);
  const visible = echoes.filter(({ price }) => price <= maxPrice);
  const selected = visible.find(({ id }) => id === selectedId);
  const listed = selected
    ? [selected]
    : visible.toSorted((a, b) => a.distance - b.distance).slice(0, LIST_COUNT);

  return (
    <div className={styles.layout}>
      <RadarScreen
        echoes={visible}
        sectors={sectors}
        rings={rings}
        ringLabel={ring}
        describe={describe}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onSector={(next) => {
          setCategory(category ? null : next);
        }}
      />
      <div className={ui.section}>
        <div className={`${ui.panel} ${ui.section}`}>
          <label className={ui.field}>
            Secteur
            <select
              className={ui.input}
              value={category ?? ''}
              onChange={(event) => {
                setCategory(CATEGORIES.find((name) => name === event.target.value) ?? null);
              }}
            >
              <option value="">Tout le marché</option>
              {whole.sectors.map(({ category: name }) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className={ui.field}>
            Portée du radar : objets à moins de {formatCompactMoney(maxPrice)}
            <input
              type="range"
              className={ui.slider}
              min={0}
              max={100}
              value={reach}
              aria-valuetext={formatMoney(maxPrice)}
              onChange={(event) => {
                setReach(Number(event.target.value));
              }}
            />
            <span className={ui.muted} role="status">
              {plural(visible.length, 'écho')}
            </span>
          </label>
        </div>
        <div className={ui.titleRow}>
          <h2>{selected ? 'Écho choisi' : closest}</h2>
          {selected && (
            <button
              type="button"
              className={ui.linkButton}
              onClick={() => {
                setSelectedId('');
              }}
            >
              Revenir à la liste
            </button>
          )}
        </div>
        {listed.length > 0 ? (
          <ul className={ui.rows}>
            {listed.map((echo) => (
              <li key={echo.id}>
                <ItemLink item={echo.item} detail={describe(echo)}>
                  <p className={ui.price}>{formatMoney(echo.price)}</p>
                </ItemLink>
              </li>
            ))}
          </ul>
        ) : (
          <Notice>{empty}</Notice>
        )}
        {selected && <EchoActions key={selected.id} echo={selected} />}
      </div>
    </div>
  );
}
