import { useState } from 'react';
import type { Item } from '@/domain/types';
import { cheapestPrice } from '@/domain/watch';
import { formatMoney } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { useWatchlist, watchlist } from './watchStore';

export function WatchForm({ item }: { item: Item }) {
  const entry = useWatchlist().find(({ itemId }) => itemId === item.id);
  const [target, setTarget] = useState(entry?.target ? String(entry.target) : '');

  const follow = () => {
    const price = Number(target);
    watchlist.follow({
      itemId: item.id,
      name: item.name,
      startPrice: entry ? entry.startPrice : cheapestPrice(item),
      target: price > 0 ? price : null,
    });
    // Le navigateur n'accepte cette demande qu'à la suite d'un clic.
    if (price > 0 && 'Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  };

  return (
    <form
      className={ui.section}
      onSubmit={(event) => {
        event.preventDefault();
        follow();
      }}
    >
      <label className={ui.field}>
        Me prévenir sous ce prix (facultatif)
        <input
          type="number"
          className={ui.input}
          min={0}
          step="any"
          placeholder={item.estimate ? String(Math.round(item.estimate.price * 0.8)) : 'Prix'}
          value={target}
          onChange={(event) => {
            setTarget(event.target.value);
          }}
        />
      </label>
      <div className={ui.actions}>
        <button type="submit" className={ui.button}>
          {entry ? 'Mettre à jour' : 'Suivre cet objet'}
        </button>
        {entry && (
          <button
            type="button"
            className={ui.buttonQuiet}
            onClick={() => {
              watchlist.unfollow(item.id);
              setTarget('');
            }}
          >
            Ne plus suivre
          </button>
        )}
      </div>
      <p className={ui.muted} role="status">
        {entry
          ? `Suivi dans Mon espace${entry.target ? `, alerte sous ${formatMoney(entry.target)}` : ''}.`
          : "L'alerte marche tant que ValRadar est ouvert dans un onglet."}
      </p>
    </form>
  );
}
