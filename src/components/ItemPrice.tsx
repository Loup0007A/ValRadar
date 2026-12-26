import type { Item } from '@/domain/types';
import { formatMoney } from '@/lib/format';
import ui from '@/styles/ui.module.css';

export function ItemPrice({ item: { estimate } }: { item: Item }) {
  return estimate ? (
    <span className={ui.price}>{formatMoney(estimate.price)}</span>
  ) : (
    <span className={ui.muted}>Prix inconnu</span>
  );
}
