import { Link } from 'react-router';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import ui from '@/styles/ui.module.css';
import styles from './ToolGrid.module.css';
import { TOOLS } from './tools';

export function ToolGrid() {
  return (
    <ul className={styles.grid}>
      {TOOLS.map(({ to, icon, color, title, text }) => (
        <li key={to}>
          <Link to={to} className={`${ui.panel} ${styles.tool}`} style={{ '--tone': color }}>
            <span className={styles.icon}>
              <PixelIcon name={icon} color={color} size={48} />
            </span>
            <div>
              <h3>{title}</h3>
              <p className={ui.muted}>{text}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
