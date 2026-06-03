import {
  cardsPerPlayer,
  createDeck,
  shuffle,
  sortHand,
} from './deck';
import {
  canAddToMeld,
  classifyMeld,
  findCandidateMelds,
  MIN_OPEN_POINTS,
  openingPoints,
} from './melds';
import type {
  AddToMeldAction,
  Card,
  DrawSource,
  GameConfig,
  GamePhase,
  GameState,
  LayMeldAction,
  Player,
  TableMeld,
} from './types';

let meldCounter = 0;
function nextMeldId(): string {
  meldCounter += 1;
  return `meld-${meldCounter}`;
}

export function createGame(id: string, config: GameConfig): GameState {
  meldCounter = 0;
  const deck = shuffle(createDeck(config.deckCount));
  const perPlayer = cardsPerPlayer(config.playerCount);

  const players: Player[] = config.players.map((p) => ({
    id: p.id,
    name: p.name,
    kind: p.kind,
    hand: [],
    hasOpened: false,
  }));

  let idx = 0;
  for (let round = 0; round < perPlayer; round++) {
    for (const player of players) {
      player.hand.push(deck[idx]);
      idx++;
    }
  }

  for (const player of players) {
    player.hand = sortHand(player.hand);
  }

  const stock = deck.slice(idx);
  const firstDiscard = stock.pop()!;

  return {
    id,
    config,
    players,
    currentPlayerIndex: 0,
    phase: 'draw',
    stock,
    discard: [firstDiscard],
    tableMelds: [],
    winnerId: null,
    log: ['La partie commence. Piochez une carte.'],
    drewThisTurn: false,
  };
}

function currentPlayer(state: GameState): Player {
  return state.players[state.currentPlayerIndex];
}

function removeCardsFromHand(hand: Card[], ids: string[]): Card[] {
  const set = new Set(ids);
  return hand.filter((c) => !set.has(c.id));
}

function takeCardsFromHand(hand: Card[], ids: string[]): { taken: Card[]; rest: Card[] } {
  const set = new Set(ids);
  const taken: Card[] = [];
  const rest: Card[] = [];
  for (const c of hand) {
    if (set.has(c.id)) taken.push(c);
    else rest.push(c);
  }
  return { taken, rest };
}

export function publicState(state: GameState, viewerId: string): GameState {
  return {
    ...state,
    players: state.players.map((p) => ({
      ...p,
      hand:
        p.id === viewerId
          ? p.hand
          : p.hand.map(() => ({ id: 'hidden', suit: 'spades', rank: '2', deckIndex: 0 } as Card)),
    })),
    stock: state.stock.map(() => ({ id: 'hidden', suit: 'spades', rank: '2', deckIndex: 0 } as Card)),
  };
}

export function drawCard(state: GameState, source: DrawSource): GameState {
  if (state.phase !== 'draw' || state.winnerId) return state;
  const player = currentPlayer(state);
  const next = { ...state, players: state.players.map((p) => ({ ...p, hand: [...p.hand] })) };
  const p = next.players[next.currentPlayerIndex];

  if (source === 'stock') {
    if (next.stock.length === 0) {
      if (next.discard.length <= 1) return state;
      const top = next.discard.pop()!;
      next.stock = shuffle([...next.discard]);
      next.discard = [top];
    }
    const card = next.stock.pop()!;
    p.hand = sortHand([...p.hand, card]);
    next.log = [...next.log, `${p.name} pioche.`];
  } else {
    const card = next.discard.pop();
    if (!card) return state;
    p.hand = sortHand([...p.hand, card]);
    next.log = [...next.log, `${p.name} prend la défausse.`];
  }

  next.phase = 'play';
  next.drewThisTurn = true;
  return next;
}

export function layMeld(state: GameState, playerId: string, action: LayMeldAction): GameState {
  if (state.phase !== 'play' || state.winnerId) return state;
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex !== state.currentPlayerIndex) return state;

  const player = state.players[playerIndex];
  const { taken, rest } = takeCardsFromHand(player.hand, action.cardIds);
  if (taken.length !== action.cardIds.length) return state;

  const kind = classifyMeld(taken);
  if (!kind) return state;

  const points = openingPoints(taken);
  if (!player.hasOpened && points < MIN_OPEN_POINTS) return state;

  const next = cloneState(state);
  const p = next.players[playerIndex];
  p.hand = sortHand(rest);
  if (!p.hasOpened) {
    p.hasOpened = true;
    next.log = [...next.log, `${p.name} pose (${points} pts).`];
  } else {
    next.log = [...next.log, `${p.name} pose un jeu.`];
  }

  const meld: TableMeld = {
    id: nextMeldId(),
    kind,
    cards: taken,
    ownerId: playerId,
  };
  next.tableMelds = [...next.tableMelds, meld];

  if (p.hand.length === 0) return endGame(next, playerId);
  return next;
}

export function addToMeld(
  state: GameState,
  playerId: string,
  action: AddToMeldAction,
): GameState {
  if (state.phase !== 'play' || state.winnerId) return state;
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex !== state.currentPlayerIndex) return state;

  const player = state.players[playerIndex];
  if (!player.hasOpened) return state;

  const meld = state.tableMelds.find((m) => m.id === action.meldId);
  if (!meld) return state;

  const { taken, rest } = takeCardsFromHand(player.hand, action.cardIds);
  if (taken.length !== action.cardIds.length) return state;
  if (!canAddToMeld(meld.cards, meld.kind, taken)) return state;

  const next = cloneState(state);
  const p = next.players[playerIndex];
  p.hand = sortHand(rest);
  next.tableMelds = next.tableMelds.map((m) =>
    m.id === action.meldId ? { ...m, cards: [...m.cards, ...taken] } : m,
  );
  next.log = [...next.log, `${p.name} complète un jeu.`];

  if (p.hand.length === 0) return endGame(next, playerId);
  return next;
}

export function discard(state: GameState, playerId: string, cardId: string): GameState {
  if ((state.phase !== 'play' && state.phase !== 'discard') || state.winnerId) return state;
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex !== state.currentPlayerIndex) return state;
  if (!state.drewThisTurn) return state;

  const player = state.players[playerIndex];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card) return state;
  if (player.hand.length <= 1) return state;

  const next = cloneState(state);
  const p = next.players[playerIndex];
  p.hand = sortHand(removeCardsFromHand(p.hand, [cardId]));
  next.discard = [...next.discard, card];
  next.log = [...next.log, `${p.name} défausse.`];

  if (p.hand.length === 0) return endGame(next, playerId);

  next.currentPlayerIndex = (next.currentPlayerIndex + 1) % next.players.length;
  next.phase = 'draw';
  next.drewThisTurn = false;
  const nextName = next.players[next.currentPlayerIndex].name;
  next.log = [...next.log, `Tour de ${nextName}.`];
  return next;
}

export function skipToDiscard(state: GameState, playerId: string): GameState {
  if (state.phase !== 'play' || state.winnerId) return state;
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex !== state.currentPlayerIndex) return state;
  const next = cloneState(state);
  next.phase = 'discard';
  return next;
}

function endGame(state: GameState, winnerId: string): GameState {
  const next = cloneState(state);
  next.winnerId = winnerId;
  next.phase = 'ended';
  const name = next.players.find((p) => p.id === winnerId)?.name ?? winnerId;
  next.log = [...next.log, `${name} gagne la partie !`];
  return next;
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p, hand: [...p.hand] })),
    stock: [...state.stock],
    discard: [...state.discard],
    tableMelds: state.tableMelds.map((m) => ({ ...m, cards: [...m.cards] })),
    log: [...state.log],
  };
}

export function getLegalMelds(state: GameState, playerId: string): Card[][] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return [];
  const candidates = findCandidateMelds(player.hand);
  if (!player.hasOpened) {
    return candidates.filter((c) => openingPoints(c) >= MIN_OPEN_POINTS);
  }
  return candidates;
}

export function isHumanTurn(state: GameState): boolean {
  return currentPlayer(state).kind === 'human';
}
