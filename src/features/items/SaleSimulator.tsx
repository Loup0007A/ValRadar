import { useState } from 'react';
import { simulateSale, suggestSalePrice, type SaleSimulation } from '@/domain/simulateSale';
import type { Item } from '@/domain/types';
import { formatGap, formatMoney, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './SaleSimulator.module.css';

export function SaleSimulator({ item }: { item: Item }) {
  const [price, setPrice] = useState(() => String(suggestSalePrice(item) ?? ''));
  const [quantity, setQuantity] = useState('64');
  const [priceValue, quantityValue] = [Number(price), Number(quantity)];
  const isReady = priceValue > 0 && quantityValue > 0;

  return (
    <div className={ui.section}>
      <div className={styles.fields}>
        <NumberField label="Prix à l'unité" value={price} onChange={setPrice} />
        <NumberField label="Quantité" value={quantity} onChange={setQuantity} />
      </div>
      {isReady && <Outcome simulation={simulateSale(item, priceValue, quantityValue)} />}
    </div>
  );
}

function Outcome({ simulation }: { simulation: SaleSimulation }) {
  const { rank, competitors, revenue, gap, days } = simulation;
  return (
    <div role="status">
      <p>
        Tu gagnes <strong className={ui.price}>{formatMoney(revenue)}</strong>
      </p>
      <ul className={styles.outcome}>
        <li>
          {competitors === 0
            ? 'Tu serais le seul vendeur en stock.'
            : rank === 1
              ? 'Tu serais le moins cher.'
              : `Tu serais ${rank}e sur ${competitors + 1} vendeurs.`}
        </li>
        {gap !== null && (
          <li>
            {Math.abs(gap) < 0.02
              ? 'Pile au prix conseillé.'
              : `${formatGap(gap)} du prix conseillé.`}
          </li>
        )}
        <li>
          {days === null
            ? "Aucune vente récente : impossible d'estimer le délai."
            : days < 1
              ? "Vendu en moins d'un jour, au rythme actuel du serveur."
              : `Vendu en ${plural(Math.ceil(days), 'jour')} environ, au rythme actuel du serveur.`}
        </li>
      </ul>
    </div>
  );
}

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function NumberField({ label, value, onChange }: NumberFieldProps) {
  return (
    <label className={ui.field}>
      {label}
      <input
        type="number"
        className={ui.input}
        min={0}
        step="any"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </label>
  );
}
