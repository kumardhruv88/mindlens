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

/**
 * Speak lines with the expressive voice. Returns next(), which resolves to
 * { audio, pause } for each line in order and null at the end, and cancel().
 */
function perform(lines, language, voice, pace) {
  let job;
  let cancelled = false;
  async function* parts() {
    const client = await connect();
    if (cancelled) return;
    job = client.submit('/perform', [JSON.stringify({ lines, language, voice, pace })]);
    for await (const event of job) {
      if (event.type === 'status' && event.stage === 'error') throw new Error('voice');
      if (event.type !== 'data') continue;
      const part = JSON.parse(event.data[0]);
      if (!part.supported) throw new Error('voice');
      yield part;
      if (part.index === lines.length - 1) return;
    }
    throw new Error('voice'); // ended before the last line
  }
  const stream = parts();
  return {
    next: async (ms) => { const { value, done } = await withTimeout(stream.next(), ms); return done ? null : value; },
    cancel: () => { cancelled = true; job?.cancel?.().catch?.(() => {}); },
  };
}

export const api = {
  perform,
  chat: (payload) => call('/chat', [JSON.stringify(payload)]),
  transcribe: (audio, language) => call('/transcribe', [JSON.stringify({ audio, language })]),
  speak: (text, language, pace, tone) => call('/speak', [JSON.stringify({ text, language, pace, tone })], 30_000),
  summarise: (history) => call('/summarise', [JSON.stringify({ history })], 120_000),
  analyse: (text) => call('/run_inference_gradio', [text], 180_000),
  status: () => call('/status', []),
};
