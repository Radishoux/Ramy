import {
  addToMeld,
  discard,
  drawCard,
  getLegalMelds,
  layMeld,
  skipToDiscard,
} from './game';
import { canAddToMeld, openingPoints } from './melds';
import type { Card, GameState } from './types';

function cardScore(c: Card): number {
  if (c.rank === 'A') return 11;
  if (['K', 'Q', 'J'].includes(c.rank)) return 10;
  return Number(c.rank);
}

function pickDiscard(hand: Card[]): string {
  const sorted = [...hand].sort((a, b) => cardScore(b) - cardScore(a));
  return sorted[0].id;
}

export function runAiTurn(state: GameState): GameState {
  let s = state;
  const player = s.players[s.currentPlayerIndex];
  if (player.kind !== 'ai' || s.phase === 'ended' || s.winnerId) return s;

  const topDiscard = s.discard[s.discard.length - 1];
  const wouldHelp = topDiscard
    ? getLegalMelds(
        {
          ...s,
          players: s.players.map((p) =>
            p.id === player.id ? { ...p, hand: [...p.hand, topDiscard] } : p,
          ),
        },
        player.id,
      ).length > 0
    : false;

  s = drawCard(s, wouldHelp ? 'discard' : 'stock');
  if (s.phase !== 'play') return s;

  const playerAfterDraw = s.players[s.currentPlayerIndex];

  if (!playerAfterDraw.hasOpened) {
    const melds = getLegalMelds(s, playerAfterDraw.id);
    if (melds.length > 0) {
      const best = melds.sort((a, b) => openingPoints(b) - openingPoints(a))[0];
      s = layMeld(s, playerAfterDraw.id, { cardIds: best.map((c) => c.id) });
    }
  } else {
    const melds = getLegalMelds(s, playerAfterDraw.id);
    for (const m of melds) {
      s = layMeld(s, playerAfterDraw.id, { cardIds: m.map((c) => c.id) });
      if (s.winnerId) return s;
    }

    for (const meld of s.tableMelds) {
      const addable = playerAfterDraw.hand.filter((c) =>
        canAddToMeld(meld.cards, meld.kind, [c]),
      );
      if (addable.length > 0) {
        s = addToMeld(s, playerAfterDraw.id, {
          meldId: meld.id,
          cardIds: [addable[0].id],
        });
        if (s.winnerId) return s;
      }
    }
  }

  if (s.winnerId) return s;

  s = skipToDiscard(s, playerAfterDraw.id);
  const updated = s.players[s.currentPlayerIndex];
  if (updated.hand.length === 0) return s;
  const discardId = pickDiscard(updated.hand);
  return discard(s, playerAfterDraw.id, discardId);
}

export function processAiChain(state: GameState, maxSteps = 12): GameState {
  let s = state;
  for (let i = 0; i < maxSteps; i++) {
    const cur = s.players[s.currentPlayerIndex];
    if (cur.kind !== 'ai' || s.phase === 'ended') break;
    const next = runAiTurn(s);
    if (next === s) break;
    s = next;
  }
  return s;
}
