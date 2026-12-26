import { useSearchParams } from 'react-router';
import { useMarket } from '@/api/queries';
import { Notice } from '@/components/Notice';
import { formatNumber, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { decodeList } from './shareList';
import { shoppingList } from './shoppingListStore';

/** Propose la liste reçue par lien, sans toucher à celle du visiteur avant son accord. */
export function SharedList() {
  const [params, setParams] = useSearchParams();
  const { data } = useMarket();
  const shared = params.get('partage');
  if (!shared || !data) return null;

  const entries = decodeList(shared, data.catalog);
  const dismiss = () => {
    setParams({}, { replace: true });
  };
  return (
    <Notice role="status">
      {entries.length > 0 ? (
        <>
          <p>On t'a partagé une liste de {plural(entries.length, 'objet')} :</p>
          <ul>
            {entries.map(({ itemId, name, quantity }) => (
              <li key={itemId}>
                {formatNumber(quantity)} × {name}
              </li>
            ))}
          </ul>
          <div className={ui.actions}>
            <button
              type="button"
              className={ui.button}
              onClick={() => {
                shoppingList.replace(entries);
                dismiss();
              }}
            >
              Remplacer ma liste
            </button>
            <button type="button" className={ui.buttonQuiet} onClick={dismiss}>
              Ignorer
            </button>
          </div>
        </>
      ) : (
        <p>La liste partagée ne contient plus aucun objet en vente.</p>
      )}
    </Notice>
  );
}
