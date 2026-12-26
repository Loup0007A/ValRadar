import { Trophy } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { ApiError } from '@/api/client';
import { usePlayer } from '@/api/queries';
import type { ApiPlayer } from '@/api/schemas';
import { Notice } from '@/components/Notice';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { comparePlayers } from './comparison';
import styles from './DuelPage.module.css';

const NAME_PATTERN = '[A-Za-z0-9_]{2,16}';
const isValidName = (name: string) => new RegExp(`^${NAME_PATTERN}$`).test(name);

/** Les deux pseudos vivent dans l'adresse : partager le lien suffit à partager le duel. */
export function DuelPage() {
  usePageTitle('Duel');
  const [params, setParams] = useSearchParams();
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
      <form
        key={`${left}|${right}`}
        className={styles.form}
        action={(data) => {
          setParams({ a: readName(data, 'a'), b: readName(data, 'b') });
        }}
      >
        <NameField name="a" label="Premier joueur" defaultValue={left} />
        <NameField name="b" label="Second joueur" defaultValue={right} />
        <button type="submit" className={ui.button}>
          Comparer
        </button>
      </form>
      {isValidName(left) && isValidName(right) && <Duel left={left} right={right} />}
    </div>
  );
}

function readName(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
}

interface NameFieldProps {
  name: string;
  label: string;
  defaultValue: string;
}

function NameField({ name, label, defaultValue }: NameFieldProps) {
  return (
    <label className={ui.field}>
      {label}
      <input
        className={ui.input}
        name={name}
        defaultValue={defaultValue}
        pattern={NAME_PATTERN}
        title="2 à 16 lettres, chiffres ou _"
        placeholder="Pseudo"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        required
      />
    </label>
  );
}

function Duel({ left, right }: { left: string; right: string }) {
  const leftQuery = usePlayer(left);
  const rightQuery = usePlayer(right);

  if (leftQuery.data && rightQuery.data) {
    return <DuelTable left={leftQuery.data} right={rightQuery.data} />;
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
            <th scope="col">{left.player}</th>
            <th scope="col">{right.player}</th>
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
      {isWinner && <Trophy size={16} aria-label="Meilleur score" />}
    </td>
  );
}
