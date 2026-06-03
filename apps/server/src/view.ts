import type { Card, GameState, Player, TableMeld } from '@ramy/game';

export interface PlayerView {
  id: string;
  name: string;
  kind: 'human' | 'ai';
  handCount: number;
  hand?: Card[];
  hasOpened: boolean;
  isCurrent: boolean;
}

export interface GameView {
  id: string;
  phase: GameState['phase'];
  playerCount: number;
  deckCount: number;
  players: PlayerView[];
  currentPlayerIndex: number;
  stockCount: number;
  topDiscard: Card | null;
  discardCount: number;
  tableMelds: TableMeld[];
  winnerId: string | null;
  log: string[];
  drewThisTurn: boolean;
  humanId: string;
}

export function toGameView(state: GameState, viewerId = 'human'): GameView {
  const players: PlayerView[] = state.players.map((p: Player, i: number) => ({
    id: p.id,
    name: p.name,
    kind: p.kind,
    handCount: p.hand.length,
    hand: p.id === viewerId ? p.hand : undefined,
    hasOpened: p.hasOpened,
    isCurrent: i === state.currentPlayerIndex,
  }));

  return {
    id: state.id,
    phase: state.phase,
    playerCount: state.config.playerCount,
    deckCount: state.config.deckCount,
    players,
    currentPlayerIndex: state.currentPlayerIndex,
    stockCount: state.stock.length,
    topDiscard: state.discard[state.discard.length - 1] ?? null,
    discardCount: state.discard.length,
    tableMelds: state.tableMelds,
    winnerId: state.winnerId,
    log: state.log.slice(-8),
    drewThisTurn: state.drewThisTurn,
    humanId: 'human',
  };
}
