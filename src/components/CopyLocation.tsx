import { Check, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Location } from '@/domain/types';
import ui from '@/styles/ui.module.css';
import styles from './CopyLocation.module.css';

type State = 'idle' | 'copied' | 'failed';

const ICONS = { idle: Copy, copied: Check, failed: X };
const MESSAGES: Record<State, string> = {
  idle: '',
  copied: 'Coordonnées copiées',
  failed: 'Copie impossible',
};

export function CopyLocation({ location }: { location: Location }) {
  const [state, setState] = useState<State>('idle');
  const text = `${location.x} ${location.y} ${location.z}`;
  const Icon = ICONS[state];

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => {
      setState('idle');
    }, 2000);
    return () => {
      clearTimeout(timer);
    };
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        className={styles.button}
        title="Copier les coordonnées"
        aria-label={`Copier les coordonnées ${text}`}
        onClick={() => void copy()}
      >
        {text}
        <Icon size={15} aria-hidden />
      </button>
      <span className={ui.srOnly} role="status">
        {MESSAGES[state]}
      </span>
    </>
  );
}
