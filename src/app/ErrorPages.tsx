import { Link } from 'react-router';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';

export function NotFoundPage() {
  usePageTitle('Page introuvable');
  return (
    <div className={ui.header}>
      <h1>Page introuvable</h1>
      <p className={ui.lead}>
        Cette adresse ne mène nulle part. <Link to="/objets">Chercher un objet</Link>
      </p>
    </div>
  );
}

export function ErrorPage() {
  usePageTitle('Erreur');
  return (
    <main className={ui.panel}>
      <h1>La page a planté</h1>
      <p className={ui.lead}>
        Recharge-la pour continuer. Ta liste de courses est conservée.{' '}
        <a href="/">Revenir à l'accueil</a>
      </p>
    </main>
  );
}
