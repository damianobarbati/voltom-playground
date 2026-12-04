import express from 'express';

export default function createFaceBindApi() {
  const app = express();
  app.use(express.json());

  const secretKey = process.env.VOLTOM_SECRET_KEY;
  if (!secretKey) throw new Error('VOLTOM_SECRET_KEY is missing');

  const apiUrl = process.env.VITE_VOLTOM_API_URL ?? 'https://api.voltom.io';
  const endpoint = `${apiUrl.replace(/\/$/, '')}/facebind`;
  const headers = { authorization: `Bearer ${secretKey}` };
  const issuedIntents = new Map<string, string>();

  app.post('/facebind/intent', async (_req, res) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: '{}',
      cache: 'no-store',
    });

    const intent = await response.json();

    if (response.ok) issuedIntents.set(intent.id, intent.token);

    res.status(response.status).json(intent);
  });

  app.post('/facebind/outcome', async (req, res) => {
    const { id, token } = req.body;

    if (typeof id !== 'string' || typeof token !== 'string' || issuedIntents.get(id) !== token) {
      res.status(403).json({ message: 'Unknown intent' });
      return;
    }

    const response = await fetch(`${endpoint}/${id}`, { headers, cache: 'no-store' });
    const result = await response.json();

    if (!response.ok) {
      res.status(response.status).json(result);
      return;
    }

    if (result.status !== 'resolved') {
      res.status(409).json({ message: 'Match outcome is unavailable' });
      return;
    }

    issuedIntents.delete(id);

    res
      .set('cache-control', 'no-store')
      .json({ outcome: result.outcome, identity: result.outcome === 'pass' ? result.identity : null });
  });

  return app;
}
