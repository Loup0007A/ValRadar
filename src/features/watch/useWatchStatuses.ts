import { useEffect, useMemo, useRef } from 'react';
import { useMarket } from '@/api/queries';
import { checkWatches, type WatchStatus } from '@/domain/watch';
import { formatMoney } from '@/lib/format';
import { notify } from '@/lib/notify';
import { useWatchlist } from './watchStore';

export function useWatchStatuses(): WatchStatus[] {
  const entries = useWatchlist();
  const { data } = useMarket();
  return useMemo(() => (data ? checkWatches(entries, data.catalog) : []), [entries, data]);
}

/** Prévient une seule fois par alerte atteinte, tant que le site reste ouvert. */
export function useWatchNotifications(statuses: readonly WatchStatus[]) {
  const notified = useRef(new Set<string>());
  useEffect(() => {
    for (const { entry, cheapest, isTriggered } of statuses) {
      if (!isTriggered || cheapest === null) {
        notified.current.delete(entry.itemId);
      } else if (!notified.current.has(entry.itemId)) {
        notified.current.add(entry.itemId);
        notify('Alerte de prix', `${entry.name} à ${formatMoney(cheapest)}`);
      }
    }
  }, [statuses]);
}
