import { useState } from 'react';
import type { Catalog } from '@/domain/catalog';
import { parseList } from '@/domain/parseList';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import { formatNumber, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './ListComposer.module.css';
import { shoppingList } from './shoppingListStore';

/** Zone de texte libre qui montre, pendant la frappe, ce qu'elle a compris. */
export function ListComposer({ catalog }: { catalog: Catalog }) {
  const [text, setText] = useState('');
  const lines = parseList(text, catalog.items);
  const known = lines.filter(({ item }) => item !== null);

  return (
    <form
      className={`${ui.panel} ${styles.composer}`}
      onSubmit={(event) => {
        event.preventDefault();
        for (const { item, quantity } of known) {
          if (item) shoppingList.add(item.id, item.name, quantity);
        }
        // Ce qui n'a pas été compris reste, pour être corrigé.
        setText(
          lines
            .filter(({ item }) => item === null)
            .map((line) => line.text)
            .join('\n'),
        );
      }}
    >
      <label className={ui.field}>
        De quoi as-tu besoin ?
        <textarea
          className={`${ui.input} ${styles.text}`}
          rows={3}
          placeholder={'64 bûches de chêne\n2 stacks de sable, 3 potions de fly'}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </label>
      {lines.length > 0 && (
        <ul className={styles.preview} aria-label="Ce que j'ai compris">
          {lines.map(({ text: line, quantity, item }, index) => (
            <li key={`${index}-${line}`} className={item ? undefined : styles.unknown}>
              {item ? (
                <>
                  <ItemSprite material={item.material} size={24} />
                  {formatNumber(quantity)} × {item.name}
                </>
              ) : (
                `« ${line} » : objet inconnu ou plus vendu`
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={ui.actions}>
        <button type="submit" className={ui.button} disabled={known.length === 0}>
          {known.length > 0 ? `Ajouter ${plural(known.length, 'objet')}` : 'Ajouter'}
        </button>
        <p className={ui.muted}>
          Une ligne ou une virgule par objet. « Stack » vaut 64, « k » vaut 1 000.
        </p>
      </div>
    </form>
  );
}
