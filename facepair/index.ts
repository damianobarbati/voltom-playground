import VoltomFacePair from '@voltom.io/sdk/facepair';
import { clientOptions, createIntent } from '../client.ts';

const button = document.querySelector<HTMLButtonElement>('#match');
const reference = document.querySelector<HTMLInputElement>('#reference');
const status = document.querySelector<HTMLElement>('#status');
if (!button || !reference || !status) throw new Error('Missing FacePair controls');

const facePair = new VoltomFacePair(clientOptions);

const handleMatch = () => reference.click();

const handleReferenceChange = async () => {
  const file = reference.files?.[0];
  if (!file) return;

  button.disabled = true;

  try {
    delete status.dataset.state;
    status.textContent = 'Preparing reference.';

    const intent = await createIntent({ product: 'facepair' });

    await facePair.begin(intent);

    const acquisition = await facePair.acquireReference(file);

    if (acquisition === null) {
      status.textContent = 'Verification cancelled.';
      return;
    }

    if (!acquisition) throw new Error('Reference capture failed');

    status.textContent = 'Capture your face.';

    const face = await facePair.acquireFace();

    if (face === null) {
      status.textContent = 'Verification cancelled.';
      return;
    }

    if (!face) throw new Error('Face capture failed');

    status.textContent = 'Matching face to reference.';

    const result = await facePair.match();

    if (result === null) {
      status.textContent = 'Verification cancelled.';
      return;
    }

    const response = await fetch('/api/facepair/complete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ resultId: intent.id }),
    });

    if (!response.ok) throw new Error('Server did not confirm the match');
    status.dataset.state = 'success';
    status.textContent = 'Server confirmed the match.';
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    reference.value = '';
    button.disabled = false;
  }
};

button.onclick = handleMatch;
reference.onchange = handleReferenceChange;

try {
  await facePair.prepare();
  button.disabled = false;
  status.textContent = 'Ready.';
} catch (error) {
  status.dataset.state = 'error';
  status.textContent = error instanceof Error ? error.message : String(error);
}
