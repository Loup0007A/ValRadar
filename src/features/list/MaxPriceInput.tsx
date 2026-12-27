import { useState } from 'react';
import ui from '@/styles/ui.module.css';

interface MaxPriceInputProps {
  label: string;
  maxPrice: number | null;
  onChange: (maxPrice: number | null) => void;
}

/** Vide : n'importe quel prix convient. */
export function MaxPriceInput({ label, maxPrice, onChange }: MaxPriceInputProps) {
  const [draft, setDraft] = useState(maxPrice === null ? '' : String(maxPrice));
  return (
    <input
      type="number"
      className={ui.input}
      aria-label={label}
      min={0}
      step="any"
      placeholder="Tous"
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        const value = Number(event.target.value);
        onChange(value > 0 ? value : null);
      }}
    />
  );
}
