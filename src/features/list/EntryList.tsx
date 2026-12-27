import { Link } from 'react-router';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import type { EntryStatus } from '@/domain/shoppingPlan';
import { formatMoney, formatNumber, formatPercent } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './EntryList.module.css';
import { MaxPriceInput } from './MaxPriceInput';
import { QuantityInput } from './QuantityInput';
import { shoppingList } from './shoppingListStore';

/** Les objets demandés, avec ce que ValRadar en pense. */
export function EntryList({ statuses }: { statuses: readonly EntryStatus[] }) {
  return (
    <section className={ui.section}>
      <h2>Ma liste</h2>
      <ul className={ui.rows}>
        {statuses.map((status) => (
          <Entry key={status.entry.itemId} status={status} />
        ))}
      </ul>
    </section>
  );
}

function Entry({ status }: { status: EntryStatus }) {
  const { entry, item, bought } = status;
  const { itemId, name, quantity, maxPrice, receipts } = entry;
  const verdict = judge(status);
  return (
    <li className={styles.entry}>
      {item ? (
        <ItemSprite material={item.material} size={36} />
      ) : (
        <PixelIcon name="sign" size={36} />
      )}
      <div>
        <Link to={`/objets/${itemId}`} className={styles.name}>
          {name}
        </Link>
        <p className={`${ui.muted} ${verdict.tone ?? ''}`}>{verdict.text}</p>
        {receipts.length > 0 && (
          <details className={styles.receipts}>
            <summary>
              {formatNumber(bought)} sur {formatNumber(quantity)} achetés
            </summary>
            <ul>
              {receipts.map((receipt) => (
                <li key={`${receipt.offerId}-${receipt.at}`}>
                  {formatNumber(receipt.quantity)} à {receipt.owner} pour{' '}
                  {formatMoney(receipt.cost)}{' '}
                  <button
                    type="button"
                    className={ui.linkButton}
                    onClick={() => {
                      shoppingList.cancelPurchase(itemId, receipt);
                    }}
                  >
                    Annuler
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className={styles.settings}>
        <div className={ui.field}>
          <span aria-hidden>Quantité</span>
          <QuantityInput
            key={quantity}
            label={`Quantité de ${name}`}
            quantity={quantity}
            onChange={(next) => {
              shoppingList.setQuantity(itemId, next);
            }}
          />
        </div>
        <div className={ui.field}>
          <span aria-hidden>Prix maximum</span>
          <MaxPriceInput
            label={`Prix maximum de ${name}`}
            maxPrice={maxPrice}
            onChange={(next) => {
              shoppingList.setMaxPrice(itemId, next);
            }}
          />
        </div>
      </div>
      <button
        type="button"
        className={styles.remove}
        aria-label={`Retirer ${name}`}
        onClick={() => {
          shoppingList.remove(itemId);
        }}
      >
        <PixelIcon name="trash" />
      </button>
    </li>
  );
}

const GOOD_GAP = -0.1;
const BAD_GAP = 0.3;

function judge(status: EntryStatus): { text: string; tone?: string | undefined } {
  const { entry, bought, planned, unavailable, tooExpensive, lowestPrice, overBudget, gap } =
    status;
  if (bought >= entry.quantity) return { text: 'Acheté', tone: ui.good };
  if (planned === 0 && overBudget > 0) return { text: 'Hors budget', tone: ui.bad };
  if (planned === 0 && tooExpensive > 0 && lowestPrice !== null) {
    return {
      text: `Trop cher : ${formatMoney(lowestPrice)} au mieux, je guette la baisse`,
      tone: ui.bad,
    };
  }
  if (planned === 0) return { text: 'En rupture : je te préviens dès son retour', tone: ui.bad };
  const missing = [
    unavailable > 0 && `il en manque ${formatNumber(unavailable)} en stock`,
    tooExpensive > 0 && `${formatNumber(tooExpensive)} au-dessus de ton prix`,
    overBudget > 0 && `${formatNumber(overBudget)} hors budget`,
  ].filter((part) => part !== false);
  if (missing.length > 0) {
    return { text: `${formatNumber(planned)} trouvés, ${missing.join(', ')}` };
  }
  if (gap !== null && gap <= GOOD_GAP) {
    return { text: `Bon moment : ${formatPercent(-gap)} sous le prix conseillé`, tone: ui.good };
  }
  if (gap !== null && gap >= BAD_GAP) {
    return {
      text: `Cher en ce moment : ${formatPercent(gap)} au-dessus du conseillé`,
      tone: ui.bad,
    };
  }
  return { text: 'Tout est en stock' };
}
