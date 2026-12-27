import { CopyCommand, findCommand } from '@/components/CopyCommand';
import type { Echo } from '@/domain/radar';
import { AddToList } from '@/features/items/AddToList';
import { formatMoney, formatNumber } from '@/lib/format';
import ui from '@/styles/ui.module.css';

/** De quoi agir tout de suite sur l'écho choisi. */
export function EchoActions({ echo: { item, offer, resale } }: { echo: Echo }) {
  return (
    <div className={`${ui.panel} ${ui.section}`}>
      {resale ? (
        <ol className={ui.section}>
          <li>
            1. Achète {formatNumber(resale.quantity)} à {resale.from.owner}, à{' '}
            {formatMoney(resale.from.unitPrice)} pièce
            <CopyCommand command={findCommand(resale.from)} />
          </li>
          <li>
            2. Revends-les à {resale.to.owner}, à {formatMoney(resale.to.unitPrice)} pièce
            <CopyCommand command={findCommand(resale.to)} />
          </li>
        </ol>
      ) : (
        offer && <CopyCommand command={findCommand(offer)} />
      )}
      <AddToList item={item} />
    </div>
  );
}
