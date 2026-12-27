import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { BoardsArchive } from '@/api/archive';
import { useBoardsArchive, useGuild, useGuilds } from '@/api/queries';
import type { ApiGuild } from '@/api/schemas';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { FACET_NAMES, type FacetName } from '@/domain/playerShape';
import { findStar, mapSky, type Constellation, type Star } from '@/domain/sky';
import { useMe } from '@/features/me/meStore';
import { formatAgo, formatNumber, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { NightSky } from './NightSky';
import styles from './SkyPage.module.css';
import { StarCard } from './StarCard';

const LIST_COUNT = 10;

export function SkyPage() {
  usePageTitle('Ciel des joueurs');
  const { data, isPending } = useBoardsArchive();
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Ciel des joueurs</h1>
        <p className={ui.lead}>
          Une étoile par joueur classé, dans la constellation de ce qu'il fait de mieux. Touche une
          étoile pour la connaître, le nom d'une constellation pour t'en approcher.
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

const isFacet = (value: string | null): value is FacetName =>
  FACET_NAMES.some((facet) => facet === value);

/** Étoile, constellation et guilde choisies vivent dans l'adresse, pour partager ce qu'on regarde. */
function Observatory({ archive }: { archive: BoardsArchive }) {
  const me = useMe();
  const sky = useMemo(() => mapSky(archive), [archive]);
  const names = useMemo(() => sky.flatMap(({ stars }) => stars.map(({ name }) => name)), [sky]);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const { data: guilds } = useGuilds();

  const facetParam = params.get('domaine');
  const facet = isFacet(facetParam) ? facetParam : null;
  const guildId = params.get('guilde') ?? '';
  const guild = useGuild(guildId).data;
  const crew = guild ? starsOf(guild, sky) : null;
  const selected = findStar(sky, params.get('joueur') ?? '');
  const found = findStar(sky, query);
  const target = found ?? selected ?? findStar(sky, me);

  const update = (changes: Record<string, string>) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  const select = (star: Star) => {
    setQuery('');
    // Une étoile hors du champ ramène la vue sur sa constellation.
    update({ joueur: star.name, domaine: facet ? star.facet : '' });
  };

  return (
    <section className={ui.section} aria-label="Ciel">
      <form
        className={styles.controls}
        onSubmit={(event) => {
          event.preventDefault();
          if (found) select(found);
        }}
      >
        <input
          type="search"
          className={ui.input}
          aria-label="Trouver un joueur dans le ciel"
          placeholder="Trouver un joueur"
          autoComplete="off"
          list="etoiles"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        <datalist id="etoiles">
          {names.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {guilds && (
          <select
            className={ui.input}
            aria-label="Relier une guilde"
            value={guildId}
            onChange={(event) => {
              update({ guilde: event.target.value, domaine: '' });
            }}
          >
            <option value="">Relier une guilde</option>
            {guilds
              .toSorted((a, b) => a.name.localeCompare(b.name, 'fr'))
              .map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </select>
        )}
        <button
          type="button"
          className={ui.buttonQuiet}
          onClick={() => {
            const stars = sky.flatMap((constellation) => constellation.stars);
            const star = stars[Math.floor(Math.random() * stars.length)];
            if (star) select(star);
          }}
        >
          Au hasard
        </button>
        {facet && (
          <button
            type="button"
            className={ui.buttonQuiet}
            onClick={() => {
              update({ domaine: '' });
            }}
          >
            Voir tout le ciel
          </button>
        )}
      </form>
      <p className={ui.muted} role="status">
        {query.trim() !== '' && !found
          ? 'Aucune étoile de ce nom'
          : guild && crew
            ? `${guild.name} : ${plural(crew.length, 'étoile')} pour ${plural(guild.members.count, 'membre')}`
            : `${plural(names.length, 'étoile')}, relevées ${formatAgo(archive.updatedAt)}`}
      </p>
      <NightSky
        sky={sky}
        facet={facet}
        onFacet={(next) => {
          update({ domaine: next === facet ? '' : next, joueur: '' });
        }}
        target={target}
        onSelect={select}
        crew={crew}
      >
        {selected && (
          <StarCard
            star={selected}
            sky={sky}
            archive={archive}
            me={me}
            onSelect={select}
            onClose={() => {
              update({ joueur: '' });
            }}
          />
        )}
      </NightSky>
      {facet && <Brightest constellation={sky.find((entry) => entry.facet === facet)} />}
    </section>
  );
}

function starsOf(guild: ApiGuild, sky: readonly Constellation[]): Star[] {
  const members = new Set(guild.members.list.map(({ player }) => player.toLowerCase()));
  return sky.flatMap(({ stars }) => stars.filter(({ name }) => members.has(name.toLowerCase())));
}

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
