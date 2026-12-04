import express from 'express';

export default function createFaceKeyApi() {
  const app = express();
  app.use(express.json());

  const secretKey = process.env.VOLTOM_SECRET_KEY;
  if (!secretKey) throw new Error('VOLTOM_SECRET_KEY is missing');

  const apiUrl = process.env.VITE_VOLTOM_API_URL ?? 'https://api.voltom.io';
  const endpoint = `${apiUrl.replace(/\/$/, '')}/facekey`;
  const headers = { authorization: `Bearer ${secretKey}` };
  const issuedIntents = new Map<string, { action: string; identityId?: string }>();
  let identityId: string | undefined;

  app.post('/facekey/intent', async (req, res) => {
    const { action } = req.body;

    if (typeof action !== 'string' || !['enroll', 'unlock'].includes(action)) {
      res.status(400).json({ error: 'Invalid action' });
      return;
    }

    if (action === 'unlock' && !identityId) {
      res.status(409).json({ message: 'Enroll before unlocking' });
      return;
    }

    const requestedIdentity = action === 'unlock' ? identityId : undefined;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ action, identityId: requestedIdentity }),
      cache: 'no-store',
    });

    const intent = await response.json();

    if (response.ok) issuedIntents.set(intent.id, { action, identityId: requestedIdentity });

    res.status(response.status).json(intent);
  });

  app.post('/facekey/:action/complete', async (req, res) => {
    const { resultId } = req.body;
    const action = req.params.action;

    const issued = issuedIntents.get(resultId);

    if (typeof resultId !== 'string' || typeof action !== 'string' || !issued || issued.action !== action) {
      res.status(403).json({ error: 'Unknown intent or unexpected action' });
      return;
    }

    const response = await fetch(`${endpoint}/${resultId}`, { headers, cache: 'no-store' });

    const outcome = await response.json();

    if (!response.ok) {
      res.status(response.status).json(outcome);
      return;
    }

    if (
      outcome.status !== 'resolved' ||
      outcome.outcome !== 'pass' ||
      outcome.action !== action ||
      typeof outcome.identityId !== 'string' ||
      (action === 'unlock' && outcome.identityId !== issued.identityId)
    ) {
      res.status(403).json({ error: 'Operation did not pass', outcome });
      return;
    }

    if (action === 'enroll') identityId = outcome.identityId;
    issuedIntents.delete(resultId);
    res.json(outcome);
  });

  app.delete('/facekey/forget', async (req, res) => {
    const target = identityId;

    if (!target || req.body?.identityId !== target) {
      res.status(409).json({ message: 'No matching demo identity' });
      return;
    }

    const response = await fetch(`${endpoint}/identity/${target}`, { method: 'DELETE', headers });

    if (!response.ok) {
      res.status(response.status).json({ message: 'Could not forget the identity' });
      return;
    }

    if (identityId === target) identityId = undefined;
    res.sendStatus(204);
  });

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : String(error);

    res.status(500).json({ error: message });
  });

  return app;
}
