import { useEffect, useRef, useState } from 'react';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { SearchBox } from './SearchBox';
import styles from './SearchDialog.module.css';

/** Bouton de recherche, aussi ouvert par « / » ou Ctrl+K depuis n'importe quelle page. */
export function SearchDialog({ className }: { className?: string | undefined }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setOpen] = useState(false);

  const open = () => {
    setOpen(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isTyping =
        event.target instanceof Element && event.target.matches('input, select, textarea');
      const isShortcut =
        (event.key === '/' && !isTyping) ||
        (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey));
      if (!isShortcut || dialog.current?.open) return;
      event.preventDefault();
      open();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label="Chercher"
        title="Chercher (touche /)"
        onClick={open}
      >
        <PixelIcon name="search" color="var(--text)" />
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label="Recherche"
        onClose={() => {
          setOpen(false);
        }}
        onClick={(event) => {
          // Un clic sur le fond atteint la boîte elle-même, pas son contenu.
          if (event.target === event.currentTarget) close();
        }}
      >
        {isOpen && <SearchBox onLeave={close} />}
      </dialog>
    </>
  );
}
