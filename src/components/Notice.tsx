import type { ReactNode } from 'react';
import styles from './Notice.module.css';
import { PixelIcon } from './pixel/PixelIcon';

interface NoticeProps {
  tone?: 'info' | 'warning';
  role?: 'alert' | 'status';
  children: ReactNode;
}

export function Notice({ tone = 'info', role, children }: NoticeProps) {
  return (
    <div className={styles.notice} role={role}>
      {tone === 'warning' ? (
        <PixelIcon name="warning" color="var(--gold)" />
      ) : (
        <PixelIcon name="sign" />
      )}
      <div className={styles.body}>{children}</div>
    </div>
  );
}
