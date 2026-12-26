import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ActivityArchive } from '@/api/archive';
import { summarizeActivity } from '@/domain/activity';
import { setMe } from '@/features/me/meStore';
import { setListPreferences, shoppingList } from '@/features/list/shoppingListStore';
import { player, shop, shopPrice, visit } from '@/test/builders';
import { routes } from './routes';

const RESPONSES: Record<string, unknown> = {
  '/shop/shops': {
    limit: 500,
    shops: [shop({ price: 5, ownerName: 'Alice' }), shop({ price: 10, ownerName: 'Bob' })],
  },
  '/shop/prices': {
    limit: 500,
    prices: [shopPrice('cactus:nature', [5, 10], { median7d: 10, sales7d: 12, volume7d: 90 })],
  },
  '/hdv/items': { limit: 500, items: [] },
  '/playerinfo/players/Alice': player({ player: 'Alice', money: 9000 }),
  '/playerinfo/players/Bob': player({ player: 'Bob', money: 100 }),
};

function stubApi(responses = RESPONSES, activity?: ActivityArchive) {
  vi.stubGlobal('fetch', (url: string) => {
    if (activity && url.endsWith('/activity.json')) return Promise.resolve(Response.json(activity));
    const data =
      responses[new URL(url, 'https://valradar.test').pathname.replace('/api/v1/module', '')];
    return Promise.resolve(data ? Response.json({ data }) : new Response(null, { status: 404 }));
  });
}

function open(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  setMe('');
  setListPreferences({ strategy: 'cheapest', budget: null });
  shoppingList.replace([]);
  stubApi();
});

it("mène de la recherche d'accueil à la liste de courses chiffrée", async () => {
  const user = open('/');
  await screen.findByRole('heading', { name: 'À acheter maintenant' });
  await user.type(screen.getByRole('searchbox'), 'cact');
  await user.click(within(screen.getByRole('search')).getByRole('link', { name: /Cactus/ }));

  expect(await screen.findByText(/Prix fiable, d'après 12\s*ventes/)).toBeVisible();
  const form = screen.getByRole('button', { name: 'Ajouter à la liste' }).closest('form');
  if (!form) throw new Error('Formulaire introuvable');
  const quantity = within(form).getByLabelText('Quantité');
  await user.clear(quantity);
  await user.type(quantity, '3');
  await user.click(screen.getByRole('button', { name: 'Ajouter à la liste' }));
  await user.click(screen.getByRole('link', { name: 'ta liste' }));

  expect(await screen.findByRole('heading', { name: 'Alice' })).toBeVisible();
  expect(screen.getAllByText(/^15\s\$$/)).not.toHaveLength(0);
});

it('affiche les bonnes affaires', async () => {
  open('/affaires');
  expect(await screen.findByText(/−50\s*%/)).toBeVisible();
  expect(screen.getByText(/Aucun objet demandé ne manque/)).toBeVisible();
  expect(screen.getByText(/Aucune revente rentable/)).toBeVisible();
});

it("filtre par catégorie et garde le choix dans l'adresse", async () => {
  const user = open('/objets?categorie=Bois');
  expect(await screen.findByText(/Aucun objet trouvé/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Plantes' }));
  expect(await screen.findByRole('link', { name: /Cactus/ })).toBeVisible();
});

it('montre la rétention relevée, et le dit quand elle manque', async () => {
  open('/joueurs');
  expect(await screen.findByText(/ne sont pas disponibles/, {}, { timeout: 3000 })).toBeVisible();
  cleanup();

  const day = 86_400_000;
  const visits = [
    visit({ firstSeen: Date.now() - 10 * day, lastSeen: Date.now() }),
    visit({ firstSeen: Date.now() - 10 * day, lastSeen: Date.now() - 10 * day }),
  ];
  stubApi(RESPONSES, summarizeActivity(visits, Date.now(), []));
  open('/joueurs');
  expect(await screen.findByText(/Encore là après 7/)).toBeVisible();
  expect(screen.getAllByText(/^50\s%$/)).not.toHaveLength(0);
});

it("compare deux joueurs depuis l'adresse", async () => {
  open('/duel?a=Alice&b=Bob');
  expect(await screen.findByRole('columnheader', { name: 'Alice' })).toBeVisible();
  expect(screen.getAllByLabelText('Meilleur score')).toHaveLength(1);
});

it('explique un pseudo inconnu', async () => {
  open('/duel?a=Alice&b=Personne');
  expect(await screen.findByText(/Personne est inconnu sur Valane/)).toBeVisible();
});

it("continue sans l'historique mais le signale", async () => {
  stubApi({ ...RESPONSES, '/shop/prices': undefined });
  open('/objets');
  expect(await screen.findByText(/L'historique des ventes ne répond pas/)).toBeVisible();
  expect(screen.getByRole('link', { name: /Cactus/ })).toBeVisible();
});

it('propose de réessayer quand les shops sont injoignables', async () => {
  stubApi({});
  const user = open('/objets');
  const retry = await screen.findByRole('button', { name: 'Réessayer' });
  stubApi();
  await user.click(retry);
  expect(await screen.findByRole('link', { name: /Cactus/ })).toBeVisible();
});

it("ouvre le profil d'un vendeur depuis un objet", async () => {
  const user = open('/objets/cactus--cactus');
  const sellers = await screen.findAllByRole('link', { name: 'Alice' });
  await user.click(sellers[0] ?? document.body);
  expect(await screen.findByRole('heading', { level: 1, name: 'Alice' })).toBeVisible();
  expect(await screen.findByRole('heading', { name: 'Shops ouverts' })).toBeVisible();
  expect(screen.getByRole('link', { name: /Cactus/ })).toBeVisible();
});

it('conseille le commerçant sur ses propres prix', async () => {
  const user = open('/moi');
  await user.type(screen.getByLabelText('Ton pseudo'), 'alice');
  await user.click(screen.getByRole('button', { name: 'Analyser mes shops' }));
  expect(await screen.findByText('Augmente')).toBeVisible();
});

it("suit un objet et signale l'alerte atteinte", async () => {
  const user = open('/objets/cactus--cactus');
  await user.type(await screen.findByLabelText(/Me prévenir sous ce prix/), '6');
  await user.click(screen.getByRole('button', { name: 'Suivre cet objet' }));
  await user.click(screen.getByRole('link', { name: /Mon espace.*1.*alerte/ }));
  expect(await screen.findByText(/Alerte atteinte/)).toBeVisible();
});

it('trouve un joueur avec la recherche ouverte au clavier', async () => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
  };
  const user = open('/objets');
  await screen.findByRole('link', { name: /Cactus/ });
  await user.keyboard('/');
  await user.type(screen.getByLabelText('Chercher un objet ou un joueur'), 'bo');
  await user.click(await screen.findByRole('link', { name: 'Profil de Bob' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Bob' })).toBeVisible();
});

it("ouvre la fiche d'une île depuis la carte", async () => {
  const user = open('/carte?objet=cactus--cactus');
  expect(await screen.findByText(/2\sîles : Cactus/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Alice/ }));
  const card = screen.getByRole('complementary', { name: 'Île de Alice' });
  expect(within(card).getByRole('link', { name: 'Voir le profil' })).toHaveAttribute(
    'href',
    '/joueurs/Alice',
  );
});

it('montre les îles où faire une affaire', async () => {
  const user = open('/carte');
  await user.click(await screen.findByRole('button', { name: 'Bonnes affaires' }));
  expect(screen.getByRole('button', { name: /−50\s%.*Alice/ })).toBeVisible();
});

it('tient une liste de courses toute seule, du texte libre au dernier achat', async () => {
  const user = open('/liste');
  await user.type(await screen.findByLabelText('De quoi as-tu besoin ?'), '120 cactus, 2 licornes');
  expect(screen.getByText(/« 2 licornes »/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Ajouter 1/ }));

  expect(screen.getByLabelText('De quoi as-tu besoin ?')).toHaveValue('2 licornes');
  expect(screen.getByText(/^700\s\$$/)).toBeVisible();
  expect(screen.getByRole('button', { name: /market search Alice/ })).toBeVisible();

  await user.click(screen.getByRole('checkbox', { name: /100 × Cactus/ }));
  expect(screen.getAllByText(/^200\s\$$/)).not.toHaveLength(0);
  await user.click(screen.getByRole('checkbox', { name: /20 × Cactus/ }));
  expect(screen.getByText(/Tout est acheté/)).toBeVisible();

  await user.click(screen.getByText(/120 sur 120 achetés/));
  await user.click(screen.getAllByRole('button', { name: 'Annuler' })[0] ?? document.body);
  expect(screen.queryByText(/Tout est acheté/)).not.toBeInTheDocument();
});

it('pèse un troc saisi au clavier', async () => {
  const user = open('/balance');
  await user.type(await screen.findByLabelText('Tu donnes : objet à ajouter'), '10 cactus{Enter}');
  expect(await screen.findByRole('heading', { name: 'Tu y perds' })).toBeVisible();
  const received = screen.getAllByLabelText('Argent en plus')[1] ?? document.body;
  await user.type(received, '100');
  expect(await screen.findByRole('heading', { name: 'Échange équitable' })).toBeVisible();
});

it('détaille un écho du radar et change de mode', async () => {
  const user = open('/radar');
  await user.click(await screen.findByRole('button', { name: /^Cactus, stock pour/i }));
  expect(screen.getByRole('heading', { name: 'Écho choisi' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Bonnes affaires' }));
  expect(await screen.findByRole('button', { name: /^Cactus, −50\s% chez Alice/ })).toBeVisible();
});

it('remplit le shop virtuel et suit le prix choisi', async () => {
  const user = open('/shop');
  await user.click(await screen.findByRole('button', { name: 'Remplir avec le plus rentable' }));
  expect(screen.getByRole('button', { name: /Case 1 : Cactus/ })).toBeVisible();
  const price = screen.getByLabelText("Ton prix à l'unité");
  await user.clear(price);
  await user.type(price, '50');
  expect(screen.getByText(/^0\sventes? estimées?$/)).toBeVisible();
});

it('construit une île au clavier, puis annule', async () => {
  const user = open('/atelier');
  await user.click(await screen.findByRole('button', { name: 'Premier bloc' }));
  expect(screen.getByText(/^1\sbloc$/)).toBeVisible();
  screen.getByRole('img', { name: /Ton île/ }).focus();
  await user.keyboard('{ArrowRight}{Enter}');
  expect(screen.getByText(/^2\sblocs$/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Annuler' }));
  expect(screen.getByText(/^1\sbloc$/)).toBeVisible();
});

it('ne remplace pas son île par celle du lien sans le demander', async () => {
  const user = open('/atelier?ile=A2');
  await user.click(await screen.findByRole('button', { name: 'Revenir à mon île' }));
  expect(screen.queryByText(/^2\sblocs$/)).not.toBeInTheDocument();
});

it("n'importe une liste partagée qu'avec l'accord du visiteur", async () => {
  const user = open('/liste?partage=cactus--cactus:12,inconnu--x:3');
  await user.click(await screen.findByRole('button', { name: 'Remplacer ma liste' }));
  expect(screen.getByLabelText('Quantité de Cactus')).toHaveValue(12);
});
