import { Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './Notice.module.css';

interface NoticeProps {
  tone?: 'info' | 'warning';
  role?: 'alert' | 'status';
  children: ReactNode;
}

export function Notice({ tone = 'info', role, children }: NoticeProps) {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <div className={`${styles.notice} ${tone === 'warning' ? styles.warning : ''}`} role={role}>
      <Icon size={20} aria-hidden />
      <div className={styles.body}>{children}</div>
    </div>
  );
}
