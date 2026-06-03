import {
  addToMeld,
  createGame,
  discard,
  drawCard,
  layMeld,
  processAiChain,
  recommendedDeckCount,
  type GameConfig,
  type GameState,
} from '@ramy/game';

const games = new Map<string, GameState>();

export function listGames(): string[] {
  return [...games.keys()];
}

export function getGame(id: string): GameState | undefined {
  return games.get(id);
}

export function createNewGame(
  playerCount: number,
  humanName: string,
  deckCount?: number,
): GameState {
  const id = crypto.randomUUID();
  const decks = deckCount ?? recommendedDeckCount(playerCount);
  const players: GameConfig['players'] = [
    { id: 'human', name: humanName || 'Vous', kind: 'human' },
  ];
  const aiNames = ['Léa', 'Marc', 'Sofia', 'Noah', 'Emma'];
  for (let i = 1; i < playerCount; i++) {
    players.push({
      id: `ai-${i}`,
      name: aiNames[i - 1] ?? `IA ${i}`,
      kind: 'ai',
    });
  }

  let state = createGame(id, { playerCount, deckCount: decks, players });
  state = processAiChain(state);
  games.set(id, state);
  return state;
}

export function saveGame(state: GameState): GameState {
  let s = processAiChain(state);
  games.set(s.id, s);
  return s;
}

export function applyDraw(id: string, source: 'stock' | 'discard'): GameState | null {
  const g = games.get(id);
  if (!g) return null;
  return saveGame(drawCard(g, source));
}

export function applyLayMeld(id: string, playerId: string, cardIds: string[]): GameState | null {
  const g = games.get(id);
  if (!g) return null;
  return saveGame(layMeld(g, playerId, { cardIds }));
}

export function applyAddToMeld(
  id: string,
  playerId: string,
  meldId: string,
  cardIds: string[],
): GameState | null {
  const g = games.get(id);
  if (!g) return null;
  return saveGame(addToMeld(g, playerId, { meldId, cardIds }));
}

export function applyDiscard(id: string, playerId: string, cardId: string): GameState | null {
  const g = games.get(id);
  if (!g) return null;
  return saveGame(discard(g, playerId, cardId));
}
