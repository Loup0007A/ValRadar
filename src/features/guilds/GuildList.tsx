import { Link } from 'react-router';
import { useGuilds } from '@/api/queries';
import { Notice } from '@/components/Notice';
import { formatNumber, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';

const VISIBLE_COUNT = 8;

export function GuildList() {
  const { data, isPending } = useGuilds();
  if (!data) {
    return (
      <Notice role="status">
        {isPending ? 'Lecture des guildes…' : 'Les guildes ne répondent pas pour le moment.'}
      </Notice>
    );
  }
  const guilds = data.toSorted((a, b) => b.members.count - a.members.count);
  const row = ({ id, name, members, master }: (typeof guilds)[number]) => (
    <li key={id} className={`${ui.rowText} ${ui.titleRow}`}>
      <Link to={`/guildes/${id}`}>{name}</Link>
      <span className={ui.muted}>
        {plural(members.count, 'membre')}
        {master && `, chef ${master}`}
      </span>
    </li>
  );
  const hidden = guilds.slice(VISIBLE_COUNT);
  return (
    <>
      <ul className={ui.rows}>{guilds.slice(0, VISIBLE_COUNT).map(row)}</ul>
      {hidden.length > 0 && (
        <details>
          <summary>Voir les {formatNumber(hidden.length)} autres</summary>
          <ul className={ui.rows}>{hidden.map(row)}</ul>
        </details>
      )}
    </>
  );
}
