import type { IdentityPayload } from '@voltom.io/sdk/facebind';
import VoltomFaceBind from '@voltom.io/sdk/facebind';
import { clientOptions, createIntent } from '../client.ts';

const button = document.querySelector<HTMLButtonElement>('#match');
const status = document.querySelector<HTMLParagraphElement>('#status');
const details = document.querySelector<HTMLDListElement>('#details');
if (!button || !status || !details) throw new Error('Missing FaceBind controls');

const facebind = new VoltomFaceBind(clientOptions);

const handleMatch = async () => {
  button.disabled = true;
  details.hidden = true;
  details.replaceChildren();

  try {
    delete status.dataset.state;
    status.textContent = 'Capture your face.';

    const intent = await createIntent({ product: 'facebind' });

    await facebind.begin(intent);

    const face = await facebind.acquireFace();

    if (face === null) {
      status.textContent = 'Verification cancelled.';
      return;
    }

    if (!face) throw new Error('Face capture failed');

    status.textContent = 'Capture your identity document.';

    const identityDocument = await facebind.acquireDocument();

    if (identityDocument === null) {
      status.textContent = 'Verification cancelled.';
      return;
    }

    if (!identityDocument) throw new Error('Document capture failed');

    status.textContent = 'Matching face to document.';

    const match = await facebind.match();

    if (match === null) {
      status.textContent = 'Verification cancelled.';
      return;
    }

    const response = await fetch('/api/facebind/outcome', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(intent),
    });

    const outcome: {
      outcome?: 'pass' | 'fail' | 'error';
      identity?: IdentityPayload | null;
      message?: string;
      code?: string;
    } = await response.json();

    if (!response.ok) throw new Error(outcome.message ?? outcome.code ?? 'Could not confirm the match');

    status.dataset.state = outcome.outcome === 'pass' ? 'success' : 'error';
    status.textContent = outcome.outcome === 'pass' ? 'Server confirmed the match.' : 'The match did not pass.';

    if (outcome.outcome === 'pass' && outcome.identity) {
      const { identity } = outcome;
      const birthDate = identity.holder.birth_date;

      const fields = [
        ['Document type', identity.document.type],
        ['Document number', identity.document.number],
        ['First name', identity.holder.first_name],
        ['Last name', identity.holder.last_name],
        ['Date of birth', birthDate && new Date(birthDate).toLocaleDateString(undefined, { timeZone: 'UTC' })],
      ] as const;

      for (const [label, value] of fields) {
        const term = document.createElement('dt');
        const description = document.createElement('dd');

        term.textContent = label;
        description.textContent = value || 'Unavailable';
        details.append(term, description);
      }

      details.hidden = false;
    }
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    button.disabled = false;
  }
};

button.onclick = handleMatch;

try {
  await facebind.prepare();
  status.textContent = 'Ready.';
  button.disabled = false;
} catch (error) {
  status.dataset.state = 'error';
  status.textContent = error instanceof Error ? error.message : String(error);
}
