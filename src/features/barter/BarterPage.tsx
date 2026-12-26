import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { CopyButton } from '@/components/CopyButton';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { judgeTrade, weigh, type Load, type Pan, type Verdict } from '@/domain/barter';
import type { Catalog } from '@/domain/catalog';
import { parseList } from '@/domain/parseList';
import { decodeLoads, encodeLoads } from '@/features/list/shareList';
import { formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import styles from './BarterPage.module.css';
import { Scale } from './Scale';

export function BarterPage() {
  usePageTitle('Balance de troc');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Balance de troc</h1>
        <p className={ui.lead}>
          On te propose un échange ? Pose tout sur les plateaux avant d'accepter. En jeu, lance
          l'échange avec <code>/trade pseudo</code>.
        </p>
      </header>
      <MarketView>{(catalog) => <Barter catalog={catalog} />}</MarketView>
    </div>
  );
}

type Side = 'donne' | 'recois';
const MONEY_KEYS = { donne: 'argent-donne', recois: 'argent-recu' } as const;

/** L'échange vit dans l'adresse : on peut l'envoyer à l'autre joueur. */
function Barter({ catalog }: { catalog: Catalog }) {
  const [params, setParams] = useSearchParams();
  const loadsOf = (side: Side) => decodeLoads(params.get(side) ?? '', catalog);
  const moneyOf = (side: Side) => Math.max(0, Number(params.get(MONEY_KEYS[side])) || 0);
  const given = weigh(loadsOf('donne'), moneyOf('donne'), catalog);
  const received = weigh(loadsOf('recois'), moneyOf('recois'), catalog);
  const verdict = judgeTrade(given, received);

  const setParam = (key: string, value: string) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  const editor = (side: Side, title: string, pan: Pan) => (
    <PanEditor
      title={title}
      pan={pan}
      catalog={catalog}
      onLoads={(loads) => {
        setParam(side, encodeLoads(loads));
      }}
      onMoney={(money) => {
        setParam(MONEY_KEYS[side], money > 0 ? String(money) : '');
      }}
    />
  );

  return (
    <>
      <Scale given={given} received={received} tilt={verdict.tilt} />
      <Outcome verdict={verdict} given={given} received={received} />
      <div className={ui.columns}>
        {editor('donne', 'Tu donnes', given)}
        {editor('recois', 'Tu reçois', received)}
      </div>
    </>
  );
}

interface OutcomeProps {
  verdict: Verdict;
  given: Pan;
  received: Pan;
}

function Outcome({ verdict, given, received }: OutcomeProps) {
  const { gain, tilt, isFair, isUnsure, unpriced } = verdict;
  if (unpriced.length > 0) {
    return (
      <Notice>
        Impossible de trancher : pas de prix connu pour{' '}
        {[...new Set(unpriced.map(({ name }) => name))].join(', ')}. Le reste est compté ci-dessous.
      </Notice>
    );
  }
  if (given.total === 0 && received.total === 0) {
    return <Notice>Les plateaux sont vides. Ajoute ce que chacun met dans l'échange.</Notice>;
  }
  const isWinning = gain > 0;
  return (
    <section className={`${ui.panel} ${styles.outcome}`} role="status">
      <div>
        <h2 className={isFair ? ui.good : isWinning ? ui.good : ui.bad}>
          {isFair ? 'Échange équitable' : isWinning ? 'Tu y gagnes' : 'Tu y perds'}
        </h2>
        <p>
          {isFair
            ? `Moins de ${formatPercent(0.05)} d'écart entre les deux plateaux.`
            : `${formatMoney(Math.round(Math.abs(gain)))} d'écart, soit ${formatPercent(Math.abs(tilt))}. Pour équilibrer, ${isWinning ? 'ajoute' : 'demande'} cette somme.`}
        </p>
        {isUnsure && (
          <p className={ui.muted}>Prudence : au moins un prix repose sur peu de données.</p>
        )}
      </div>
      <CopyButton text={describeTrade(given, received)} className={ui.buttonQuiet}>
        Copier la proposition
      </CopyButton>
    </section>
  );
}

function describeTrade(given: Pan, received: Pan): string {
  const describe = ({ loads, money }: Pan) =>
    [
      ...loads.map(({ item, quantity }) => `${formatNumber(quantity)} ${item.name}`),
      ...(money > 0 ? [formatMoney(money)] : []),
    ].join(' + ') || 'rien';
  return `J'échange ${describe(given)} contre ${describe(received)}`;
}

interface PanEditorProps {
  title: string;
  pan: Pan;
  catalog: Catalog;
  onLoads: (loads: Load[]) => void;
  onMoney: (money: number) => void;
}

function PanEditor({ title, pan, catalog, onLoads, onMoney }: PanEditorProps) {
  const [text, setText] = useState('');
  const [money, setMoney] = useState(pan.money > 0 ? String(pan.money) : '');
  const lines = parseList(text, catalog.items);
  const loads = pan.loads.map(({ item, quantity }): Load => ({ itemId: item.id, quantity }));

  const add = () => {
    const next = new Map(loads.map(({ itemId, quantity }) => [itemId, quantity]));
    for (const { item, quantity } of lines) {
      if (item) next.set(item.id, (next.get(item.id) ?? 0) + quantity);
    }
    onLoads([...next].map(([itemId, quantity]) => ({ itemId, quantity })));
    setText('');
  };

  return (
    <section className={`${ui.panel} ${ui.section}`}>
      <div className={ui.titleRow}>
        <h2>{title}</h2>
        <span className={ui.price}>{formatMoney(Math.round(pan.total))}</span>
      </div>
      <form
        className={styles.add}
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          className={ui.input}
          aria-label={`${title} : objet à ajouter`}
          placeholder="3 spawners zombie"
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
        <button
          type="submit"
          className={ui.button}
          disabled={!lines.some(({ item }) => item !== null)}
        >
          Poser
        </button>
      </form>
      {lines.length > 0 && (
        <p className={ui.muted}>
          {lines
            .map(({ item, quantity, text: line }) =>
              item ? `${formatNumber(quantity)} × ${item.name}` : `« ${line} » inconnu`,
            )
            .join(', ')}
        </p>
      )}
      {pan.loads.length > 0 && (
        <ul className={styles.loads}>
          {pan.loads.map(({ item, quantity, value }) => (
            <li key={item.id}>
              <ItemSprite material={item.material} size={24} />
              <span>
                {formatNumber(quantity)} × {item.name}
              </span>
              <span className={ui.muted}>
                {value === null ? 'prix inconnu' : formatMoney(Math.round(value))}
              </span>
              <button
                type="button"
                aria-label={`Retirer ${item.name}`}
                onClick={() => {
                  onLoads(loads.filter(({ itemId }) => itemId !== item.id));
                }}
              >
                <PixelIcon name="cross" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className={ui.field}>
        Argent en plus
        <input
          type="number"
          className={ui.input}
          min={0}
          step="any"
          placeholder="0"
          value={money}
          onChange={(event) => {
            setMoney(event.target.value);
            onMoney(Number(event.target.value) || 0);
          }}
        />
      </label>
    </section>
  );
}
