import type { Offer } from '@/domain/types';
import { CopyButton } from './CopyButton';
import styles from './CopyCommand.module.css';

/** Commande à coller dans le jeu. */
export function CopyCommand({ command }: { command: string }) {
  return (
    <CopyButton text={command} label="Copier la commande" className={styles.button}>
      <span>{command}</span>
    </CopyButton>
  );
}

/**
 * Commande qui retrouve une offre en jeu. Les îles sont séparées par des barrières : des coordonnées
 * ne serviraient à rien, alors que ces recherches ouvrent directement le bon menu.
 */
export const findCommand = ({ source, owner }: Offer): string =>
  source === 'auction' ? `/ah search ${owner}` : `/market search ${owner}`;
