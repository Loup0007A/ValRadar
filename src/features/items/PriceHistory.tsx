import { useMarketArchive } from '@/api/queries';
import { LineChart } from '@/components/charts/LineChart';
import { Notice } from '@/components/Notice';
import { priceSeries } from '@/domain/priceArchive';
import { formatCompactMoney, formatShortDate, formatTime } from '@/lib/format';
import ui from '@/styles/ui.module.css';

const MIN_POINTS = 3;

export function PriceHistory({ itemId }: { itemId: string }) {
  const { data } = useMarketArchive();
  if (!data) return null;
  const series = priceSeries(data, itemId);
  if (series.length === 0) return null;

  return (
    <section className={ui.section}>
      <h2>Évolution du prix conseillé</h2>
      {series.length < MIN_POINTS ? (
        <Notice>
          Le suivi de cet objet vient de commencer. La courbe apparaîtra après quelques relevés, à
          raison d'un toutes les 6 heures.
        </Notice>
      ) : (
        <div className={ui.panel}>
          <LineChart
            title="Évolution du prix conseillé"
            points={series.map(({ time, price }) => ({
              x: time,
              y: price,
              label: formatShortDate(time),
              detail: `${formatShortDate(time)} à ${formatTime(time)}`,
            }))}
            formatY={formatCompactMoney}
            xHeading="Date"
            yHeading="Prix conseillé"
          />
        </div>
      )}
    </section>
  );
}
