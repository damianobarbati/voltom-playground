import VoltomFaceKey from '@voltom.io/sdk/facekey';
import { clientOptions, createIntent } from '../client.ts';

const status = document.querySelector<HTMLParagraphElement>('#status');
const enrollButton = document.querySelector<HTMLButtonElement>('#enroll');
const unlockButton = document.querySelector<HTMLButtonElement>('#unlock');

const forgetButton = document.querySelector<HTMLButtonElement>('#forget');
const userId = document.querySelector<HTMLElement>('#user-id');
if (!status || !enrollButton || !unlockButton || !forgetButton || !userId) throw new Error('Missing FaceKey controls');

const facekey = new VoltomFaceKey(clientOptions);

const handleOperation = async (operation: 'enroll' | 'unlock' | 'forget') => {
  enrollButton.disabled = true;
  unlockButton.disabled = true;
  forgetButton.disabled = true;
  delete status.dataset.state;
  status.textContent = `${operation} in progress.`;

  try {
    if (operation === 'forget') {
      const response = await fetch('/api/facekey/forget', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identityId: userId.textContent }),
      });

      if (!response.ok) throw new Error('Server could not forget this identity');

      userId.textContent = '';
      status.dataset.state = 'success';
      status.textContent = 'Identity forgotten.';
      return;
    }

    const intent = await createIntent({ product: 'facekey', body: { action: operation } });
    const result = await facekey[operation](intent);

    if (result === null) {
      status.textContent = 'Operation cancelled.';
      return;
    }

    const response = await fetch(`/api/facekey/${operation}/complete`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ resultId: intent.id }),
    });

    if (!response.ok) throw new Error('Server did not confirm the operation');

    status.dataset.state = 'success';

    const outcome = await response.json();

    userId.textContent = outcome.identityId;
    status.textContent = `${operation}: completed and confirmed by the server.`;
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    enrollButton.disabled = false;
    unlockButton.disabled = false;
    forgetButton.disabled = !userId.textContent;
  }
};

const handleEnroll = () => handleOperation('enroll');
const handleUnlock = () => handleOperation('unlock');

const handleForget = () => handleOperation('forget');

forgetButton.onclick = handleForget;
enrollButton.onclick = handleEnroll;
unlockButton.onclick = handleUnlock;

try {
  await facekey.prepare();
  enrollButton.disabled = false;
  unlockButton.disabled = false;
  status.textContent = 'FaceKey is ready. Enroll before unlocking.';
} catch (error) {
  status.dataset.state = 'error';
  status.textContent = error instanceof Error ? error.message : String(error);
}
