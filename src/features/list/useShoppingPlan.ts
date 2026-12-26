import { useEffect, useMemo, useRef } from 'react';
import { useMarket } from '@/api/queries';
import { planShopping, type ShoppingPlan } from '@/domain/shoppingPlan';
import { formatNumber } from '@/lib/format';
import { notify } from '@/lib/notify';
import { useListPreferences, useShoppingList } from './shoppingListStore';

/** Le plan d'achat, recalculé à chaque relevé du marché et à chaque changement de la liste. */
export function useShoppingPlan(): ShoppingPlan | null {
  const entries = useShoppingList();
  const { strategy, budget } = useListPreferences();
  const { data, dataUpdatedAt } = useMarket();
  return useMemo(
    () =>
      data ? planShopping(entries, data.catalog, { strategy, budget, now: dataUpdatedAt }) : null,
    [data, dataUpdatedAt, entries, strategy, budget],
  );
}

/** Prévient quand un objet de la liste, introuvable jusque-là, revient en stock. */
export function useRestockNotifications(plan: ShoppingPlan | null) {
  const waiting = useRef(new Map<string, { needed: number; unavailable: number }>());
  useEffect(() => {
    if (!plan) return;
    const next = new Map<string, { needed: number; unavailable: number }>();
    for (const { entry, bought, unavailable } of plan.statuses) {
      const needed = entry.quantity - bought;
      const before = waiting.current.get(entry.itemId);
      next.set(entry.itemId, { needed, unavailable });
      // Le besoin doit être le même qu'avant : sinon c'est la liste qui a changé, pas le stock.
      if (before?.needed === needed && before.unavailable > 0 && unavailable === 0) {
        notify('De retour en stock', `${formatNumber(needed)} × ${entry.name}, prêt à acheter`);
      }
    }
    waiting.current = next;
  }, [plan]);
}
