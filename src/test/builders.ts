import type { Visit } from '@/domain/activity';
import type { ApiAuction, ApiPlayer, ApiShop, ApiShopPrice } from '@/api/schemas';

let nextId = 0;
const uniqueId = (prefix: string) => `${prefix}_${++nextId}`;

export function shop(overrides: Partial<ApiShop> = {}): ApiShop {
  return {
    id: uniqueId('shop'),
    name: 'Cactus',
    material: 'CACTUS',
    ownerName: 'Alice',
    price: 10,
    type: 'sell',
    remainingStock: 100,
    stackAmount: 1,
    world: 'oneblock_world',
    x: 1,
    y: 64,
    z: -1,
    ...overrides,
  };
}

/** Statistiques d'une clé, dont les bornes couvrent les prix des offres données. */
export function shopPrice(
  itemKey: string,
  offerPrices: number[],
  overrides: Partial<ApiShopPrice> = {},
): ApiShopPrice {
  return {
    itemKey,
    sales7d: 0,
    volume7d: 0,
    average24h: null,
    average7d: null,
    median7d: null,
    currentLowestPrice: offerPrices.length > 0 ? Math.min(...offerPrices) : 0,
    currentHighestPrice: offerPrices.length > 0 ? Math.max(...offerPrices) : 0,
    ...overrides,
  };
}

export function auction(overrides: Partial<ApiAuction> = {}): ApiAuction {
  return {
    id: uniqueId('hdv'),
    name: 'Potion de fly (15 minutes)',
    material: 'POTION',
    itemKey: 'fly15',
    status: 'LISTED',
    amount: 1,
    sellerName: 'Bob',
    unitPrice: 150_000,
    expiredAt: '2026-12-27T11:50:46Z',
    ...overrides,
  };
}

export function player(overrides: Partial<ApiPlayer> = {}): ApiPlayer {
  return {
    player: 'Alice',
    seen: {
      online: false,
      firstSeenAt: '2023-08-27T10:58:49Z',
      lastSeenAt: '2026-12-26T09:33:09Z',
    },
    serverlevel: 10,
    money: 5000,
    playtime: { recordedSeconds: 7200 },
    guild: { id: null, name: null, role: null },
    recommandation: '3',
    ...overrides,
  };
}

export function visit(overrides: Partial<Visit> = {}): Visit {
  return {
    firstSeen: 0,
    lastSeen: 0,
    isOnline: false,
    playtimeHours: 5,
    money: 1000,
    ...overrides,
  };
}
