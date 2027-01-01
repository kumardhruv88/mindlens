import { Client } from '@gradio/client';

const BACKEND = import.meta.env.VITE_BACKEND || 'aryan012234/mindlens-backend';
let connection;

function connect() {
  connection ??= Client.connect(BACKEND).catch((error) => {
    connection = undefined; // allow a retry after a cold start
    throw error;
  });
  return connection;
}

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

async function call(endpoint, args, ms = 90_000) {
  const run = async () => {
    const client = await connect();
    const result = await client.predict(endpoint, args);
    return JSON.parse(result.data[0]);
  };
  return withTimeout(run(), ms);
}

export const api = {
  chat: (payload) => call('/chat', [JSON.stringify(payload)]),
  transcribe: (audio, language) => call('/transcribe', [JSON.stringify({ audio, language })]),
  speak: (text, language, pace) => call('/speak', [JSON.stringify({ text, language, pace })], 30_000),
  summarise: (history) => call('/summarise', [JSON.stringify({ history })], 120_000),
  analyse: (text) => call('/run_inference_gradio', [text], 180_000),
  status: () => call('/status', []),
};
