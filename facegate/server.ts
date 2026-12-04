import { randomUUID } from 'node:crypto';
import express from 'express';

export default function createFaceGateApi() {
  const app = express();
  app.use(express.json());

  const secretKey = process.env.VOLTOM_SECRET_KEY;
  if (!secretKey) throw new Error('VOLTOM_SECRET_KEY is missing');

  const apiUrl = process.env.VITE_VOLTOM_API_URL ?? 'https://api.voltom.io';
  const endpoint = `${apiUrl.replace(/\/$/, '')}/facegate`;
  const headers = { authorization: `Bearer ${secretKey}` };
  const issuedIntents = new Map<string, string>();

  app.post('/facegate/intent', async (_req, res) => {
    const metadata = randomUUID();

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ metadata }),
      cache: 'no-store',
    });

    const intent = await response.json();

    if (response.ok) issuedIntents.set(intent.id, metadata);

    res.status(response.status).json(intent);
  });

  app.post('/facegate/outcome', async (req, res) => {
    const { resultId } = req.body;
    const metadata = issuedIntents.get(resultId);

    if (typeof resultId !== 'string' || metadata === undefined) {
      res.status(403).json({ error: 'Unknown intent' });
      return;
    }

    const response = await fetch(`${endpoint}/${resultId}`, { headers, cache: 'no-store' });

    const outcome = await response.json();

    if (!response.ok) {
      res.status(response.status).json(outcome);
      return;
    }

    if (outcome.status !== 'resolved' || outcome.metadata !== metadata || outcome.outcome !== 'pass') {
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
