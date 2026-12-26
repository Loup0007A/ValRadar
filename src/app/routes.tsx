import type { RouteObject } from 'react-router';
import { BarterPage } from '@/features/barter/BarterPage';
import { ChestPage } from '@/features/chest/ChestPage';
import { DealsPage } from '@/features/deals/DealsPage';
import { DuelPage } from '@/features/duel/DuelPage';
import { GamePage } from '@/features/game/GamePage';
import { GuildPage } from '@/features/guilds/GuildPage';
import { HomePage } from '@/features/home/HomePage';
import { ItemPage } from '@/features/items/ItemPage';
import { ItemsPage } from '@/features/items/ItemsPage';
import { ShoppingListPage } from '@/features/list/ShoppingListPage';
import { MapPage } from '@/features/map/MapPage';
import { MarketPage } from '@/features/market/MarketPage';
import { MySpacePage } from '@/features/me/MySpacePage';
import { PlayersPage } from '@/features/players/PlayersPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { RadarPage } from '@/features/radar/RadarPage';
import { SkyPage } from '@/features/sky/SkyPage';
import { WeatherPage } from '@/features/weather/WeatherPage';
import { ToolsPage } from '@/features/tools/ToolsPage';
import { WorkshopPage } from '@/features/workshop/WorkshopPage';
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
          { path: 'joueurs/:name', element: <ProfilePage /> },
          { path: 'guildes/:guildId', element: <GuildPage /> },
          { path: 'carte', element: <MapPage /> },
          { path: 'moi', element: <MySpacePage /> },
          { path: 'outils', element: <ToolsPage /> },
          { path: 'balance', element: <BarterPage /> },
          { path: 'meteo', element: <WeatherPage /> },
          { path: 'ciel', element: <SkyPage /> },
          { path: 'radar', element: <RadarPage /> },
          { path: 'shop', element: <ChestPage /> },
          { path: 'atelier', element: <WorkshopPage /> },
          { path: 'jeu', element: <GamePage /> },
          { path: 'duel', element: <DuelPage /> },
          { path: 'liste', element: <ShoppingListPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
