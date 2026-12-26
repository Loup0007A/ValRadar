import { Search } from 'lucide-react';
import ui from '@/styles/ui.module.css';
import styles from './SearchField.module.css';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ value, onChange }: SearchFieldProps) {
  return (
    <div className={styles.box}>
      <Search size={20} aria-hidden />
      <input
        type="search"
        className={ui.input}
        aria-label="Chercher un objet"
        placeholder="Potion de fly, bûche, spawner…"
        autoComplete="off"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </div>
  );
}
