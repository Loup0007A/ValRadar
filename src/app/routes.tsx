import type { RouteObject } from 'react-router';
import { DealsPage } from '@/features/deals/DealsPage';
import { DuelPage } from '@/features/duel/DuelPage';
import { HomePage } from '@/features/home/HomePage';
import { ItemPage } from '@/features/items/ItemPage';
import { ItemsPage } from '@/features/items/ItemsPage';
import { ShoppingListPage } from '@/features/list/ShoppingListPage';
import { ErrorPage, NotFoundPage } from './ErrorPages';
import { Layout } from './Layout';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'objets', element: <ItemsPage /> },
      { path: 'objets/:itemId', element: <ItemPage /> },
      { path: 'affaires', element: <DealsPage /> },
      { path: 'liste', element: <ShoppingListPage /> },
      { path: 'duel', element: <DuelPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
