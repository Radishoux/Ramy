import type { Card, MeldKind, Rank } from './types';
import { RANK_VALUE, RANKS } from './types';

export function classifyMeld(cards: Card[]): MeldKind | null {
  if (cards.length < 3) return null;
  if (isValidSet(cards)) return 'set';
  if (isValidRun(cards)) return 'run';
  return null;
}

export function isValidSet(cards: Card[]): boolean {
  if (cards.length < 3) return false;
  const rank = cards[0].rank;
  if (!cards.every((c) => c.rank === rank)) return false;
  const suits = new Set(cards.map((c) => c.suit));
  return suits.size === cards.length;
}

export function isValidRun(cards: Card[]): boolean {
  if (cards.length < 3) return false;
  const suit = cards[0].suit;
  if (!cards.every((c) => c.suit === suit)) return false;

  const sorted = sortRunCards(cards);
  const values = sorted.map((c) => runValue(c.rank, sorted));
  for (let i = 1; i < values.length; i++) {
    if (values[i] !== values[i - 1] + 1) return false;
  }
  return true;
}

function sortRunCards(cards: Card[]): Card[] {
  const aceHigh = cards.some((c) => c.rank === 'K') && cards.some((c) => c.rank === 'A');
  const aceLow = cards.some((c) => c.rank === 'A') && cards.some((c) => c.rank === '2');
  const useAceHigh = aceHigh && !aceLow;

  return [...cards].sort((a, b) => {
    const va = runValue(a.rank, cards, useAceHigh);
    const vb = runValue(b.rank, cards, useAceHigh);
    return va - vb;
  });
}

function runValue(rank: Rank, all: Card[], forceAceHigh?: boolean): number {
  const aceHigh =
    forceAceHigh ??
    (all.some((c) => c.rank === 'K') && all.some((c) => c.rank === 'A') && !all.some((c) => c.rank === '2'));
  if (rank === 'A' && aceHigh) return 14;
  return RANK_VALUE[rank];
}

export function canAddToMeld(meldCards: Card[], kind: MeldKind, newCards: Card[]): boolean {
  if (newCards.length === 0) return false;
  const combined = [...meldCards, ...newCards];
  if (kind === 'set') {
    const rank = meldCards[0].rank;
    if (!newCards.every((c) => c.rank === rank)) return false;
    const suits = new Set(combined.map((c) => c.suit));
    return suits.size === combined.length && combined.length <= 4;
  }
  return isValidRun(combined);
}

export function openingPoints(cards: Card[]): number {
  let total = 0;
  for (const c of cards) {
    if (c.rank === 'A') total += 11;
    else if (['J', 'Q', 'K'].includes(c.rank)) total += 10;
    else total += Number(c.rank);
  }
  return total;
}

export const MIN_OPEN_POINTS = 30;

export function findCandidateMelds(hand: Card[]): Card[][] {
  const results: Card[][] = [];
  const n = hand.length;

  for (let size = 3; size <= Math.min(4, n); size++) {
    const combos = combinations(hand, size);
    for (const combo of combos) {
      if (classifyMeld(combo)) results.push(combo);
    }
  }

  for (let size = 3; size <= n; size++) {
    const combos = combinations(hand, size);
    for (const combo of combos) {
      if (isValidRun(combo)) results.push(combo);
    }
  }

  return dedupeMelds(results);
}

function dedupeMelds(melds: Card[][]): Card[][] {
  const seen = new Set<string>();
  const out: Card[][] = [];
  for (const m of melds) {
    const key = m
      .map((c) => c.id)
      .sort()
      .join(',');
    if (!seen.has(key)) {
      seen.add(key);
      out.push(m);
    }
  }
  return out;
}

function combinations<T>(arr: T[], k: number): T[][] {
  const res: T[][] = [];
  function backtrack(start: number, path: T[]) {
    if (path.length === k) {
      res.push([...path]);
      return;
    }
    for (let i = start; i < arr.length; i++) {
      path.push(arr[i]);
      backtrack(i + 1, path);
      path.pop();
    }
  }
  backtrack(0, []);
  return res;
}
