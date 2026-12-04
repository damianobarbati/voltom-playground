/// <reference types="vite/client" />

import tailwindcss from '@tailwindcss/vite';
import express from 'express';
import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite';
import createFaceBindApi from './facebind/server.ts';
import createFaceGateApi from './facegate/server.ts';
import createFaceKeyApi from './facekey/server.ts';
import createFacePairApi from './facepair/server.ts';

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));

  const mountApi = (server: ViteDevServer | PreviewServer) => {
    const api = express();
    api.use(createFaceGateApi());
    api.use(createFaceKeyApi());
    api.use(createFacePairApi());
    api.use(createFaceBindApi());

    server.middlewares.use('/api', api);
  };

  const result = {
    plugins: [tailwindcss(), { name: 'playground-api', configureServer: mountApi, configurePreviewServer: mountApi }],
    build: {
      rolldownOptions: {
        input: [
          'index.html',
          'facegate/index.html',
          'facekey/index.html',
          'facepair/index.html',
          'facebind/index.html',
        ],
      },
    },
  };

  return result;
});
