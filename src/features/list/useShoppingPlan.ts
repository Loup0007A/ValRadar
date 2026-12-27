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

interface Waiting {
  needed: number;
  maxPrice: number | null;
  missing: number;
}

/** Prévient quand un objet introuvable ou trop cher jusque-là devient achetable. */
export function useRestockNotifications(plan: ShoppingPlan | null) {
  const waiting = useRef(new Map<string, Waiting>());
  useEffect(() => {
    if (!plan) return;
    const next = new Map<string, Waiting>();
    for (const { entry, bought, unavailable, tooExpensive } of plan.statuses) {
      const needed = entry.quantity - bought;
      const before = waiting.current.get(entry.itemId);
      const { maxPrice } = entry;
      const missing = unavailable + tooExpensive;
      next.set(entry.itemId, { needed, maxPrice, missing });
      // La demande doit être la même qu'avant : sinon c'est la liste qui a changé, pas le marché.
      const isSameNeed = before?.needed === needed && before.maxPrice === maxPrice;
      if (isSameNeed && before.missing > 0 && missing === 0) {
        notify('Prêt à acheter', `${formatNumber(needed)} × ${entry.name}`);
      }
    }
    waiting.current = next;
  }, [plan]);
}
