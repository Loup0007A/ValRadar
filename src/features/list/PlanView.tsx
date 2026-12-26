import { CopyCommand, findCommand } from '@/components/CopyCommand';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import type { Purchase, ShoppingPlan, Stop } from '@/domain/shoppingPlan';
import { formatCompactMoney, formatMoney, formatNumber, formatPercent, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './PlanView.module.css';
import { shoppingList } from './shoppingListStore';

/** Où acheter ce qui reste, vendeur par vendeur, à cocher au fil des achats. */
export function PlanView({ plan }: { plan: ShoppingPlan }) {
  const { stops, total, spent, statuses } = plan;
  const progress = progressOf(plan);
  const isDone = statuses.every(({ entry, bought }) => bought >= entry.quantity);

  return (
    <section className={ui.section} aria-label="Plan d'achat">
      <div className={`${ui.panel} ${styles.summary}`}>
        <div>
          <p>Reste à payer</p>
          <p className={styles.total}>{formatMoney(total)}</p>
          <p className={ui.muted}>
            {stops.length > 0 ? `chez ${plural(stops.length, 'vendeur')}` : 'aucun achat possible'}
            {spent > 0 && `, déjà payé ${formatCompactMoney(spent)}`}
          </p>
        </div>
        <div className={styles.progress}>
          <p>{formatPercent(progress)} acheté</p>
          <progress value={progress} aria-label="Avancement de la liste" />
        </div>
      </div>
      {isDone ? (
        <Notice role="status">
          Tout est acheté ! Vide la liste quand tu veux repartir de zéro.
        </Notice>
      ) : (
        <ul className={styles.stops}>
          {stops.map((stop) => (
            <StopCard key={stop.owner} stop={stop} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Part achetée, chaque objet comptant autant qu'un autre quelle que soit sa quantité. */
function progressOf({ statuses }: ShoppingPlan): number {
  const shares = statuses.map(({ entry, bought }) => Math.min(1, bought / entry.quantity));
  return shares.reduce((sum, share) => sum + share, 0) / (shares.length || 1);
}

function StopCard({ stop: { owner, purchases, cost } }: { stop: Stop }) {
  const commands = [...new Set(purchases.map(({ offer }) => findCommand(offer)))];
  return (
    <li className={styles.stop}>
      <header className={ui.titleRow}>
        <h3>
          <PlayerLink name={owner} size={32} />
        </h3>
        <span className={ui.price}>{formatMoney(cost)}</span>
      </header>
      <ul>
        {purchases.map((purchase) => (
          <li key={purchase.offer.id}>
            <PurchaseRow purchase={purchase} />
          </li>
        ))}
      </ul>
      <div className={ui.actions}>
        {commands.map((command) => (
          <CopyCommand key={command} command={command} />
        ))}
      </div>
    </li>
  );
}

function PurchaseRow({ purchase: { item, offer, quantity, cost } }: { purchase: Purchase }) {
  return (
    <label className={styles.purchase}>
      <input
        type="checkbox"
        checked={false}
        onChange={() => {
          shoppingList.buy(item.id, {
            offerId: offer.id,
            owner: offer.owner,
            quantity,
            cost,
            at: Date.now(),
          });
        }}
      />
      <ItemSprite material={item.material} size={24} />
      <span>
        {formatNumber(quantity)} × {item.name}
        <span className={ui.muted}>
          {' '}
          à {formatMoney(offer.unitPrice)}
          {offer.source === 'auction' && ", à l'HDV"}
        </span>
      </span>
    </label>
  );
}
