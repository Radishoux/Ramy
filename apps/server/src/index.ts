import { recommendedDeckCount } from '@ramy/game';
import {
  applyAddToMeld,
  applyDiscard,
  applyDraw,
  applyLayMeld,
  createNewGame,
  getGame,
} from './store';
import { toGameView } from './view';

const PORT = Number(process.env.PORT ?? 3001);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(req.url);

    if (url.pathname === '/api/health') {
      return json({ ok: true, service: 'ramy-server' });
    }

    if (url.pathname === '/api/decks/recommend' && req.method === 'GET') {
      const count = Number(url.searchParams.get('players') ?? '2');
      return json({ deckCount: recommendedDeckCount(count) });
    }

    if (url.pathname === '/api/games' && req.method === 'POST') {
      const body = (await req.json()) as {
        playerCount?: number;
        deckCount?: number;
        playerName?: string;
      };
      const playerCount = Math.min(6, Math.max(2, body.playerCount ?? 2));
      const state = createNewGame(playerCount, body.playerName ?? 'Vous', body.deckCount);
      return json({ game: toGameView(state) });
    }

    const match = url.pathname.match(/^\/api\/games\/([^/]+)$/);
    if (match && req.method === 'GET') {
      const state = getGame(match[1]);
      if (!state) return json({ error: 'Partie introuvable' }, 404);
      return json({ game: toGameView(state) });
    }

    const actionMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/(.+)$/);
    if (actionMatch && req.method === 'POST') {
      const gameId = actionMatch[1];
      const action = actionMatch[2];
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

      let state;
      switch (action) {
        case 'draw':
          state = applyDraw(gameId, body.source as 'stock' | 'discard');
          break;
        case 'lay-meld':
          state = applyLayMeld(gameId, String(body.playerId ?? 'human'), body.cardIds as string[]);
          break;
        case 'add-to-meld':
          state = applyAddToMeld(
            gameId,
            String(body.playerId ?? 'human'),
            String(body.meldId),
            body.cardIds as string[],
          );
          break;
        case 'discard':
          state = applyDiscard(gameId, String(body.playerId ?? 'human'), String(body.cardId));
          break;
        default:
          return json({ error: 'Action inconnue' }, 400);
      }

      if (!state) return json({ error: 'Partie introuvable' }, 404);
      return json({ game: toGameView(state) });
    }

    return json({ error: 'Not found' }, 404);
  },
});

console.log(`Ramy server http://localhost:${PORT}`);
