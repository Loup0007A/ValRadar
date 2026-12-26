import { useMemo, useState } from 'react';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import { MarketView } from '@/components/MarketView';
import { StatRow } from '@/components/StatRow';
import { searchItems, type Catalog } from '@/domain/catalog';
import { forecastSlot, recommendStock, type SlotForecast } from '@/domain/chest';
import type { Item } from '@/domain/types';
import { formatCompactMoney, formatMoney, formatNumber, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import styles from './ChestPage.module.css';
import { chest, SLOT_COUNT, useChest } from './chestStore';

const PICKER_COUNT = 12;
const AUTO_FILL_COUNT = 9;

export function ChestPage() {
  usePageTitle('Shop virtuel');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Shop virtuel</h1>
        <p className={ui.lead}>
          Remplis le coffre avec ce que tu voudrais vendre, fixe tes prix et vois ce que ça
          rapporterait. Rien n'est mis en vente pour de vrai.
        </p>
      </header>
      <MarketView>{(catalog) => <Chest catalog={catalog} />}</MarketView>
    </div>
  );
}

interface FilledSlot {
  index: number;
  item: Item;
  price: number;
  forecast: SlotForecast;
}

function Chest({ catalog }: { catalog: Catalog }) {
  const slots = useChest();
  const [current, setCurrent] = useState(0);
  const filled = slots.flatMap((slot, index): FilledSlot[] => {
    const item = slot && catalog.byId.get(slot.itemId);
    return item
      ? [{ index, item, price: slot.price, forecast: forecastSlot(item, slot.price) }]
      : [];
  });
  const bySlot = new Map(filled.map((slot) => [slot.index, slot]));
  const income = filled.reduce((sum, { forecast }) => sum + forecast.income, 0);
  const best = filled.toSorted((a, b) => b.forecast.income - a.forecast.income)[0];
  const selected = bySlot.get(current);

  return (
    <>
      <StatRow
        stats={[
          {
            label: 'Revenu estimé',
            value: formatCompactMoney(income),
            detail: 'par semaine, stock toujours plein',
          },
          { label: 'Soit', value: formatCompactMoney(income / 7), detail: 'par jour' },
          {
            label: 'Meilleure case',
            value:
              best && best.forecast.income > 0 ? formatCompactMoney(best.forecast.income) : '0 $',
            detail: best && best.forecast.income > 0 ? best.item.name : 'aucune pour le moment',
          },
        ]}
      />
      <div className={styles.layout}>
        <section className={ui.section} aria-label="Coffre">
          <div>
            <div className={styles.lid} aria-hidden />
            <div className={styles.chest}>
              {Array.from({ length: SLOT_COUNT }, (_, index) => {
                const slot = bySlot.get(index);
                return (
                  <button
                    key={index}
                    type="button"
                    className={styles.slot}
                    aria-pressed={index === current}
                    aria-label={
                      slot
                        ? `Case ${index + 1} : ${slot.item.name}, ${formatMoney(slot.price)}`
                        : `Case ${index + 1}, vide`
                    }
                    title={slot?.item.name}
                    onClick={() => {
                      setCurrent(index);
                    }}
                  >
                    {slot && (
                      <>
                        <ItemSprite material={slot.item.material} size={36} />
                        <span className={slot.forecast.income > 0 ? ui.good : ui.bad}>
                          {slot.forecast.income > 0
                            ? formatCompactMoney(slot.forecast.income)
                            : '0 $'}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className={ui.actions}>
            <button
              type="button"
              className={ui.button}
              onClick={() => {
                chest.fill(
                  recommendStock(catalog.items, AUTO_FILL_COUNT).map(({ item, price }) => ({
                    itemId: item.id,
                    price,
                  })),
                );
                setCurrent(0);
              }}
            >
              Remplir avec le plus rentable
            </button>
            <button
              type="button"
              className={ui.buttonQuiet}
              disabled={filled.length === 0}
              onClick={() => {
                chest.fill([]);
              }}
            >
              Vider
            </button>
          </div>
          <p className={ui.muted}>
            Estimation d'après les ventes des 7 derniers jours. Elle suppose que les acheteurs se
            partagent entre toi et les vendeurs qui ne sont pas plus chers.
          </p>
        </section>
        <div className={ui.panel}>
          {selected ? (
            <SlotEditor key={`${selected.index}-${selected.item.id}`} slot={selected} />
          ) : (
            <Picker
              key={current}
              catalog={catalog}
              used={new Set(filled.map(({ item }) => item.id))}
              onPick={(item, price) => {
                chest.put(current, { itemId: item.id, price });
              }}
            />
          )}
        </div>
      </div>
    </>
  );
}

function SlotEditor({ slot: { index, item, price, forecast } }: { slot: FilledSlot }) {
  const [draft, setDraft] = useState(String(price));
  const usual = item.history?.median ?? item.estimate?.price;
  return (
    <section className={ui.section} aria-label="Case choisie">
      <h2>{item.name}</h2>
      <label className={ui.field}>
        Ton prix à l'unité
        <input
          type="number"
          className={ui.input}
          min={0}
          step="any"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            const next = Number(event.target.value);
            if (next > 0) chest.put(index, { itemId: item.id, price: next });
          }}
        />
      </label>
      {usual !== undefined && (
        <input
          type="range"
          className={ui.slider}
          aria-label="Ajuster le prix"
          aria-valuetext={formatMoney(price)}
          min={20}
          max={200}
          value={Math.round((price / usual) * 100)}
          onChange={(event) => {
            const next = Number(((usual * Number(event.target.value)) / 100).toPrecision(3));
            setDraft(String(next));
            chest.put(index, { itemId: item.id, price: next });
          }}
        />
      )}
      <ul role="status">
        <li>
          <strong className={ui.price}>{formatCompactMoney(forecast.income)}</strong> par semaine
        </li>
        <li>{plural(Math.round(forecast.units), 'vente estimée', 'ventes estimées')}</li>
        <li>
          {forecast.rivals === 0
            ? 'Personne ne vend moins cher ou au même prix.'
            : `${plural(forecast.rivals, 'vendeur aussi peu cher ou moins', 'vendeurs aussi peu chers ou moins')}.`}
        </li>
        {usual !== undefined && <li className={ui.muted}>Prix habituel : {formatMoney(usual)}</li>}
      </ul>
      <button
        type="button"
        className={ui.buttonQuiet}
        onClick={() => {
          chest.put(index, null);
        }}
      >
        Vider cette case
      </button>
    </section>
  );
}

interface PickerProps {
  catalog: Catalog;
  used: ReadonlySet<string>;
  onPick: (item: Item, price: number) => void;
}

function Picker({ catalog, used, onPick }: PickerProps) {
  const [query, setQuery] = useState('');
  const ranked = useMemo(() => recommendStock(catalog.items, catalog.items.length), [catalog]);
  const matches = new Set(searchItems(catalog.items, query));
  const choices = ranked
    .filter(({ item }) => matches.has(item) && !used.has(item.id))
    .slice(0, PICKER_COUNT);
  return (
    <section className={ui.section} aria-label="Choisir un objet">
      <h2>Que mettre ici ?</h2>
      <input
        type="search"
        className={ui.input}
        aria-label="Chercher un objet à vendre"
        placeholder="Objet"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
      />
      {choices.length > 0 ? (
        <ul className={styles.choices}>
          {choices.map(({ item, price, income }) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(item, price);
                }}
              >
                <ItemSprite material={item.material} size={24} />
                <span>{item.name}</span>
                <span className={ui.muted}>{formatCompactMoney(income)} / sem.</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={ui.muted}>
          Rien ici : seuls les objets vendus au moins 3 fois cette semaine peuvent être estimés.
        </p>
      )}
      <p className={ui.muted}>
        {plural(ranked.length, 'objet estimable', 'objets estimables')} en ce moment, sur{' '}
        {formatNumber(catalog.items.length)}.
      </p>
    </section>
  );
}
