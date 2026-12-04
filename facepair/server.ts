import express from 'express';

export default function createFacePairApi() {
  const app = express();
  app.use(express.json());

  const secretKey = process.env.VOLTOM_SECRET_KEY;
  if (!secretKey) throw new Error('VOLTOM_SECRET_KEY is missing');

  const apiUrl = process.env.VITE_VOLTOM_API_URL ?? 'https://api.voltom.io';
  const endpoint = `${apiUrl.replace(/\/$/, '')}/facepair`;
  const headers = { authorization: `Bearer ${secretKey}` };
  const issuedIntents = new Set<string>();

  app.post('/facepair/intent', async (_req, res) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: '{}',
      cache: 'no-store',
    });

    const intent = await response.json();

    if (response.ok) issuedIntents.add(intent.id);

    res.status(response.status).json(intent);
  });

  app.post('/facepair/complete', async (req, res) => {
    const { resultId } = req.body;

    if (typeof resultId !== 'string' || !issuedIntents.has(resultId)) {
      res.status(403).json({ error: 'Unknown intent' });
      return;
    }

    const response = await fetch(`${endpoint}/${resultId}`, { headers, cache: 'no-store' });
    const outcome = await response.json();

    if (!response.ok) {
      res.status(response.status).json(outcome);
      return;
    }

    if (outcome.status !== 'resolved' || outcome.outcome !== 'pass') {
      res.status(403).json({ error: 'Operation did not pass', outcome });
      return;
    }

    issuedIntents.delete(resultId);
    res.json(outcome);
  });

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : String(error);

    res.status(500).json({ error: message });
  });

  return app;
}
