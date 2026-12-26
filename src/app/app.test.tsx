import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ActivityArchive } from '@/api/archive';
import { summarizeActivity } from '@/domain/activity';
import { shoppingList } from '@/features/list/shoppingListStore';
import { player, shop, shopPrice } from '@/test/builders';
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
    const data = responses[new URL(url).pathname.replace('/api/v1/module', '')];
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
  shoppingList.clear();
  stubApi();
});

it("mène de la recherche d'accueil à la liste de courses chiffrée", async () => {
  const user = open('/');
  await screen.findByRole('heading', { name: 'À acheter maintenant' });
  await user.type(screen.getByRole('searchbox'), 'cact');
  await user.click(within(screen.getByRole('search')).getByRole('link', { name: /Cactus/ }));

  expect(await screen.findByText(/Prix fiable, d'après 12\s*ventes/)).toBeVisible();
  const quantity = screen.getByLabelText('Quantité');
  await user.clear(quantity);
  await user.type(quantity, '3');
  await user.click(screen.getByRole('button', { name: 'Ajouter à la liste' }));
  await user.click(screen.getByRole('link', { name: 'ta liste' }));

  expect(await screen.findByRole('heading', { name: 'Chez Alice' })).toBeVisible();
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
    { firstSeen: Date.now() - 10 * day, lastSeen: Date.now() },
    { firstSeen: Date.now() - 10 * day, lastSeen: Date.now() - 10 * day },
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
