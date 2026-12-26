import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CopyButton } from '@/components/CopyButton';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { decodeBuild, encodeBuild, toIndex, type Build, type Cell } from '@/domain/workshop';
import { formatNumber, plural } from '@/lib/format';
import { isNight } from '@/lib/daylight';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { downloadBuild } from './downloadBuild';
import { LETTERS, PALETTE } from './palette';
import type { View } from './scene';
import { ERASER, Stage } from './Stage';
import { TEMPLATES } from './templates';
import styles from './WorkshopPage.module.css';
import { useSavedBuild, workshopStore } from './workshopStore';

const MAX_UNDO = 100;

export function WorkshopPage() {
  usePageTitle("Atelier d'île");
  const [params, setParams] = useSearchParams();
  const shared = params.get('ile');
  const leave = () => {
    setParams({}, { replace: true });
  };
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Atelier d'île</h1>
        <p className={ui.lead}>
          {shared
            ? "Quelqu'un t'a partagé son île. Regarde-la, ou pars de là pour faire la tienne."
            : "Construis ton île bloc par bloc, puis envoie-la à tes amis ou garde l'image. Elle est enregistrée dans ce navigateur."}
        </p>
      </header>
      {shared ? <SharedIsland code={shared} onLeave={leave} /> : <Editor />}
    </div>
  );
}

function SharedIsland({ code, onLeave }: { code: string; onLeave: () => void }) {
  const [view, setView] = useState<View>(() => ({ quarters: 0, night: isNight(new Date()) }));
  const build = useMemo(() => decodeBuild(code, LETTERS), [code]);
  return (
    <section className={`${ui.section} ${styles.viewer}`} aria-label="Île partagée">
      <Stage build={build} view={view} tool={null} onEdit={() => undefined} />
      <div className={ui.actions}>
        <ViewButtons view={view} onChange={setView} />
        <button
          type="button"
          className={ui.button}
          onClick={() => {
            workshopStore.set(encodeBuild(build));
            onLeave();
          }}
        >
          Remplacer mon île par celle-ci
        </button>
        <button type="button" className={ui.buttonQuiet} onClick={onLeave}>
          Revenir à mon île
        </button>
      </div>
    </section>
  );
}

function Editor() {
  const code = useSavedBuild();
  const build = useMemo(() => decodeBuild(code, LETTERS), [code]);
  const [tool, setTool] = useState('A');
  const [view, setView] = useState<View>(() => ({ quarters: 0, night: isNight(new Date()) }));
  const [mirrored, setMirrored] = useState(false);
  const [past, setPast] = useState<readonly string[]>([]);

  const change = (next: Build) => {
    const nextCode = encodeBuild(next);
    if (nextCode === code) return;
    setPast([...past, code].slice(-MAX_UNDO));
    workshopStore.set(nextCode);
  };
  const edit = (cells: Cell[], letter: string | null) => {
    const next = new Map(build);
    for (const cell of cells) {
      if (letter) next.set(toIndex(cell), letter);
      else next.delete(toIndex(cell));
    }
    change(next);
  };
  const undo = () => {
    const previous = past.at(-1);
    if (previous === undefined) return;
    setPast(past.slice(0, -1));
    workshopStore.set(previous);
  };

  return (
    <section className={styles.editor} aria-label="Éditeur">
      <div className={ui.section}>
        <Stage build={build} view={view} mirrored={mirrored} tool={tool} onEdit={edit} />
        <div className={ui.actions}>
          <ViewButtons view={view} onChange={setView} />
          <button
            type="button"
            className={ui.buttonQuiet}
            disabled={past.length === 0}
            onClick={undo}
          >
            <PixelIcon name="undo" />
            Annuler
          </button>
          <button
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={mirrored}
            onClick={() => {
              setMirrored(!mirrored);
            }}
          >
            Symétrie
          </button>
          <p className={ui.muted} role="status">
            {plural(build.size, 'bloc')}
          </p>
        </div>
      </div>

      <div className={`${ui.panel} ${styles.tools}`}>
        <div className={ui.section}>
          <h2>Blocs</h2>
          <div className={styles.palette} role="group" aria-label="Blocs">
            {PALETTE.map(({ letter, name, style }) => (
              <button
                key={letter}
                type="button"
                className={styles.block}
                aria-pressed={tool === letter}
                aria-label={name}
                title={name}
                onClick={() => {
                  setTool(letter);
                }}
              >
                <span
                  style={{
                    background: `linear-gradient(rgb(${style.top.join(' ')}) 45%, rgb(${style.side.join(' ')}) 45%)`,
                  }}
                />
              </button>
            ))}
            <button
              type="button"
              className={styles.block}
              aria-pressed={tool === ERASER}
              aria-label="Gomme"
              title="Gomme"
              onClick={() => {
                setTool(ERASER);
              }}
            >
              <PixelIcon name="cross" color="var(--bad)" />
            </button>
          </div>
          <p className={ui.muted}>
            {tool === ERASER
              ? 'Gomme : touche un bloc pour le retirer.'
              : `${PALETTE.find(({ letter }) => letter === tool)?.name ?? ''} : touche une face pour poser. Clic droit pour retirer.`}
          </p>
        </div>
        <div className={ui.section}>
          <h2>Modèles</h2>
          <div className={ui.actions}>
            {TEMPLATES.map(({ name, build: create }) => (
              <button
                key={name}
                type="button"
                className={ui.buttonQuiet}
                onClick={() => {
                  change(create());
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <p className={ui.muted}>Un modèle remplace ton île, « Annuler » la rend.</p>
        </div>
        <div className={ui.section}>
          <h2>Partager</h2>
          <div className={ui.actions}>
            <CopyButton
              text={`${window.location.origin}/atelier?ile=${encodeURIComponent(code)}`}
              className={ui.button}
            >
              Copier le lien
            </CopyButton>
            <button
              type="button"
              className={ui.buttonQuiet}
              onClick={() => {
                downloadBuild(build, view);
              }}
            >
              Télécharger l'image
            </button>
          </div>
          <p className={ui.muted}>
            Le lien contient toute l'île ({formatNumber(code.length)} caractères), rien n'est envoyé
            ailleurs.
          </p>
        </div>
      </div>
    </section>
  );
}

interface ViewButtonsProps {
  view: View;
  onChange: (view: View) => void;
}

function ViewButtons({ view, onChange }: ViewButtonsProps) {
  const { quarters, night } = view;
  return (
    <>
      <button
        type="button"
        className={ui.buttonQuiet}
        onClick={() => {
          onChange({ quarters: quarters + 1, night });
        }}
      >
        <PixelIcon name="turn" />
        Tourner
      </button>
      <button
        type="button"
        className={ui.buttonQuiet}
        onClick={() => {
          onChange({ quarters, night: !night });
        }}
      >
        <PixelIcon name={night ? 'sun' : 'moon'} color={night ? '#f2c65a' : '#cfdcf5'} />
        {night ? 'Jour' : 'Nuit'}
      </button>
    </>
  );
}
