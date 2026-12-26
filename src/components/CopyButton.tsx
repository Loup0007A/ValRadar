import { useEffect, useState, type ReactNode } from 'react';
import ui from '@/styles/ui.module.css';
import { PixelIcon } from './pixel/PixelIcon';

type State = 'idle' | 'copied' | 'failed';

const ICONS = { idle: 'copy', copied: 'check', failed: 'cross' } as const;
const MESSAGES: Record<State, string> = { idle: '', copied: 'Copié', failed: 'Copie impossible' };

interface CopyButtonProps {
  text: string;
  className: string | undefined;
  label?: string;
  children: ReactNode;
}

/** Copie un texte et montre brièvement le résultat. */
export function CopyButton({ text, className, label, children }: CopyButtonProps) {
  const [state, setState] = useState<State>('idle');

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
        className={className}
        title={label}
        aria-label={label && `${label} ${text}`}
        onClick={() => void copy()}
      >
        {children}
        <PixelIcon name={ICONS[state]} size={12} color="var(--good)" />
      </button>
      <span className={ui.srOnly} role="status">
        {MESSAGES[state]}
      </span>
    </>
  );
}
