import { Link } from 'react-router';
import type { BoardsArchive } from '@/api/archive';
import { PlayerHead, profilePath } from '@/components/PlayerLink';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { rankingsOf } from '@/domain/boards';
import { placeOf, type Constellation, type Star } from '@/domain/sky';
import { formatRank } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './StarCard.module.css';

const RANKING_COUNT = 3;

interface StarCardProps {
  star: Star;
  sky: readonly Constellation[];
  archive: BoardsArchive;
  /** Pseudo du visiteur, vide s'il ne l'a pas donné. */
  me: string;
  onSelect: (star: Star) => void;
  onClose: () => void;
}

/** Ce qu'il faut savoir d'un joueur sans quitter le ciel. */
export function StarCard({ star, sky, archive, me, onSelect, onClose }: StarCardProps) {
  const { name, facet } = star;
  const { rank, above, below } = placeOf(sky, star);
  const isMe = name.toLowerCase() === me.toLowerCase();
  const duel = new URLSearchParams(me && !isMe ? { a: me, b: name } : { a: name });
  const neighbor = (label: string, other: Star | null) =>
    other && (
      <p>
        {label} :{' '}
        <button
          type="button"
          className={ui.linkButton}
          onClick={() => {
            onSelect(other);
          }}
        >
          {other.name}
        </button>
      </p>
    );

  return (
    <aside className={styles.card} aria-label={`Étoile de ${name}`}>
      <header className={styles.header}>
        <PlayerHead key={name} name={name} size={40} />
        <div>
          <h2>{name}</h2>
          <p className={ui.muted}>
            {formatRank(rank)} en {facet}
          </p>
        </div>
        <button type="button" className={styles.close} aria-label="Fermer" onClick={onClose}>
          <PixelIcon name="cross" />
        </button>
      </header>
      <ul className={styles.rankings}>
        {rankingsOf(archive, name)
          .slice(0, RANKING_COUNT)
          .map((ranking) => (
            <li key={ranking.board}>
              <strong>{formatRank(ranking.rank)}</strong> {ranking.label}
            </li>
          ))}
      </ul>
      <div className={ui.muted}>
        {neighbor('Juste devant', above)}
        {neighbor('Juste derrière', below)}
      </div>
      <div className={ui.actions}>
        <Link to={profilePath(name)} className={ui.button}>
          Voir le profil
        </Link>
        <Link to={`/duel?${duel.toString()}`} className={ui.buttonQuiet}>
          {me && !isMe ? 'Duel avec moi' : 'Duel'}
        </Link>
      </div>
    </aside>
  );
}
