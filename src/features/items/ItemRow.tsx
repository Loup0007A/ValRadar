import { Link } from 'react-router';
import { ItemIcon } from '@/components/ItemIcon';
import type { Item } from '@/domain/types';
import { formatMoney, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './ItemRow.module.css';

export function ItemRow({ item }: { item: Item }) {
  return (
    <Link to={`/objets/${item.id}`} className={styles.row}>
      <ItemIcon material={item.material} />
      <div>
        <p className={styles.name}>{item.name}</p>
        <p className={ui.muted}>{availability(item)}</p>
      </div>
      <div className={styles.price}>
        {item.estimate ? (
          <strong className={ui.number}>{formatMoney(item.estimate.price)}</strong>
        ) : (
          <span className={ui.muted}>Prix inconnu</span>
        )}
      </div>
    </Link>
  );
}

function availability({ sellers, buyers, auctions }: Item): string {
  const parts = [
    sellers.length > 0 && plural(sellers.length, 'shop vendeur', 'shops vendeurs'),
    buyers.length > 0 && plural(buyers.length, 'shop acheteur', 'shops acheteurs'),
    auctions.length > 0 && `${plural(auctions.length, 'annonce')} à l'HDV`,
  ].filter((part) => part !== false);
  return parts.length > 0 ? parts.join(', ') : 'En rupture partout';
}
