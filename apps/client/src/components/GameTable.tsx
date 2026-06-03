import { useMemo, useState } from 'react';
import type { Card, GameView } from '../api';
import { PlayingCard } from './PlayingCard';

interface Props {
  game: GameView;
  busy: boolean;
  onDraw: (source: 'stock' | 'discard') => void;
  onLayMeld: (cardIds: string[]) => void;
  onAddToMeld: (meldId: string, cardIds: string[]) => void;
  onDiscard: (cardId: string) => void;
  onNewGame: () => void;
  onRefresh: () => void;
}

export function GameTable({
  game,
  busy,
  onDraw,
  onLayMeld,
  onAddToMeld,
  onDiscard,
  onNewGame,
  onRefresh,
}: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const human = game.players.find((p) => p.id === game.humanId);
  const hand = human?.hand ?? [];
  const isMyTurn = human?.isCurrent ?? false;
  const canAct = isMyTurn && !busy && game.phase !== 'ended';

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const opponents = useMemo(
    () => game.players.filter((p) => p.id !== game.humanId),
    [game.players, game.humanId],
  );

  const selectedCards = hand.filter((c) => selected.includes(c.id));

  const clearSelection = () => setSelected([]);

  return (
    <div className="table">
      <header className="table-header">
        <div>
          <h2>Partie</h2>
          <span className="meta">
            {game.deckCount} jeu(x) · {game.playerCount} joueurs
          </span>
        </div>
        <div className="header-actions">
          <button type="button" className="ghost" onClick={onRefresh} disabled={busy}>
            Actualiser
          </button>
          <button type="button" className="ghost" onClick={onNewGame}>
            Nouvelle partie
          </button>
        </div>
      </header>

      <div className="opponents">
        {opponents.map((p) => (
          <div key={p.id} className={`opponent ${p.isCurrent ? 'active' : ''}`}>
            <span className="name">{p.name}</span>
            <span className="cards">{p.handCount} cartes</span>
            {p.hasOpened && <span className="badge">Ouvert</span>}
            {p.isCurrent && <span className="turn">À jouer</span>}
          </div>
        ))}
      </div>

      <div className="center">
        <div className="pile" onClick={() => canAct && game.phase === 'draw' && onDraw('stock')}>
          <PlayingCard
            card={{ id: 'x', suit: 'spades', rank: '2', deckIndex: 0 }}
            faceDown
            small
          />
          <span className="pile-label">Pioche ({game.stockCount})</span>
        </div>

        <div
          className="pile discard-pile"
          onClick={() => canAct && game.phase === 'draw' && game.topDiscard && onDraw('discard')}
        >
          {game.topDiscard ? (
            <PlayingCard card={game.topDiscard} small />
          ) : (
            <div className="empty-discard" />
          )}
          <span className="pile-label">Défausse</span>
        </div>
      </div>

      <div className="melds">
        {game.tableMelds.length === 0 ? (
          <p className="melds-empty">Aucun jeu posé sur la table</p>
        ) : (
          game.tableMelds.map((m) => (
            <div key={m.id} className="meld-row">
              <span className="meld-type">{m.kind === 'set' ? 'Brelan' : 'Suite'}</span>
              <div className="meld-cards">
                {m.cards.map((c) => (
                  <PlayingCard key={c.id} card={c} small />
                ))}
              </div>
              {canAct && game.phase === 'play' && game.drewThisTurn && selected.length > 0 && (
                <button
                  type="button"
                  className="ghost small-btn"
                  onClick={() => {
                    onAddToMeld(m.id, selected);
                    clearSelection();
                  }}
                >
                  Ajouter
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="log panel-inline">
        {game.log.map((line, i) => (
          <p key={`${line}-${i}`}>{line}</p>
        ))}
      </div>

      {game.winnerId && (
        <div className="winner-banner">
          {game.winnerId === game.humanId
            ? 'Vous avez gagné !'
            : `${game.players.find((p) => p.id === game.winnerId)?.name} a gagné`}
        </div>
      )}

      <div className="hand-area">
        <div className="hand-status">
          <span className={`you ${isMyTurn ? 'active' : ''}`}>{human?.name ?? 'Vous'}</span>
          {human?.hasOpened && <span className="badge">Ouvert</span>}
          <span className="phase-label">
            {game.phase === 'draw' && isMyTurn && 'Piochez'}
            {game.phase === 'play' && isMyTurn && game.drewThisTurn && 'Posez ou défaussez'}
            {game.phase === 'ended' && 'Partie terminée'}
            {!isMyTurn && game.phase !== 'ended' && "Tour de l'adversaire…"}
          </span>
        </div>

        <div className="hand">
          {hand.map((c: Card) => (
            <PlayingCard
              key={c.id}
              card={c}
              selected={selected.includes(c.id)}
              onClick={() => canAct && game.phase !== 'draw' && toggle(c.id)}
            />
          ))}
        </div>

        <div className="actions">
          {canAct && game.phase === 'play' && game.drewThisTurn && selected.length >= 3 && (
            <button
              type="button"
              className="primary"
              onClick={() => {
                onLayMeld(selected);
                clearSelection();
              }}
            >
              Poser ({selected.length})
            </button>
          )}
          {canAct && game.phase === 'play' && game.drewThisTurn && selected.length === 1 && (
            <button
              type="button"
              className="danger"
              onClick={() => {
                onDiscard(selected[0]);
                clearSelection();
              }}
            >
              Défausser
            </button>
          )}
          {selected.length > 0 && (
            <button type="button" className="ghost" onClick={clearSelection}>
              Annuler sélection
            </button>
          )}
        </div>
        {selectedCards.length > 0 && (
          <p className="selection-hint">{selectedCards.map((c) => c.rank + SUIT(c.suit)).join(' · ')}</p>
        )}
      </div>
    </div>
  );
}

function SUIT(s: Card['suit']): string {
  return { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' }[s];
}
