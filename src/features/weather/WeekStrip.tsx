import { Link } from 'react-router';
import { ItemSprite } from '@/components/pixel/ItemIcon';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import type { Shortage } from '@/domain/trade';
import type { WeekForecast } from '@/domain/weather';
import { formatWeekday } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './WeekStrip.module.css';

const MAX_ITEMS = 5;

/** Les ruptures à venir, jour par jour, comme des prévisions à 7 jours. */
export function WeekStrip({ week: { empty, days } }: { week: WeekForecast }) {
  return (
    <section className={ui.section}>
      <header>
        <h2>Ruptures à 7 jours</h2>
        <p className={ui.muted}>
          Le jour où les shops seront vides si les ventes gardent leur rythme et que personne ne
          remplit.
        </p>
      </header>
      <ol className={styles.week}>
        {empty.length > 0 && <Day label="Déjà vides" shortages={empty} isAlarming />}
        {days.map(({ date, shortages }, index) => (
          <Day
            key={date.getTime()}
            label={index === 0 ? "Aujourd'hui" : formatWeekday(date)}
            shortages={shortages}
          />
        ))}
      </ol>
    </section>
  );
}

interface DayProps {
  label: string;
  shortages: readonly Shortage[];
  isAlarming?: boolean;
}

function Day({ label, shortages, isAlarming = false }: DayProps) {
  const isCalm = shortages.length === 0;
  return (
    <li className={`${styles.day} ${isAlarming ? styles.alarming : ''}`}>
      <h3>{label}</h3>
      <PixelIcon
        name={isAlarming ? 'warning' : isCalm ? 'sun' : 'cloud'}
        color={isAlarming ? 'var(--bad)' : isCalm ? '#f2c65a' : '#8fb4d0'}
        size={36}
      />
      {isCalm ? (
        <p className={ui.muted}>Rien à signaler</p>
      ) : (
        <ul>
          {shortages.slice(0, MAX_ITEMS).map(({ item }) => (
            <li key={item.id}>
              <Link to={`/objets/${item.id}`}>
                <ItemSprite material={item.material} size={24} />
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {shortages.length > MAX_ITEMS && (
        <p className={ui.muted}>et {shortages.length - MAX_ITEMS} de plus</p>
      )}
    </li>
  );
}
