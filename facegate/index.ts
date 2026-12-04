import VoltomFaceGate from '@voltom.io/sdk/facegate';
import { clientOptions, createIntent } from '../client.ts';

const button = document.querySelector<HTMLButtonElement>('#protected-action');
const status = document.querySelector<HTMLParagraphElement>('#status');
if (!button || !status) throw new Error('Missing FaceGate controls');

const facegate = new VoltomFaceGate(clientOptions);

const handleCheck = async () => {
  button.disabled = true;
  delete status.dataset.state;
  status.textContent = 'Checking your face.';

  try {
    const intent = await createIntent({ product: 'facegate' });
    const result = await facegate.check(intent);

    if (result === null) {
      status.textContent = 'Check cancelled.';
      return;
    }

    const response = await fetch('/api/facegate/outcome', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ resultId: intent.id }),
    });

    if (!response.ok) throw new Error('Server did not approve the action');

    status.dataset.state = 'success';
    status.textContent = 'Server confirmed the check. The demo action is approved.';
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    button.disabled = false;
  }
};

button.onclick = handleCheck;

try {
  await facegate.prepare();
  button.disabled = false;
  status.textContent = 'FaceGate is ready.';
} catch (error) {
  status.dataset.state = 'error';
  status.textContent = error instanceof Error ? error.message : String(error);
}
