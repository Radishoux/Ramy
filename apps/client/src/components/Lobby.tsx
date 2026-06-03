import { useEffect, useState } from 'react';
import { recommendDecks } from '../api';

interface Props {
  onStart: (playerCount: number, deckCount: number, name: string) => void;
  loading: boolean;
}

export function Lobby({ onStart, loading }: Props) {
  const [playerCount, setPlayerCount] = useState(4);
  const [deckCount, setDeckCount] = useState(2);
  const [name, setName] = useState('Vous');

  useEffect(() => {
    recommendDecks(playerCount).then(setDeckCount);
  }, [playerCount]);

  return (
    <div className="lobby panel">
      <h1>Ramy</h1>
      <p className="tagline">Rami français — jouez contre l&apos;IA (2 à 6 joueurs)</p>

      <label>
        Votre pseudo
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
      </label>

      <label>
        Nombre de joueurs (vous + IA)
        <input
          type="range"
          min={2}
          max={6}
          value={playerCount}
          onChange={(e) => setPlayerCount(Number(e.target.value))}
        />
        <span className="range-value">{playerCount}</span>
      </label>

      <label>
        Jeux de 52 cartes
        <input
          type="range"
          min={1}
          max={4}
          value={deckCount}
          onChange={(e) => setDeckCount(Number(e.target.value))}
        />
        <span className="range-value">{deckCount}</span>
      </label>

      <p className="hint">
        Ouverture : 30 pts minimum. Brelans (même valeur) ou suites (même couleur).
      </p>

      <button type="button" className="primary" disabled={loading} onClick={() => onStart(playerCount, deckCount, name)}>
        {loading ? 'Préparation…' : 'Commencer la partie'}
      </button>

      <footer className="roadmap">
        <strong>Bientôt</strong> — comptes, ELO, parties classées en ligne
      </footer>
    </div>
  );
}
