import type { RouteObject } from 'react-router';
import { DealsPage } from '@/features/deals/DealsPage';
import { DuelPage } from '@/features/duel/DuelPage';
import { HomePage } from '@/features/home/HomePage';
import { ItemPage } from '@/features/items/ItemPage';
import { ItemsPage } from '@/features/items/ItemsPage';
import { ShoppingListPage } from '@/features/list/ShoppingListPage';
import { MarketPage } from '@/features/market/MarketPage';
import { PlayersPage } from '@/features/players/PlayersPage';
import { ErrorPage, NotFoundPage } from './ErrorPages';
import { Layout, PageLayout } from './Layout';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      {
        element: <PageLayout />,
        children: [
          { path: 'objets', element: <ItemsPage /> },
          { path: 'objets/:itemId', element: <ItemPage /> },
          { path: 'affaires', element: <DealsPage /> },
          { path: 'marche', element: <MarketPage /> },
          { path: 'joueurs', element: <PlayersPage /> },
          { path: 'duel', element: <DuelPage /> },
          { path: 'liste', element: <ShoppingListPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
