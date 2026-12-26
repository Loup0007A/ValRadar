import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Item } from '@/domain/types';
import ui from '@/styles/ui.module.css';
import styles from './ItemLink.module.css';
import { ItemIcon } from './pixel/ItemIcon';

interface ItemLinkProps {
  item: Item;
  detail: ReactNode;
  children: ReactNode;
}

/** Ligne cliquable : l'objet et une précision à gauche, la valeur importante à droite. */
export function ItemLink({ item, detail, children }: ItemLinkProps) {
  return (
    <Link to={`/objets/${item.id}`} className={styles.item}>
      <ItemIcon material={item.material} />
      <div>
        <p className={styles.name}>{item.name}</p>
        <p className={ui.muted}>{detail}</p>
      </div>
      <div className={styles.aside}>{children}</div>
    </Link>
  );
}
