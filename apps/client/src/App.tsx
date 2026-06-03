import { useCallback, useEffect, useState } from 'react';
import {
  addToMeld,
  createGame,
  discardCard,
  draw,
  fetchGame,
  layMeld,
  type GameView,
} from './api';
import { GameTable } from './components/GameTable';
import { Lobby } from './components/Lobby';

export default function App() {
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [game, setGame] = useState<GameView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (fn: () => Promise<GameView>) => {
    setBusy(true);
    setError(null);
    try {
      const g = await fn();
      setGame(g);
      setScreen('game');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setBusy(false);
    }
  }, []);

  const start = (playerCount: number, deckCount: number, name: string) =>
    run(() => createGame(playerCount, deckCount, name));

  const refresh = useCallback(() => {
    if (!game) return;
    run(() => fetchGame(game.id));
  }, [game, run]);

  useEffect(() => {
    if (!game || screen !== 'game') return;
    const human = game.players.find((p) => p.id === game.humanId);
    const aiTurn = human && !human.isCurrent && game.phase !== 'ended';
    if (!aiTurn) return;
    const t = setInterval(() => {
      fetchGame(game.id).then(setGame).catch(() => {});
    }, 1200);
    return () => clearInterval(t);
  }, [game, screen]);

  return (
    <div className="app">
      <div className="bg-pattern" />
      {error && <div className="error-toast">{error}</div>}

      {screen === 'lobby' && <Lobby onStart={start} loading={busy} />}

      {screen === 'game' && game && (
        <GameTable
          game={game}
          busy={busy}
          onDraw={(source) => run(() => draw(game.id, source))}
          onLayMeld={(cardIds) => run(() => layMeld(game.id, cardIds))}
          onAddToMeld={(meldId, cardIds) => run(() => addToMeld(game.id, meldId, cardIds))}
          onDiscard={(cardId) => run(() => discardCard(game.id, cardId))}
          onNewGame={() => {
            setGame(null);
            setScreen('lobby');
          }}
          onRefresh={refresh}
        />
      )}
    </div>
  );
}
