import type { Card, Rank, Suit } from './types';
import { RANKS, SUITS } from './types';

export function recommendedDeckCount(playerCount: number): number {
  if (playerCount <= 2) return 1;
  if (playerCount <= 4) return 2;
  return 3;
}

export function cardsPerPlayer(playerCount: number): number {
  return playerCount <= 2 ? 10 : 13;
}

export function createDeck(deckCount: number): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < deckCount; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          id: `${d}-${suit}-${rank}`,
          suit,
          rank,
          deckIndex: d,
        });
      }
    }
  }
  return cards;
}

export function shuffle<T>(arr: T[], random = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sortHand(cards: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 0,
    hearts: 1,
    diamonds: 2,
    clubs: 3,
  };
  return [...cards].sort((a, b) => {
    if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
    const ra = RANKS.indexOf(a.rank);
    const rb = RANKS.indexOf(b.rank);
    return ra - rb;
  });
}
