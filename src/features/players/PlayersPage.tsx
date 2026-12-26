import { useActivityArchive, useBoardsArchive } from '@/api/queries';
import type { ActivityArchive } from '@/api/archive';
import { BarList } from '@/components/charts/BarList';
import { LineChart } from '@/components/charts/LineChart';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { StatRow } from '@/components/StatRow';
import { describeWealth, mostVersatile } from '@/domain/boards';
import { DuelForm } from '@/features/duel/DuelForm';
import { GuildList } from '@/features/guilds/GuildList';
import { PlayerSearch } from '@/features/profile/PlayerSearch';
import {
  formatCompactMoney,
  formatDate,
  formatNumber,
  formatPercent,
  formatPlaytime,
  formatShortDate,
  plural,
} from '@/lib/format';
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
          Ouvre le profil de n'importe quel joueur, ou regarde combien de nouveaux restent sur
          Valane.
        </p>
      </header>
      <PlayerSearch />
      {data ? (
        <Activity activity={data} />
      ) : (
        <Notice role="status">
          {isPending
            ? "Lecture des statistiques d'activité…"
            : "Les statistiques d'activité ne sont pas disponibles pour l'instant. Reviens un peu plus tard."}
        </Notice>
      )}
      <Elite />
      <section className={ui.section}>
        <h2>Guildes</h2>
        <GuildList />
      </section>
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
          Ni l'API ni valane.fr ne donnent la liste de tous les joueurs. Ces chiffres portent sur
          ceux qui apparaissent dans les classements, les guildes et les shops : ils sont plus
          actifs que la moyenne, donc la vraie rétention est sans doute plus basse.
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
        <BucketSection
          title="Dernière venue"
          description="Tous les joueurs connus, anciens compris."
          buckets={lastSeen}
        />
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
      <div className={ui.columns}>
        <BucketSection
          title="Temps de jeu"
          description={
            activity.medianPlaytimeHours === null
              ? ''
              : `La moitié des joueurs connus dépasse ${formatPlaytime(activity.medianPlaytimeHours * 3600)}.`
          }
          buckets={activity.playtime}
        />
        <BucketSection
          title="Anciens ou nouveaux ?"
          description="Année d'arrivée des joueurs vus ces 7 derniers jours."
          buckets={activity.activeByYear}
        />
      </div>
      <section className={ui.section}>
        <header>
          <h2>Heures de départ</h2>
          <p className={ui.muted}>
            Quand les joueurs quittent le serveur, à l'heure de Paris. Juste avant le pic, il y a du
            monde.
          </p>
        </header>
        <div className={ui.panel}>
          <LineChart
            title="Départs par heure"
            points={activity.leavingHours.map((count, hour) => ({
              x: hour,
              y: count,
              label: `${hour} h`,
              detail: `de ${hour} h à ${hour + 1} h`,
            }))}
            formatY={formatNumber}
            range={[0, Math.max(...activity.leavingHours)]}
            xHeading="Heure"
            yHeading="Départs"
          />
        </div>
      </section>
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

interface BucketSectionProps {
  title: string;
  description: string;
  buckets: ActivityArchive['lastSeen'];
}

function BucketSection({ title, description, buckets }: BucketSectionProps) {
  return (
    <section className={ui.section}>
      <header>
        <h2>{title}</h2>
        <p className={ui.muted}>{description}</p>
      </header>
      <div className={ui.panel}>
        <BarList
          bars={buckets.map(({ label, count }) => ({
            key: label,
            label,
            value: count,
            text: formatNumber(count),
          }))}
        />
      </div>
    </section>
  );
}

function Elite() {
  const { data } = useBoardsArchive();
  if (!data) return null;
  const wealth = describeWealth(data);
  return (
    <div className={ui.columns}>
      {wealth && (
        <section className={ui.section}>
          <header>
            <h2>À qui appartient l'argent ?</h2>
            <p className={ui.muted}>
              Part des {formatCompactMoney(wealth.total)} détenus par les 100 plus riches.
            </p>
          </header>
          <div className={ui.panel}>
            <BarList
              bars={wealth.shares.map(({ count, share }) => ({
                key: String(count),
                label: count === 1 ? 'Le plus riche' : `Les ${count} plus riches`,
                value: share,
                text: formatPercent(share),
              }))}
            />
          </div>
        </section>
      )}
      <section className={ui.section}>
        <header>
          <h2>Les plus polyvalents</h2>
          <p className={ui.muted}>Présents dans le plus de top 10 à la fois.</p>
        </header>
        <div className={ui.panel}>
          <BarList
            bars={mostVersatile(data, 5).map(({ name, boards }) => ({
              key: name,
              label: <PlayerLink name={name} />,
              value: boards,
              text: plural(boards, 'top 10', 'top 10'),
            }))}
          />
        </div>
      </section>
    </div>
  );
}
