import { Link } from 'react-router';
import styles from './PlayerLink.module.css';

export const profilePath = (name: string): string => `/joueurs/${encodeURIComponent(name)}`;

/** Tête du joueur, d'après son skin Minecraft. */
export function PlayerHead({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <img
      className={styles.head}
      src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/${size * 2}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
    />
  );
}

export function PlayerLink({ name, size }: { name: string; size?: number }) {
  return (
    <Link to={profilePath(name)} className={styles.link}>
      <PlayerHead name={name} {...(size && { size })} />
      {name}
    </Link>
  );
}
