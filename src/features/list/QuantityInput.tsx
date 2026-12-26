import { useState } from 'react';
import ui from '@/styles/ui.module.css';
import { MAX_QUANTITY } from './shoppingListStore';

interface QuantityInputProps {
  label: string;
  quantity: number;
  onChange: (quantity: number) => void;
}

/** Garde la saisie en cours (même vide) et ne la transmet qu'une fois validée. */
export function QuantityInput({ label, quantity, onChange }: QuantityInputProps) {
  const [draft, setDraft] = useState(String(quantity));

  const commit = () => {
    const next = Number(draft);
    if (Number.isInteger(next) && next >= 1 && next <= MAX_QUANTITY) {
      if (next !== quantity) onChange(next);
    } else {
      setDraft(String(quantity));
    }
  };

  return (
    <input
      type="number"
      className={ui.input}
      aria-label={label}
      min={1}
      max={MAX_QUANTITY}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
      }}
    />
  );
}
