export interface Card {
  id: string;
  suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
  rank: string;
  deckIndex: number;
}

export interface PlayerView {
  id: string;
  name: string;
  kind: 'human' | 'ai';
  handCount: number;
  hand?: Card[];
  hasOpened: boolean;
  isCurrent: boolean;
}

export interface TableMeld {
  id: string;
  kind: 'set' | 'run';
  cards: Card[];
  ownerId: string;
}

export interface GameView {
  id: string;
  phase: 'draw' | 'play' | 'discard' | 'ended';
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

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<T>;
}

export async function createGame(
  playerCount: number,
  deckCount: number,
  playerName: string,
): Promise<GameView> {
  const data = await post<{ game: GameView }>('/api/games', {
    playerCount,
    deckCount,
    playerName,
  });
  return data.game;
}

export async function fetchGame(id: string): Promise<GameView> {
  const res = await fetch(`/api/games/${id}`);
  if (!res.ok) throw new Error('Partie introuvable');
  const data = (await res.json()) as { game: GameView };
  return data.game;
}

export async function draw(gameId: string, source: 'stock' | 'discard'): Promise<GameView> {
  const data = await post<{ game: GameView }>(`/api/games/${gameId}/draw`, { source });
  return data.game;
}

export async function layMeld(gameId: string, cardIds: string[]): Promise<GameView> {
  const data = await post<{ game: GameView }>(`/api/games/${gameId}/lay-meld`, {
    playerId: 'human',
    cardIds,
  });
  return data.game;
}

export async function addToMeld(
  gameId: string,
  meldId: string,
  cardIds: string[],
): Promise<GameView> {
  const data = await post<{ game: GameView }>(`/api/games/${gameId}/add-to-meld`, {
    playerId: 'human',
    meldId,
    cardIds,
  });
  return data.game;
}

export async function discardCard(gameId: string, cardId: string): Promise<GameView> {
  const data = await post<{ game: GameView }>(`/api/games/${gameId}/discard`, {
    playerId: 'human',
    cardId,
  });
  return data.game;
}

export async function recommendDecks(players: number): Promise<number> {
  const res = await fetch(`/api/decks/recommend?players=${players}`);
  const data = (await res.json()) as { deckCount: number };
  return data.deckCount;
}
