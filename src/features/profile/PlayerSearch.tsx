import { useNavigate } from 'react-router';
import { profilePath } from '@/components/PlayerLink';
import { NAME_PATTERN } from '@/features/duel/playerName';
import ui from '@/styles/ui.module.css';

interface PlayerSearchProps {
  label?: string;
  action?: string;
  /** Par défaut, ouvre le profil. */
  onPick?: (name: string) => void;
}

export function PlayerSearch({
  label = "Pseudo d'un joueur",
  action = 'Voir le profil',
  onPick,
}: PlayerSearchProps) {
  const navigate = useNavigate();
  return (
    <form
      className={ui.inlineForm}
      action={(data) => {
        const name = data.get('pseudo');
        if (typeof name !== 'string') return;
        if (onPick) onPick(name);
        else void navigate(profilePath(name));
      }}
    >
      <label className={ui.field}>
        {label}
        <input
          className={ui.input}
          name="pseudo"
          pattern={NAME_PATTERN}
          title="2 à 16 lettres, chiffres ou _"
          placeholder="Pseudo"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </label>
      <button type="submit" className={ui.button}>
        {action}
      </button>
    </form>
  );
}
