import { normalize } from './text';
import type { Item } from './types';

export interface ParsedLine {
  text: string;
  quantity: number;
  /** Objet reconnu ; null si rien ne ressemble. */
  item: Item | null;
}

const STACK = 64;
const MAX_QUANTITY = 1_000_000;

/** « s » final retiré : « bûches » et « bûche » doivent se retrouver. */
const singular = (word: string): string => (word.length > 3 ? word.replace(/[sx]$/, '') : word);
const wordsOf = (text: string): string[] =>
  normalize(text)
    .split(' ')
    .filter((word) => word && !IGNORED.has(word))
    .map(singular);
const IGNORED = new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'en', 'un', 'une']);

/**
 * Comprend une liste écrite librement : « 64 bûches de chêne, 2 stacks de sable, 1k terre ».
 * Une ligne ou une virgule sépare deux objets.
 */
export function parseList(text: string, items: readonly Item[]): ParsedLine[] {
  const index = items.map((item) => ({ item, words: wordsOf(item.name) }));
  return (
    text
      // « 1,5k » est un nombre, pas deux objets.
      .split(/[\n;]|(?<!\d),|,(?!\d)/)
      .map((line) => line.trim())
      .filter((line) => line !== '')
      .map((line) => {
        const { quantity, name } = splitQuantity(line);
        return { text: line, quantity, item: findBest(wordsOf(name), index) };
      })
  );
}

function splitQuantity(line: string): { quantity: number; name: string } {
  // Au début (« 2 stacks de sable ») ou à la fin (« sable x64 »). Un nombre au milieu d'un nom,
  // comme « Potion de fly (15 minutes) », n'est pas une quantité.
  const match =
    /^(\d[\d\s]*(?:[.,]\d+)?)\s*(k\b|stacks?\b|s\b)?\s*[x×]?\s+(.+)$/i.exec(line) ??
    /^(\d+)(k|x|×)?\s*(.+)$/i.exec(line);
  const suffix = /^(.+?)\s*[x×*]\s*(\d+)\s*(k)?$/i.exec(line);
  if (match) {
    return { quantity: toQuantity(match[1] ?? '', match[2] ?? ''), name: match[3] ?? '' };
  }
  if (suffix) {
    return { quantity: toQuantity(suffix[2] ?? '', suffix[3] ?? ''), name: suffix[1] ?? '' };
  }
  return { quantity: 1, name: line };
}

function toQuantity(digits: string, unit: string): number {
  const value = Number(digits.replace(/\s/g, '').replace(',', '.')) || 1;
  const factor = /^k/i.test(unit) ? 1000 : /^s/i.test(unit) ? STACK : 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(value * factor)));
}

/** L'objet qui contient tous les mots avec le moins de mots en trop, en stock de préférence. */
function findBest(
  words: readonly string[],
  index: readonly { item: Item; words: string[] }[],
): Item | null {
  if (words.length === 0) return null;
  const candidates = index
    .filter((entry) =>
      words.every((word) => entry.words.some((candidate) => candidate.startsWith(word))),
    )
    .map(({ item, words: itemWords }) => ({
      item,
      extra: itemWords.length - words.length,
      isEmpty: item.sellers.length + item.auctions.length === 0,
    }))
    .sort((a, b) => a.extra - b.extra || Number(a.isEmpty) - Number(b.isEmpty));
  return candidates[0]?.item ?? null;
}
