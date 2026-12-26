import { useState } from 'react';
import { Link } from 'react-router';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { ItemIcon } from '@/components/pixel/ItemIcon';
import type { Catalog } from '@/domain/catalog';
import { drawCard, gameCards, type GameCard } from '@/domain/priceGame';
import { formatMoney, formatNumber } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import styles from './GamePage.module.css';
import { submitScore, useRecord } from './recordStore';

export function GamePage() {
  usePageTitle('Plus cher ou moins cher ?');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Plus cher ou moins cher ?</h1>
        <p className={ui.lead}>
          Devine si le second objet vaut plus que le premier. Ce sont les vrais prix de Valane.
        </p>
      </header>
      <MarketView>{(catalog) => <Game catalog={catalog} />}</MarketView>
    </div>
  );
}

interface Round {
  known: GameCard;
  hidden: GameCard;
  score: number;
  isLost: boolean;
}

function Game({ catalog }: { catalog: Catalog }) {
  // Les prix restent ceux du début de partie, même si le marché se met à jour entre-temps.
  const [cards] = useState(() => gameCards(catalog.items));
  const [round, setRound] = useState(() => deal(cards, null, 0));
  const record = useRecord();
  if (!round) return <Notice>Pas assez de prix connus pour jouer en ce moment.</Notice>;

  const { known, hidden, score, isLost } = round;
  const guess = (isMore: boolean) => {
    if (isMore === hidden.price > known.price) {
      submitScore(score + 1);
      setRound(deal(cards, hidden, score + 1));
    } else {
      setRound({ ...round, isLost: true });
    }
  };

  return (
    <section className={ui.section}>
      <div className={ui.titleRow}>
        <p role="status">
          Score : <strong className={ui.price}>{formatNumber(score)}</strong>
        </p>
        <p className={ui.muted}>Ton record : {formatNumber(record)}</p>
      </div>
      <div className={styles.board}>
        <div className={styles.card}>
          <ItemIcon material={known.item.material} large />
          <h2>{known.item.name}</h2>
          <p className={styles.value}>{formatMoney(known.price)}</p>
        </div>
        <div className={styles.card}>
          <ItemIcon material={hidden.item.material} large />
          <h2>{hidden.item.name}</h2>
          {isLost ? (
            <>
              <p className={styles.value}>{formatMoney(hidden.price)}</p>
              <p role="alert">Perdu, avec {formatNumber(score)} de suite.</p>
              <div className={styles.choices}>
                <button
                  type="button"
                  className={ui.button}
                  onClick={() => {
                    setRound(deal(cards, null, 0));
                  }}
                >
                  Rejouer
                </button>
                <Link to={`/objets/${hidden.item.id}`} className={ui.buttonQuiet}>
                  Voir l'objet
                </Link>
              </div>
            </>
          ) : (
            <div className={styles.choices}>
              <button
                type="button"
                className={ui.button}
                onClick={() => {
                  guess(true);
                }}
              >
                Plus cher
              </button>
              <button
                type="button"
                className={ui.button}
                onClick={() => {
                  guess(false);
                }}
              >
                Moins cher
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function deal(cards: readonly GameCard[], previous: GameCard | null, score: number): Round | null {
  const known = previous ?? drawCard(cards, null, Math.random);
  const hidden = known && drawCard(cards, known, Math.random);
  return known && hidden ? { known, hidden, score, isLost: false } : null;
}
