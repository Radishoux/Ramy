import type { Card } from '../api';

const SUIT_SYMBOL: Record<Card['suit'], string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const RED: Card['suit'][] = ['hearts', 'diamonds'];

interface Props {
  card: Card;
  selected?: boolean;
  small?: boolean;
  faceDown?: boolean;
  onClick?: () => void;
}

export function PlayingCard({ card, selected, small, faceDown, onClick }: Props) {
  const red = !faceDown && RED.includes(card.suit);
  return (
    <button
      type="button"
      className={`playing-card ${small ? 'small' : ''} ${selected ? 'selected' : ''} ${faceDown ? 'back' : ''}`}
      onClick={onClick}
      disabled={!onClick}
    >
      {faceDown ? (
        <span className="card-back-pattern">R</span>
      ) : (
        <>
          <span className={`rank ${red ? 'red' : ''}`}>{card.rank}</span>
          <span className={`suit ${red ? 'red' : ''}`}>{SUIT_SYMBOL[card.suit]}</span>
        </>
      )}
    </button>
  );
}
