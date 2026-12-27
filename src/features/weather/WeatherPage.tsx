import { Link } from 'react-router';
import { MarketView } from '@/components/MarketView';
import type { Catalog } from '@/domain/catalog';
import {
  adviseDay,
  forecastMarket,
  forecastWeek,
  marketTension,
  type Forecast,
  type Sky,
} from '@/domain/weather';
import { formatChange, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { AdviceList } from './AdviceList';
import { Barometer } from './Barometer';
import { SkyScene } from './SkyScene';
import styles from './WeatherPage.module.css';
import { WeekStrip } from './WeekStrip';

const SKIES: Record<Sky, { name: string; advice: string }> = {
  soleil: { name: 'Grand soleil', advice: 'Du choix et des prix calmes : achète.' },
  eclaircies: { name: 'Éclaircies', advice: "Rien ne presse, compare avant d'acheter." },
  pluie: { name: 'Pluie', advice: 'Des stocks fondent : achète vite ou prépare tes ventes.' },
  orage: { name: 'Orage', advice: 'Pénurie ou prix qui flambent : le moment de vendre.' },
  brouillard: { name: 'Brouillard', advice: 'Aucune vente cette semaine, rien à prévoir.' },
};

/** Orages d'abord : ce sont eux qui demandent d'agir. */
const ORDER: Sky[] = ['orage', 'pluie', 'eclaircies', 'soleil', 'brouillard'];
const SCARCE_COUNT = 3;

export function WeatherPage() {
  usePageTitle('Météo du marché');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Météo du marché</h1>
        <p className={ui.lead}>
          Beau temps, on achète tranquille. Orage, c'est aux vendeurs de jouer. Calculée d'après les
          stocks restants et les prix des dernières 24 h.
        </p>
      </header>
      <MarketView>{(catalog) => <Bulletin catalog={catalog} />}</MarketView>
    </div>
  );
}

function Bulletin({ catalog }: { catalog: Catalog }) {
  const forecasts = forecastMarket(catalog.items).sort(
    (a, b) => ORDER.indexOf(a.sky) - ORDER.indexOf(b.sky) || b.tension - a.tension,
  );
  return (
    <>
      <Barometer tension={marketTension(forecasts)} />
      <AdviceList advice={adviseDay(catalog.items)} />
      <WeekStrip week={forecastWeek(catalog.items, new Date())} />
      <section className={ui.section}>
        <h2>Par catégorie</h2>
        <ul className={styles.cards}>
          {forecasts.map((forecast) => (
            <ForecastCard key={forecast.category} forecast={forecast} />
          ))}
        </ul>
      </section>
    </>
  );
}

function ForecastCard({ forecast }: { forecast: Forecast }) {
  const { category, sky, change, scarce, tradedCount } = forecast;
  const { name, advice } = SKIES[sky];
  return (
    <li className={styles.card}>
      <SkyScene sky={sky} category={category} />
      <div className={styles.text}>
        <div className={ui.titleRow}>
          <h3>{category}</h3>
          <span className={ui.muted}>{name}</span>
        </div>
        <p>{advice}</p>
        <p className={ui.muted}>
          {plural(tradedCount, 'objet vendu', 'objets vendus')}
          {change !== null &&
            (Math.abs(change) < 0.01 ? ', prix stables' : `, prix ${formatChange(change)} en 24 h`)}
        </p>
        {scarce.length > 0 && (
          <p>
            Bientôt en rupture :{' '}
            {scarce.slice(0, SCARCE_COUNT).map((item, index) => (
              <span key={item.id}>
                {index > 0 && ', '}
                <Link to={`/objets/${item.id}`}>{item.name}</Link>
              </span>
            ))}
            {scarce.length > SCARCE_COUNT && ` et ${scarce.length - SCARCE_COUNT} de plus`}
          </p>
        )}
        <Link to={`/objets?${new URLSearchParams({ categorie: category }).toString()}`}>
          Voir la catégorie
        </Link>
      </div>
    </li>
  );
}
