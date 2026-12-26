import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useBoardsArchive } from '@/api/queries';
import type { BoardsArchive } from '@/api/archive';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import type { FacetName } from '@/domain/playerShape';
import { mapSky, type Constellation, type Star } from '@/domain/sky';
import { useMe } from '@/features/me/meStore';
import { formatAgo, formatNumber, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { NightSky } from './NightSky';
import styles from './SkyPage.module.css';

const LIST_COUNT = 10;

export function SkyPage() {
  usePageTitle('Ciel des joueurs');
  const { data, isPending } = useBoardsArchive();
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Ciel des joueurs</h1>
        <p className={ui.lead}>
          Une étoile par joueur classé, dans la constellation de ce qu'il fait de mieux. Les plus
          brillantes sont les mieux classées. Clique sur l'une d'elles pour ouvrir son profil.
        </p>
      </header>
      {data ? (
        <Observatory archive={data} />
      ) : (
        <Notice role="status">
          {isPending ? 'Le ciel se découvre…' : 'Le ciel est couvert : classements injoignables.'}
        </Notice>
      )}
    </div>
  );
}

function Observatory({ archive }: { archive: BoardsArchive }) {
  const me = useMe();
  const sky = useMemo(() => mapSky(archive), [archive]);
  const [facet, setFacet] = useState<FacetName | null>(null);
  const [query, setQuery] = useState('');
  const count = sky.reduce((sum, { stars }) => sum + stars.length, 0);
  const wanted = (query.trim() || me).toLowerCase();
  const target = wanted ? findStar(sky, wanted) : null;

  return (
    <section className={ui.section} aria-label="Ciel">
      <div className={styles.controls}>
        <input
          type="search"
          className={ui.input}
          aria-label="Trouver un joueur dans le ciel"
          placeholder="Trouver un joueur"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        <p className={ui.muted} role="status">
          {target
            ? `${target.name} brille en ${target.facet}`
            : query.trim()
              ? 'Aucune étoile de ce nom'
              : `${plural(count, 'étoile')}, relevées ${formatAgo(archive.updatedAt)}`}
        </p>
      </div>
      <NightSky sky={sky} facet={facet} target={target} />
      <div className={ui.actions} role="group" aria-label="Constellation">
        {sky.map((constellation) => (
          <button
            key={constellation.facet}
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={facet === constellation.facet}
            onClick={() => {
              setFacet(facet === constellation.facet ? null : constellation.facet);
            }}
          >
            {constellation.facet}
          </button>
        ))}
      </div>
      {facet && <Brightest constellation={sky.find((entry) => entry.facet === facet)} />}
    </section>
  );
}

const findStar = (sky: readonly Constellation[], wanted: string): Star | null => {
  const stars = sky.flatMap((constellation) => constellation.stars);
  return (
    stars.find(({ name }) => name.toLowerCase() === wanted) ??
    stars.find(({ name }) => name.toLowerCase().startsWith(wanted)) ??
    null
  );
};

function Brightest({ constellation }: { constellation: Constellation | undefined }) {
  if (!constellation) return null;
  return (
    <section className={ui.section}>
      <h2>Les plus brillants en {constellation.facet}</h2>
      <ol className={ui.tiles}>
        {constellation.stars.slice(0, LIST_COUNT).map(({ name, score }) => (
          <li key={name} className={`${ui.rowText} ${ui.titleRow}`}>
            <PlayerLink name={name} size={32} />
            <span className={ui.muted}>{formatNumber(Math.round(score))} sur 100</span>
          </li>
        ))}
      </ol>
      <p className={ui.muted}>
        Chaque joueur n'apparaît que dans son meilleur domaine. Pour comparer deux joueurs, passe
        par le <Link to="/duel">duel</Link>.
      </p>
    </section>
  );
}
