import { useSearchParams } from 'react-router';
import { ApiError } from '@/api/client';
import { useBoardsArchive, usePlayer } from '@/api/queries';
import type { ApiPlayer } from '@/api/schemas';
import { ShapeChart } from '@/components/charts/ShapeChart';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { describeShape } from '@/domain/playerShape';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { comparePlayers } from './comparison';
import { DuelForm } from './DuelForm';
import styles from './DuelPage.module.css';
import { isValidName } from './playerName';

/** Les deux pseudos vivent dans l'adresse : partager le lien suffit à partager le duel. */
export function DuelPage() {
  usePageTitle('Duel');
  const [params] = useSearchParams();
  const left = params.get('a') ?? '';
  const right = params.get('b') ?? '';

  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Duel de joueurs</h1>
        <p className={ui.lead}>
          Compare deux joueurs de Valane, puis partage l'adresse de la page.
        </p>
      </header>
      <DuelForm key={`${left}|${right}`} left={left} right={right} />
      {isValidName(left) && isValidName(right) && <Duel left={left} right={right} />}
    </div>
  );
}

function Duel({ left, right }: { left: string; right: string }) {
  const leftQuery = usePlayer(left);
  const rightQuery = usePlayer(right);

  if (leftQuery.data && rightQuery.data) {
    return (
      <>
        <DuelTable left={leftQuery.data} right={rightQuery.data} />
        <DuelShape names={[leftQuery.data.player, rightQuery.data.player]} />
      </>
    );
  }
  if (leftQuery.error || rightQuery.error) {
    return (
      <Notice tone="warning" role="alert">
        {leftQuery.error && <p>{describeError(left, leftQuery.error)}</p>}
        {rightQuery.error && <p>{describeError(right, rightQuery.error)}</p>}
      </Notice>
    );
  }
  return <Notice role="status">Lecture des deux profils…</Notice>;
}

function DuelShape({ names }: { names: string[] }) {
  const { data } = useBoardsArchive();
  if (!data) return null;
  const shapes = names.map((name) => ({ name, facets: describeShape(data, name) }));
  return (
    <section className={ui.section}>
      <h2>Points forts</h2>
      <div className={ui.panel}>
        <ShapeChart shapes={shapes} />
      </div>
    </section>
  );
}

function describeError(name: string, error: Error): string {
  return error instanceof ApiError && error.status === 404
    ? `${name} est inconnu sur Valane. Vérifie l'orthographe du pseudo.`
    : `Le profil de ${name} est injoignable. Réessaie dans un instant.`;
}

function DuelTable({ left, right }: { left: ApiPlayer; right: ApiPlayer }) {
  return (
    <div className={ui.rows}>
      <table className={styles.table}>
        <thead>
          <tr>
            <td />
            <th scope="col">
              <PlayerLink name={left.player} />
            </th>
            <th scope="col">
              <PlayerLink name={right.player} />
            </th>
          </tr>
        </thead>
        <tbody>
          {comparePlayers(left, right).map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <Score value={row.left} isWinner={row.winner === 'left'} />
              <Score value={row.right} isWinner={row.winner === 'right'} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Score({ value, isWinner }: { value: string; isWinner: boolean }) {
  return (
    <td className={isWinner ? styles.winner : undefined}>
      {value}
      {isWinner && (
        <span className={styles.trophy} role="img" aria-label="Meilleur score">
          <PixelIcon name="cup" color="var(--gold)" />
        </span>
      )}
    </td>
  );
}
