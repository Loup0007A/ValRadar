import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { ToolGrid } from './ToolGrid';

export function ToolsPage() {
  usePageTitle('Outils');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Outils</h1>
        <p className={ui.lead}>De quoi explorer, prévoir et construire, avec les vraies données.</p>
      </header>
      <ToolGrid />
    </div>
  );
}
