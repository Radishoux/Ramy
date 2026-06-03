export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export const RANKS: Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];

export const RANK_VALUE: Record<Rank, number> = {
  A: 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
};

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  deckIndex: number;
}

export type MeldKind = 'set' | 'run';

export interface TableMeld {
  id: string;
  kind: MeldKind;
  cards: Card[];
  ownerId: string;
}

export type PlayerKind = 'human' | 'ai';

export interface Player {
  id: string;
  name: string;
  kind: PlayerKind;
  hand: Card[];
  hasOpened: boolean;
}

export type GamePhase = 'draw' | 'play' | 'discard' | 'ended';

export interface GameConfig {
  playerCount: number;
  deckCount: number;
  players: Array<{ id: string; name: string; kind: PlayerKind }>;
}

export interface GameState {
  id: string;
  config: GameConfig;
  players: Player[];
  currentPlayerIndex: number;
  phase: GamePhase;
  stock: Card[];
  discard: Card[];
  tableMelds: TableMeld[];
  winnerId: string | null;
  log: string[];
  drewThisTurn: boolean;
}

export type DrawSource = 'stock' | 'discard';

export interface LayMeldAction {
  cardIds: string[];
}

export interface AddToMeldAction {
  meldId: string;
  cardIds: string[];
}
