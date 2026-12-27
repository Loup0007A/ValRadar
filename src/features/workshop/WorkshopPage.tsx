import { useMemo, useState, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { CopyButton } from '@/components/CopyButton';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import {
  decodeBuild,
  encodeBuild,
  toIndex,
  type Brush,
  type Build,
  type Cell,
} from '@/domain/workshop';
import { formatNumber, plural } from '@/lib/format';
import { isNight } from '@/lib/daylight';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { BlockSwatch } from './BlockSwatch';
import { downloadBuild } from './downloadBuild';
import { LETTERS, PALETTE } from './palette';
import type { View } from './scene';
import { Quote } from './Quote';
import { ERASER, PICKER, Stage } from './Stage';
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
      <Stage build={build} view={view} tool={null} />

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
  const [brush, setBrush] = useState<Brush>({ mirrored: false, wide: false });
  const [past, setPast] = useState<readonly string[]>([]);
  const [future, setFuture] = useState<readonly string[]>([]);

  const change = (next: Build) => {
    const nextCode = encodeBuild(next);
    if (nextCode === code) return;
    setPast([...past, code].slice(-MAX_UNDO));
    setFuture([]);
    workshopStore.set(nextCode);
  };
  const edit = (cells: Cell[], letter: string | null) => {
    const next = new Map(build);
    cells.forEach((cell, rank) => {
      const index = toIndex(cell);
      if (!letter) next.delete(index);
      // Autour de la case visée, un geste large comble les vides sans rien remplacer.
      else if (rank === 0 || !next.has(index)) next.set(index, letter);
    });
    change(next);
  };
  const undo = () => {
    const previous = past.at(-1);
    if (previous === undefined) return;
    setPast(past.slice(0, -1));
    setFuture([...future, code]);
    workshopStore.set(previous);
  };
  const redo = () => {
    const next = future.at(-1);
    if (next === undefined) return;
    setFuture(future.slice(0, -1));
    setPast([...past, code]);
    workshopStore.set(next);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!event.ctrlKey && !event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'y' || (key === 'z' && event.shiftKey)) redo();
    else if (key === 'z') undo();
    else return;
    event.preventDefault();
  };

  return (
    <section className={styles.editor} aria-label="Éditeur" onKeyDown={onKeyDown}>
      <div className={ui.section}>
        <Stage build={build} view={view} brush={brush} tool={tool} onEdit={edit} onPick={setTool} />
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
            disabled={future.length === 0}
            onClick={redo}
          >
            Rétablir
          </button>
          <button
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={brush.mirrored}
            onClick={() => {
              setBrush({ ...brush, mirrored: !brush.mirrored });
            }}
          >
            Symétrie
          </button>
          <button
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={brush.wide}
            onClick={() => {
              setBrush({ ...brush, wide: !brush.wide });
            }}
          >
            Pinceau 3 × 3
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
            {PALETTE.map(({ letter, name }) => (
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
                <BlockSwatch letter={letter} />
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
            <button
              type="button"
              className={styles.block}
              aria-pressed={tool === PICKER}
              aria-label="Pipette"
              title="Pipette"
              onClick={() => {
                setTool(PICKER);
              }}
            >
              <PixelIcon name="search" />
            </button>
          </div>
          <p className={ui.muted}>{describeTool(tool)}</p>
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
      <Quote build={build} />
    </section>
  );
}

function describeTool(tool: string): string {
  if (tool === ERASER) return 'Gomme : touche un bloc pour le retirer.';
  if (tool === PICKER) return "Pipette : touche un bloc de l'île pour le reprendre.";
  const name = PALETTE.find(({ letter }) => letter === tool)?.name ?? '';
  return `${name} : touche une face pour poser. Clic droit pour retirer, Alt et clic pour reprendre un bloc.`;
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
