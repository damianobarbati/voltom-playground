declare global {
  interface ImportMetaEnv {
    VITE_VOLTOM_CLIENT_KEY: string;
    VITE_VOLTOM_API_URL?: string;
    VITE_VOLTOM_SDK_URL?: string;
  }
}

type Intent = { id: string; token: string };

export const clientOptions = {
  apiUrl: import.meta.env.VITE_VOLTOM_API_URL,
  clientKey: import.meta.env.VITE_VOLTOM_CLIENT_KEY,
  sdkUrl: import.meta.env.VITE_VOLTOM_SDK_URL,
};

export const createIntent = async ({ product, body = {} }: { product: string; body?: Record<string, string> }) => {
  const response = await fetch(`/api/${product}/intent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  const intent: Intent & { error?: string; message?: string; code?: string } = await response.json();

  if (!response.ok) throw new Error(intent.message ?? intent.error ?? intent.code ?? 'Could not create the intent');
  return intent;
};
