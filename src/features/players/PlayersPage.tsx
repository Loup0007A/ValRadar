import { useActivityArchive } from '@/api/queries';
import type { ActivityArchive } from '@/api/archive';
import { BarList } from '@/components/charts/BarList';
import { LineChart } from '@/components/charts/LineChart';
import { Notice } from '@/components/Notice';
import { StatRow } from '@/components/StatRow';
import { DuelForm } from '@/features/duel/DuelForm';
import { formatDate, formatNumber, formatPercent, formatShortDate, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { CohortTable } from './CohortTable';

const MIN_DAILY_POINTS = 3;

export function PlayersPage() {
  usePageTitle('Joueurs');
  const { data, isPending } = useActivityArchive();
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Joueurs</h1>
        <p className={ui.lead}>
          Combien de nouveaux restent sur Valane, et depuis quand les autres sont partis.
        </p>
      </header>
      {data ? (
        <Activity activity={data} />
      ) : (
        <Notice role="status">
          {isPending
            ? "Lecture des statistiques d'activité…"
            : "Les statistiques d'activité ne sont pas disponibles pour l'instant. Reviens un peu plus tard."}
        </Notice>
      )}
      <section className={ui.section}>
        <header>
          <h2>Comparer deux joueurs</h2>
          <p className={ui.muted}>Argent, niveau, temps de jeu et guilde côte à côte.</p>
        </header>
        <DuelForm />
      </section>
    </div>
  );
}

function Activity({ activity }: { activity: ActivityArchive }) {
  const { retention, lastSeen, knownPlayers, daily } = activity;
  const measured = retention.filter(({ total }) => total > 0);
  const recentlySeen = (lastSeen[0]?.count ?? 0) + (lastSeen[1]?.count ?? 0);
  return (
    <>
      <StatRow
        stats={[
          ...measured
            .filter(({ day }) => day === 1 || day === 7 || day === 30)
            .map(({ day, count, total }) => ({
              label: `Encore là après ${plural(day, 'jour')}`,
              value: formatPercent(count / total),
              detail: `${formatNumber(count)} nouveaux sur ${formatNumber(total)}`,
            })),
          {
            label: 'Vus cette semaine',
            value: formatNumber(recentlySeen),
            detail: `sur ${formatNumber(knownPlayers)} joueurs connus`,
          },
        ]}
      />
      <Notice>
        <p>
          L'API ne donne pas la liste de tous les joueurs. Ces chiffres portent sur ceux qu'elle
          cite dans les classements, les guildes et les shops : ils sont plus actifs que la moyenne,
          donc la vraie rétention est sans doute plus basse.
        </p>
        <p className={ui.muted}>
          Calculé le {formatDate(activity.updatedAt)}, sans enregistrer aucun pseudo.
        </p>
      </Notice>
      <div className={ui.columns}>
        <section className={ui.section}>
          <header>
            <h2>Rétention des nouveaux</h2>
            <p className={ui.muted}>
              Part encore revenue ce nombre de jours après l'arrivée, ou plus tard.
            </p>
          </header>
          <div className={ui.panel}>
            <LineChart
              title="Rétention des nouveaux joueurs"
              points={[
                { x: 0, y: 1, label: 'Arrivée' },
                ...measured.map(({ day, count, total }) => ({
                  x: day,
                  y: count / total,
                  label: `${day} j`,
                  detail: `${plural(day, 'jour')} après, ${formatNumber(count)} sur ${formatNumber(total)}`,
                })),
              ]}
              formatY={formatPercent}
              range={[0, 1]}
              xHeading="Délai"
              yHeading="Encore là"
            />
          </div>
        </section>
        <section className={ui.section}>
          <header>
            <h2>Dernière venue</h2>
            <p className={ui.muted}>Tous les joueurs connus, anciens compris.</p>
          </header>
          <div className={ui.panel}>
            <BarList
              bars={lastSeen.map(({ label, count }) => ({
                key: label,
                label,
                value: count,
                text: formatNumber(count),
              }))}
            />
          </div>
        </section>
      </div>
      {activity.cohorts.length > 0 && (
        <section className={ui.section}>
          <header>
            <h2>Rétention par semaine d'arrivée</h2>
            <p className={ui.muted}>
              Compare les arrivées entre elles. Une case vide est encore trop récente.
            </p>
          </header>
          <div className={ui.panel}>
            <CohortTable activity={activity} />
          </div>
        </section>
      )}
      {daily.length >= MIN_DAILY_POINTS && (
        <section className={ui.section}>
          <h2>Joueurs actifs par jour</h2>
          <div className={ui.panel}>
            <LineChart
              title="Joueurs connus actifs par jour"
              points={daily.map(({ date, active }) => ({
                x: Date.parse(date),
                y: active,
                label: formatShortDate(date),
              }))}
              formatY={formatNumber}
              xHeading="Date"
              yHeading="Joueurs actifs"
            />
          </div>
        </section>
      )}
    </>
  );
}
