import { Link, useParams } from 'react-router';
import { ApiError } from '@/api/client';
import { useBoardsArchive, usePlayer } from '@/api/queries';
import type { ApiPlayer } from '@/api/schemas';
import { ListingLink } from '@/components/ListingLink';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { PlayerBody } from '@/components/PlayerLink';
import { StatRow } from '@/components/StatRow';
import { ShapeChart } from '@/components/charts/ShapeChart';
import { describeShape } from '@/domain/playerShape';
import { rankingsOf } from '@/domain/boards';
import {
  findMerchant,
  monopoliesOf,
  priceLevelOf,
  type Listing,
  type Merchant,
} from '@/domain/merchants';
import { setMe, useMe } from '@/features/me/meStore';
import {
  formatRank,
  formatAgo,
  formatCompact,
  formatCompactMoney,
  formatDate,
  formatGap,
  formatNumber,
  formatPlaytime,
  plural,
} from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { PlayerSearch } from './PlayerSearch';
import styles from './ProfilePage.module.css';

const VISIBLE_SHOPS = 12;

export function ProfilePage() {
  const { name = '' } = useParams();
  const { data: player, error } = usePlayer(name);
  usePageTitle(player?.player ?? name);

  if (player) {
    return (
      <div className={ui.page}>
        <Identity player={player} />
        <Stats player={player} />
        <Habits player={player} />
        <Rankings name={player.player} />
        <MarketView>
          {({ items }) => <Trade merchant={findMerchant(items, player.player)} />}
        </MarketView>
      </div>
    );
  }
  if (!error) return <Notice role="status">Lecture du profil de {name}…</Notice>;
  return (
    <div className={ui.page}>
      <Notice tone="warning" role="alert">
        {error instanceof ApiError && error.status < 500
          ? `${name} est inconnu sur Valane. Vérifie l'orthographe du pseudo.`
          : `Le profil de ${name} est injoignable. Réessaie dans un instant.`}
      </Notice>
      <PlayerSearch />
    </div>
  );
}

function Identity({ player: { player: name, seen, guild } }: { player: ApiPlayer }) {
  const me = useMe();
  const isMe = me.toLowerCase() === name.toLowerCase();
  const opponent = me && !isMe ? me : '';
  return (
    <header className={`${ui.panel} ${styles.identity}`}>
      <PlayerBody key={name} name={name} />
      <div className={ui.header}>
        <h1>{name}</h1>
        <p className={seen.online ? styles.online : styles.offline}>
          {seen.online
            ? 'En ligne'
            : seen.lastSeenAt
              ? `Vu ${formatAgo(seen.lastSeenAt)}`
              : 'Hors ligne'}
        </p>
        {guild?.id && (
          <p>
            {guild.role ?? 'Membre'} de <Link to={`/guildes/${guild.id}`}>{guild.name}</Link>
          </p>
        )}
        {seen.firstSeenAt && (
          <p className={ui.muted}>Sur Valane depuis le {formatDate(seen.firstSeenAt)}</p>
        )}
      </div>
      <div className={ui.actions}>
        {isMe ? (
          <Link to="/moi" className={ui.button}>
            Mon espace
          </Link>
        ) : (
          <Link
            to={`/duel?${new URLSearchParams({ a: opponent, b: name }).toString()}`}
            className={ui.button}
          >
            {opponent ? 'Comparer avec moi' : 'Comparer'}
          </Link>
        )}
        {!me && (
          <button
            type="button"
            className={ui.buttonQuiet}
            onClick={() => {
              setMe(name);
            }}
          >
            C'est moi
          </button>
        )}
      </div>
    </header>
  );
}

function Stats({ player }: { player: ApiPlayer }) {
  const { money, serverlevel, playtime, recommandation } = player;
  const seconds = playtime.recordedSeconds;
  const known = (value: number | null, format: (value: number) => string) =>
    value === null ? 'Inconnu' : format(value);
  return (
    <StatRow
      stats={[
        { label: 'Argent', value: known(money, formatCompactMoney), detail: 'sur son compte' },
        { label: 'Niveau', value: known(serverlevel, formatNumber), detail: 'sur le serveur' },
        {
          label: 'Temps de jeu',
          value: known(seconds, formatPlaytime),
          detail: seconds === null ? '' : `soit ${plural(Math.round(seconds / 86_400), 'jour')}`,
        },
        {
          label: 'Recommandations',
          value: recommandation ?? '0',
          detail: 'données par les joueurs',
        },
      ]}
    />
  );
}

const DAY_MS = 86_400_000;

/** Ce que les chiffres bruts disent du joueur, une fois rapprochés. */
function Habits({ player: { money, playtime, seen } }: { player: ApiPlayer }) {
  const hours = (playtime.recordedSeconds ?? 0) / 3600;
  if (hours < 1 || !seen.firstSeenAt || !seen.lastSeenAt) return null;
  const days = Math.max(1, (Date.parse(seen.lastSeenAt) - Date.parse(seen.firstSeenAt)) / DAY_MS);
  return (
    <section className={ui.section}>
      <header>
        <h2>En y regardant de plus près</h2>
        <p className={ui.muted}>Calculé par ValRadar, tu ne le verras pas en jeu.</p>
      </header>
      <StatRow
        stats={[
          {
            label: 'Fortune par heure',
            value: money === null ? 'Inconnue' : formatCompactMoney(money / hours),
            detail: 'argent actuel / temps de jeu',
          },
          {
            label: 'Rythme moyen',
            value: `${formatNumber(Math.round((hours / days) * 10) / 10)}\u00a0h`,
            detail: 'de jeu par jour depuis son arrivée',
          },
          {
            label: 'Ancienneté',
            value: plural(Math.round(days), 'jour'),
            detail: 'entre la première et la dernière venue',
          },
        ]}
      />
    </section>
  );
}

function Rankings({ name }: { name: string }) {
  const { data } = useBoardsArchive();
  if (!data) return null;
  const rankings = rankingsOf(data, name);
  return (
    <section className={ui.section}>
      <header>
        <h2>Palmarès</h2>
        <p className={ui.muted}>
          Ses places dans les 100 premiers du serveur, relevées {formatAgo(data.updatedAt)}.
          {rankings.length > 0 && (
            <>
              {' '}
              <Link to={`/ciel?${new URLSearchParams({ joueur: name }).toString()}`}>
                Voir son étoile
              </Link>
            </>
          )}
        </p>
      </header>
      {rankings.length > 0 && (
        <div className={ui.panel}>
          <ShapeChart shapes={[{ name, facets: describeShape(data, name) }]} />
        </div>
      )}
      {rankings.length > 0 ? (
        <ul className={styles.rankings}>
          {rankings.map(({ board, label, rank, score, toNext }) => (
            <li key={board} className={styles.ranking}>
              <span className={`${styles.rank} ${rank <= 3 ? styles.podium : ''}`}>
                {formatRank(rank)}
              </span>
              <div>
                <p>{label}</p>
                <p className={ui.muted}>
                  {formatCompact(score)}
                  {toNext !== null &&
                    toNext > 0 &&
                    `, ${formatCompact(toNext)} de moins que le ${formatRank(rank - 1)}`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Notice>Pas encore dans un top 100.</Notice>
      )}
    </section>
  );
}

function Trade({ merchant }: { merchant: Merchant | null }) {
  if (!merchant) return <Notice>Aucun shop ni annonce à l'hôtel des ventes en ce moment.</Notice>;
  const { shops, auctions, idle, stockValue, name } = merchant;
  const level = priceLevelOf(merchant);
  const monopolies = monopoliesOf(merchant);
  return (
    <>
      <section className={ui.section}>
        <header className={ui.titleRow}>
          <div>
            <h2>Shops ouverts</h2>
            <p className={ui.muted}>
              {plural(shops.length, 'shop')}, environ {formatCompactMoney(stockValue)} de stock au
              prix connu, HDV compris. Les pourcentages comparent au prix conseillé.
            </p>
          </div>
          {shops.length > 0 && (
            <Link
              to={`/carte?${new URLSearchParams({ joueur: name }).toString()}`}
              className={ui.buttonQuiet}
            >
              <PixelIcon name="map" color="#5da84f" />
              Voir sur la carte
            </Link>
          )}
        </header>
        {level !== null && (
          <p>
            {Math.abs(level) < 0.02
              ? 'Ses prix suivent les prix conseillés.'
              : `Ses prix sont en moyenne ${formatGap(level)} des prix conseillés.`}
          </p>
        )}
        {monopolies.length > 0 && (
          <details>
            <summary>Seul vendeur de {plural(monopolies.length, 'objet')}</summary>
            <ul className={ui.actions}>
              {monopolies.map((item) => (
                <li key={item.id}>
                  <Link to={`/objets/${item.id}`}>{item.name}</Link>
                </li>
              ))}
            </ul>
          </details>
        )}
        {shops.length > 0 ? (
          <Listings listings={shops} />
        ) : (
          <Notice>Tous ses shops sont vides ou pleins.</Notice>
        )}
      </section>
      {auctions.length > 0 && (
        <section className={ui.section}>
          <h2>À l'hôtel des ventes</h2>
          <Listings listings={auctions} />
        </section>
      )}
      {idle.length > 0 && (
        <details>
          <summary>{plural(idle.length, "shop à l'arrêt", "shops à l'arrêt")}</summary>
          <Listings listings={idle} />
        </details>
      )}
    </>
  );
}

function Listings({ listings }: { listings: readonly Listing[] }) {
  const hidden = listings.slice(VISIBLE_SHOPS);
  const row = (listing: Listing) => (
    <li key={listing.offer.id}>
      <ListingLink listing={listing} />
    </li>
  );
  return (
    <>
      <ul className={ui.tiles}>{listings.slice(0, VISIBLE_SHOPS).map(row)}</ul>
      {hidden.length > 0 && (
        <details>
          <summary>Voir {plural(hidden.length, 'autre shop', 'autres shops')}</summary>
          <ul className={ui.tiles}>{hidden.map(row)}</ul>
        </details>
      )}
    </>
  );
}
