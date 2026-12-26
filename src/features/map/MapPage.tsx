import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { profilePath } from '@/components/PlayerLink';
import { layoutArchipelago, type Island } from '@/domain/archipelago';
import type { Catalog } from '@/domain/catalog';
import { CATEGORIES, categoryOf } from '@/domain/category';
import { formatCompactMoney, plural } from '@/lib/format';
import { getSeason } from '@/lib/season';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { CATEGORY_COLORS, drawIsland } from './islandSprite';
import styles from './MapPage.module.css';

const WORLD = { width: 900, height: 620 };
/** Des agrandissements entiers gardent des pixels nets. */
const ZOOMS = [1, 2, 3];

export function MapPage() {
  usePageTitle('Carte');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Carte des shops</h1>
        <p className={ui.lead}>
          Une île par commerçant, dans l'ordre de leurs coordonnées en jeu mais rapprochées. Plus
          elle est grande, plus il a de shops ouverts. Clique dessus pour voir ce qu'il vend.
        </p>
      </header>
      <MarketView>{(catalog) => <Archipelago catalog={catalog} />}</MarketView>
    </div>
  );
}

function Archipelago({ catalog }: { catalog: Catalog }) {
  const [params, setParams] = useSearchParams();
  const [zoom, setZoom] = useState(() => (window.innerWidth < 700 ? 1 : 2));
  const category = params.get('categorie') ?? '';
  const item = catalog.byId.get(params.get('objet') ?? '');
  const player = params.get('joueur')?.toLowerCase();
  const isFiltered = category !== '' || item !== undefined || player !== undefined;

  const islands = useMemo(() => layoutArchipelago(catalog.items), [catalog]);
  const isFound = ({ merchant }: Island) =>
    player
      ? merchant.name.toLowerCase() === player
      : merchant.shops.some(({ item: sold }) =>
          item ? sold === item : categoryOf(sold.material) === category,
        );
  const found = isFiltered ? islands.filter(isFound) : [];

  return (
    <section className={ui.section} aria-label="Carte">
      <div className={styles.toolbar}>
        <label className={ui.field}>
          Montrer les shops de
          <select
            className={ui.input}
            value={category}
            onChange={(event) => {
              setParams(event.target.value ? { categorie: event.target.value } : {});
            }}
          >
            <option value="">Toutes les catégories</option>
            {CATEGORIES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <div className={ui.actions} role="group" aria-label="Zoom">
          {ZOOMS.map((value) => (
            <button
              key={value}
              type="button"
              className={ui.buttonQuiet}
              aria-pressed={zoom === value}
              onClick={() => {
                setZoom(value);
              }}
            >
              ×{value}
            </button>
          ))}
        </div>
      </div>
      {isFiltered && (
        <Notice role="status">
          <p>
            {found.length > 0
              ? `${plural(found.length, 'île')} : ${item?.name ?? (category || found[0]?.merchant.name)}`
              : 'Aucun shop ouvert ne correspond.'}{' '}
            <Link to="/carte">Tout montrer</Link>
          </p>
        </Notice>
      )}
      <World islands={islands} zoom={zoom} found={isFiltered ? found : null} />
      <ul className={`${styles.legend} ${ui.muted}`} aria-label="Couleur des étals">
        {CATEGORIES.map((name) => (
          <li key={name}>
            <span
              className={styles.swatch}
              style={{ background: `rgb(${CATEGORY_COLORS[name].join(' ')})` }}
            />
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface WorldProps {
  islands: readonly Island[];
  zoom: number;
  /** Îles mises en avant ; null sans filtre. */
  found: readonly Island[] | null;
}

function World({ islands, zoom, found }: WorldProps) {
  const frame = useRef<HTMLDivElement>(null);
  const focus = found?.[0];
  const [focusX, focusY] = [focus?.x ?? 0.5, focus?.y ?? 0.5];
  const sprites = useMemo(() => {
    const snow = getSeason(new Date()) === 'christmas';
    return new Map(islands.map((island) => [island, drawIsland(island, snow)]));
  }, [islands]);

  useEffect(() => {
    const element = frame.current;
    element?.scrollTo(
      focusX * WORLD.width * zoom - element.clientWidth / 2,
      focusY * WORLD.height * zoom - element.clientHeight / 2,
    );
  }, [focusX, focusY, zoom]);

  return (
    <div className={styles.frame} ref={frame} onPointerDown={dragToScroll}>
      <ul
        className={styles.world}
        style={{ width: WORLD.width * zoom, height: WORLD.height * zoom }}
      >
        {islands.map((island) => {
          const { merchant, x, y } = island;
          const sprite = sprites.get(island);
          const highlight = found && (found.includes(island) ? styles.found : styles.dimmed);
          return (
            <li
              key={merchant.name}
              className={`${styles.island} ${highlight ?? ''}`}
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            >
              <Link to={profilePath(merchant.name)} className={styles.link} draggable={false}>
                {sprite && (
                  <img
                    src={sprite.url}
                    alt=""
                    width={sprite.width * zoom}
                    height={sprite.height * zoom}
                    draggable={false}
                  />
                )}
                <span className={styles.name}>{merchant.name}</span>
                <span className={styles.detail}>
                  {plural(merchant.shops.length, 'shop')}, {formatCompactMoney(merchant.stockValue)}{' '}
                  de stock
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const DRAG_THRESHOLD = 5;

/** Déplace la carte à la souris ; au doigt, le défilement du navigateur suffit. */
function dragToScroll(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  const frame = event.currentTarget;
  const start = {
    x: event.clientX,
    y: event.clientY,
    left: frame.scrollLeft,
    top: frame.scrollTop,
  };
  let isDragging = false;

  const move = ({ clientX, clientY }: globalThis.PointerEvent) => {
    const [dx, dy] = [clientX - start.x, clientY - start.y];
    isDragging ||= Math.hypot(dx, dy) > DRAG_THRESHOLD;
    if (isDragging) frame.scrollTo(start.left - dx, start.top - dy);
  };
  const stop = () => {
    window.removeEventListener('pointermove', move);
    if (!isDragging) return;
    // Relâcher après un glissement ne doit pas ouvrir l'île sous le curseur.
    const cancel = (click: MouseEvent) => {
      click.preventDefault();
      click.stopPropagation();
    };
    window.addEventListener('click', cancel, { capture: true, once: true });
    setTimeout(() => {
      window.removeEventListener('click', cancel, { capture: true });
    });
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop, { once: true });
}
