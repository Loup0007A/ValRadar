import { useState } from 'react';
import type { Strategy } from '@/domain/shoppingPlan';
import ui from '@/styles/ui.module.css';
import styles from './ListSettings.module.css';
import { setListPreferences, useListPreferences } from './shoppingListStore';

const STRATEGIES: Record<Strategy, string> = {
  cheapest: 'Au moins cher',
  fewest: 'Chez le moins de vendeurs',
};

export function ListSettings() {
  const { strategy, budget } = useListPreferences();
  const [draft, setDraft] = useState(budget === null ? '' : String(budget));
  return (
    <div className={styles.settings}>
      <div className={ui.actions} role="group" aria-label="Façon d'acheter">
        {(Object.keys(STRATEGIES) as Strategy[]).map((key) => (
          <button
            key={key}
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={strategy === key}
            onClick={() => {
              setListPreferences({ strategy: key });
            }}
          >
            {STRATEGIES[key]}
          </button>
        ))}
      </div>
      <label className={styles.budget}>
        Budget maximum
        <input
          type="number"
          className={ui.input}
          min={0}
          step="any"
          placeholder="Sans limite"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            const value = Number(event.target.value);
            setListPreferences({ budget: value > 0 ? value : null });
          }}
        />
      </label>
    </div>
  );
}
