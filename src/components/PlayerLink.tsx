import { useState } from 'react';
import { Link } from 'react-router';
import { PixelIcon } from './pixel/PixelIcon';
import styles from './PlayerLink.module.css';

export const profilePath = (name: string): string => `/joueurs/${encodeURIComponent(name)}`;

/** Tête du joueur d'après son skin, ou un visage neutre si le service d'images ne répond pas. */
export function PlayerHead({ name, size = 24 }: { name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <PixelIcon name="face" color="#d9a27a" size={size} />;
  return (
    <img
      className={styles.head}
      src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/${size * 2}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => {
        setFailed(true);
      }}
    />
  );
}

/** Silhouette entière, avec le même repli. */
export function PlayerBody({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <PixelIcon name="face" color="#d9a27a" size={96} />;
  return (
    <img
      className={styles.body}
      src={`https://mc-heads.net/body/${encodeURIComponent(name)}/160`}
      alt={`Skin de ${name}`}
      width={80}
      height={192}
      onError={() => {
        setFailed(true);
      }}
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
