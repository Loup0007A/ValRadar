import { useState } from 'react';
import { Link } from 'react-router';
import type { Item } from '@/domain/types';
import { MAX_QUANTITY, shoppingList, useShoppingList } from '@/features/list/shoppingListStore';
import { formatNumber } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './AddToList.module.css';

export function AddToList({ item }: { item: Item }) {
  const [quantity, setQuantity] = useState('1');
  const entry = useShoppingList().find(({ itemId }) => itemId === item.id);

  return (
    <div>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          shoppingList.add(item.id, item.name, Number(quantity));
        }}
      >
        <label className={`${ui.field} ${styles.quantity}`}>
          Quantité
          <input
            type="number"
            className={ui.input}
            min={1}
            max={MAX_QUANTITY}
            required
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
            }}
          />
        </label>
        <button type="submit" className={ui.button}>
          Ajouter à la liste
        </button>
      </form>
      <p className={ui.muted} role="status">
        {entry && (
          <>
            {formatNumber(entry.quantity)} dans <Link to="/liste">ta liste</Link>
          </>
        )}
      </p>
    </div>
  );
}
