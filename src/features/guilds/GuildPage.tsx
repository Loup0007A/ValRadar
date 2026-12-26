import { Link, useParams } from 'react-router';
import { useGuild } from '@/api/queries';
import type { ApiGuild } from '@/api/schemas';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { StatRow } from '@/components/StatRow';
import { formatCompactMoney, formatNumber } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';

export function GuildPage() {
  const { guildId = '' } = useParams();
  const { data, error } = useGuild(guildId);
  usePageTitle(data?.name ?? 'Guilde');

  if (data) return <Guild guild={data} />;
  return error ? (
    <Notice tone="warning" role="alert">
      <p>Cette guilde n'existe plus ou ne répond pas.</p>
      <Link to="/joueurs">Voir toutes les guildes</Link>
    </Notice>
  ) : (
    <Notice role="status">Lecture de la guilde…</Notice>
  );
}

function Guild({ guild: { name, prefix, tier, bank, members, allies } }: { guild: ApiGuild }) {
  const online = members.list.filter((member) => member.online).length;
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>{name}</h1>
        {prefix && <p className={ui.lead}>Préfixe en jeu : {prefix}</p>}
      </header>
      <StatRow
        stats={[
          {
            label: 'Membres',
            value: formatNumber(members.count),
            detail: members.max === null ? '' : `sur ${formatNumber(members.max)} places`,
          },
          { label: 'En ligne', value: formatNumber(online), detail: 'en ce moment' },
          {
            label: 'Banque',
            value: bank === null ? 'Inconnue' : formatCompactMoney(bank),
            detail: 'en commun',
          },
          { label: 'Palier', value: formatNumber(tier), detail: 'de la guilde' },
        ]}
      />
      <section className={ui.section}>
        <h2>Membres</h2>
        <ul className={ui.tiles}>
          {members.list.map(({ player, role, online: isOnline }) => (
            <li key={player} className={ui.rowText}>
              <PlayerLink name={player} size={32} />
              <p className={ui.muted}>
                {role ?? 'Membre'}
                {isOnline && <span className={ui.good}>, en ligne</span>}
              </p>
            </li>
          ))}
        </ul>
      </section>
      {allies.list.length > 0 && (
        <section className={ui.section}>
          <h2>Alliés</h2>
          <ul className={ui.actions}>
            {allies.list.map((ally) => (
              <li key={ally.id}>
                <Link to={`/guildes/${ally.id}`} className={ui.buttonQuiet}>
                  {ally.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
