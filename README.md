# VOLTOM SDK playgrounds

[VOLTOM](https://voltom.io) helps apps verify identity with a camera. Its SDKs check that a person is present, let users sign in with their face, and match a live face to a photo or ID.

Open a browser example to see the SDK calls.
Open its server example to see how to authorize a request and confirm the result.

| SDK      | Example                                                     | Flow                                                      |
| -------- | ----------------------------------------------------------- | --------------------------------------------------------- |
| FaceGate | [Browser](facegate/index.ts) · [Server](facegate/server.ts) | Check liveness before an action                           |
| FaceKey  | [Browser](facekey/index.ts) · [Server](facekey/server.ts)   | Enroll a demo user, then unlock                           |
| FacePair | [Browser](facepair/index.ts) · [Server](facepair/server.ts) | Select a reference photo, capture a face, then match them |
| FaceBind | [Browser](facebind/index.ts) · [Server](facebind/server.ts) | Capture a face, capture an ID, then match them            |

See the [VOLTOM documentation](https://voltom.io/documentation) for the full SDK reference.

For either setup, copy `sample.env` to `.env` in the project root. Set `VITE_VOLTOM_CLIENT_KEY` and `VOLTOM_SECRET_KEY` to your own keys from [voltom.io](https://voltom.io).

## StackBlitz

[Open the playgrounds in StackBlitz](https://stackblitz.com/github/damianobarbati/voltom-playground). After you set your keys, restart the dev server. Open the preview in a new tab so the browser can access your camera.

## Local

Clone the repository and set your keys. From the project root, run:

```sh
pnpm install
pnpm dev
```

Open the URL Vite prints and select an SDK.
