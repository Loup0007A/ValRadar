import { useState } from 'react';
import { CopyButton } from '@/components/CopyButton';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import type { Catalog } from '@/domain/catalog';
import type { ShoppingPlan } from '@/domain/shoppingPlan';
import { askForNotifications, notificationState } from '@/lib/notify';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { EntryList } from './EntryList';
import { ListComposer } from './ListComposer';
import { ListSettings } from './ListSettings';
import { PlanView } from './PlanView';
import { SharedList } from './SharedList';
import { encodeLoads } from './shareList';
import { shoppingList } from './shoppingListStore';
import { useShoppingPlan } from './useShoppingPlan';

export function ShoppingListPage() {
  usePageTitle('Liste de courses');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Liste de courses</h1>
        <p className={ui.lead}>
          Écris ce qu'il te faut, ValRadar s'occupe du reste : trouver les vendeurs, suivre les prix
          et les stocks, et refaire le plan dès que quelque chose change.
        </p>
      </header>
      <SharedList />
      <MarketView>{(catalog) => <Planner catalog={catalog} />}</MarketView>
    </div>
  );
}

function Planner({ catalog }: { catalog: Catalog }) {
  const plan = useShoppingPlan();
  return (
    <>
      <ListComposer catalog={catalog} />
      {plan && plan.statuses.length > 0 && (
        <>
          <ListSettings />
          <PlanView plan={plan} />
          <EntryList statuses={plan.statuses} />
          <ListActions plan={plan} />
        </>
      )}
    </>
  );
}

function ListActions({ plan: { statuses } }: { plan: ShoppingPlan }) {
  const [state, setState] = useState(notificationState);
  const isWaiting = statuses.some(
    ({ unavailable, tooExpensive }) => unavailable + tooExpensive > 0,
  );
  const code = encodeLoads(statuses.map(({ entry }) => entry));
  return (
    <section className={ui.section} aria-label="Actions">
      {isWaiting && state === 'askable' && (
        <Notice>
          <p>
            Des objets manquent ou sont trop chers. Laisse ValRadar ouvert dans un onglet et je te
            préviens quand tu peux les acheter.
          </p>
          <button
            type="button"
            className={ui.button}
            onClick={() => {
              void askForNotifications().then(() => {
                setState(notificationState());
              });
            }}
          >
            Activer les notifications
          </button>
        </Notice>
      )}
      <div className={ui.actions}>
        <CopyButton
          text={`${window.location.origin}/liste?partage=${encodeURIComponent(code)}`}
          className={ui.buttonQuiet}
        >
          Copier le lien de la liste
        </CopyButton>
        <button
          type="button"
          className={ui.buttonQuiet}
          onClick={() => {
            shoppingList.replace(
              statuses
                .filter(({ entry, bought }) => bought < entry.quantity)
                .map(({ entry }) => entry),
            );
          }}
        >
          Retirer ce qui est acheté
        </button>
        <button
          type="button"
          className={ui.buttonQuiet}
          onClick={() => {
            shoppingList.replace([]);
          }}
        >
          Tout vider
        </button>
      </div>
    </section>
  );
}
