import { ItemSprite } from '@/components/pixel/ItemIcon';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import type { Pan } from '@/domain/barter';
import { formatCompactMoney } from '@/lib/format';
import styles from './Scale.module.css';

const MAX_ANGLE = 13;
/** Longueur d'un bras du fléau, dans l'unité du dessin. */
const ARM = 190;
const MAX_SPRITES = 9;

interface ScaleProps {
  given: Pan;
  received: Pan;
  /** De −1 (plateau gauche plus lourd) à 1 (plateau droit plus lourd). */
  tilt: number;
}

/** Balance à deux plateaux, qui penche vers ce qui vaut le plus. */
export function Scale({ given, received, tilt }: ScaleProps) {
  // La racine rend visibles les petits écarts sans que les grands sortent du cadre.
  const angle = Math.sign(tilt) * Math.sqrt(Math.abs(tilt)) * MAX_ANGLE;
  const drop = Math.sin((angle * Math.PI) / 180) * ARM;
  return (
    <div className={styles.scale}>
      <svg viewBox="0 0 600 330" shapeRendering="crispEdges" aria-hidden>
        <g fill="#6d4a24">
          <path d="M288 70h24v220h-24z" />
          <path fill="#a9793f" d="M288 70h8v220h-8z" />
          <path d="M210 290h180v14H210z" />
          <path fill="#a9793f" d="M210 290h180v5H210z" />
          <path d="M186 304h228v14H186z" />
          <path fill="#8a6234" d="M186 304h228v5H186z" />
        </g>
        <g className={styles.beam} style={{ rotate: `${angle}deg` }}>
          <path fill="#c9973f" d="M106 62h388v14H106z" />
          <path fill="#f2c65a" d="M106 62h388v5H106z" />
          <path fill="#8d6424" d="M106 72h388v4H106z" />
          <path fill="#f2c65a" d="M104 56h12v26h-12zM484 56h12v26h-12z" />
        </g>
        <path fill="#f2c65a" d="M286 50h28v38h-28zM292 40h16v10h-16z" />
        <path fill="#fff0b8" d="M286 50h7v38h-7z" />
        <path fill="#d2473d" d="M295 62h10v12h-10z" />
      </svg>
      <PanView label="Tu donnes" pan={given} side="left" drop={-drop} />
      <PanView label="Tu reçois" pan={received} side="right" drop={drop} />
    </div>
  );
}

interface PanViewProps {
  label: string;
  pan: Pan;
  side: 'left' | 'right';
  drop: number;
}

function PanView({ label, pan: { loads, money, total }, side, drop }: PanViewProps) {
  return (
    <div className={`${styles.pan} ${styles[side]}`} style={{ '--drop': drop }}>
      <svg viewBox="0 0 180 90" shapeRendering="crispEdges" aria-hidden>
        <path fill="none" stroke="#8d9a94" strokeWidth="2" d="M90 0 12 88M90 0l78 88" />
      </svg>
      <div className={styles.goods}>
        {loads.slice(0, MAX_SPRITES).map(({ item }) => (
          <ItemSprite key={item.id} material={item.material} size={36} />
        ))}
        {money > 0 && <PixelIcon name="bag" color="#e8b53d" size={36} />}
      </div>
      <div className={styles.dish} />
      <p>
        {label}
        <strong>{formatCompactMoney(total)}</strong>
      </p>
    </div>
  );
}
