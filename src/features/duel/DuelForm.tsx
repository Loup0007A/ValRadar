import { useNavigate } from 'react-router';
import ui from '@/styles/ui.module.css';
import styles from './DuelForm.module.css';
import { NAME_PATTERN } from './playerName';

interface DuelFormProps {
  left?: string;
  right?: string;
}

export function DuelForm({ left = '', right = '' }: DuelFormProps) {
  const navigate = useNavigate();
  return (
    <form
      className={styles.form}
      action={(data) => {
        const params = new URLSearchParams({ a: readName(data, 'a'), b: readName(data, 'b') });
        void navigate(`/duel?${params.toString()}`);
      }}
    >
      <NameField name="a" label="Premier joueur" defaultValue={left} />
      <NameField name="b" label="Second joueur" defaultValue={right} />
      <button type="submit" className={ui.button}>
        Comparer
      </button>
    </form>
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
