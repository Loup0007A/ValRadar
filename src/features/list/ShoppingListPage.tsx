import { Link } from 'react-router';
import { CopyButton } from '@/components/CopyButton';
import { CopyLocation } from '@/components/CopyLocation';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { planShopping, type ListEntry, type ShoppingPlan } from '@/domain/shoppingPlan';
import { formatMoney, formatNumber } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { QuantityInput } from './QuantityInput';
import { SharedList } from './SharedList';
import { encodeList } from './shareList';
import styles from './ShoppingListPage.module.css';
import { shoppingList, useShoppingList } from './shoppingListStore';

export function ShoppingListPage() {
  usePageTitle('Liste de courses');
  const entries = useShoppingList();

  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Ma liste de courses</h1>
        <p className={ui.lead}>
          Chaque objet est pris dans les shops les moins chers. La liste reste dans ce navigateur.
        </p>
      </header>
      <SharedList />
      {entries.length === 0 ? (
        <Notice>
          <p>Ta liste est vide. Ouvre un objet et choisis une quantité pour l'ajouter.</p>
          <Link to="/objets" className={ui.button}>
            Chercher un objet
          </Link>
        </Notice>
      ) : (
        <>
          <Entries entries={entries} />
          <MarketView>{(catalog) => <Plan plan={planShopping(entries, catalog)} />}</MarketView>
        </>
      )}
    </div>
  );
}

function Entries({ entries }: { entries: readonly ListEntry[] }) {
  return (
    <section className={ui.section} aria-label="Objets de la liste">
      <ul className={ui.rows}>
        {entries.map(({ itemId, name, quantity }) => (
          <li key={itemId} className={styles.entry}>
            <Link to={`/objets/${itemId}`} className={styles.name}>
              {name}
            </Link>
            <QuantityInput
              key={quantity}
              label={`Quantité de ${name}`}
              quantity={quantity}
              onChange={(next) => {
                shoppingList.setQuantity(itemId, next);
              }}
            />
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
        ))}
      </ul>
      <div className={ui.actions}>
        <Link to="/carte?vue=tournee" className={ui.button}>
          Tracer ma tournée sur la carte
        </Link>
        <CopyButton
          text={`${window.location.origin}/liste?partage=${encodeURIComponent(encodeList(entries))}`}
          className={ui.buttonQuiet}
        >
          Copier le lien de la liste
        </CopyButton>
        <button
          type="button"
          className={ui.buttonQuiet}
          onClick={() => {
            shoppingList.replace([]);
          }}
        >
          Vider la liste
        </button>
      </div>
    </section>
  );
}

function Plan({ plan: { stops, missing, total } }: { plan: ShoppingPlan }) {
  return (
    <section className={ui.section}>
      <header className={styles.planHeader}>
        <h2>Budget à prévoir</h2>
        <strong className={`${styles.total} ${ui.number}`}>{formatMoney(total)}</strong>
      </header>
      {missing.length > 0 && (
        <Notice tone="warning">
          <p>Stock insuffisant dans les shops, non compté dans le budget :</p>
          <ul>
            {missing.map(({ entry, quantity }) => (
              <li key={entry.itemId}>
                {formatNumber(quantity)} × {entry.name}
              </li>
            ))}
          </ul>
        </Notice>
      )}
      {stops.length > 0 && (
        <ul className={ui.rows}>
          {stops.map((stop) => (
            <li key={stop.owner} className={styles.stop}>
              <div className={styles.stopHeader}>
                <h3>
                  <PlayerLink name={stop.owner} />
                </h3>
                <strong className={ui.number}>{formatMoney(stop.cost)}</strong>
              </div>
              <ul className={ui.section}>
                {stop.purchases.map(({ item, offer, quantity }) => (
                  <li key={offer.id} className={styles.purchase}>
                    <span>
                      {formatNumber(quantity)} × {item.name} à {formatMoney(offer.unitPrice)}
                    </span>
                    {offer.location && <CopyLocation location={offer.location} />}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
