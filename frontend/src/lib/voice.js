import { api } from './api';
import { language } from './content';

const TICK = 50;
const SILENCE_MS = 1200;
const MIN_SPEECH_MS = 250;
const MAX_TURN_MS = 60_000;

const toBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

function loudness(analyser, buffer) {
  analyser.getFloatTimeDomainData(buffer);
  let sum = 0;
  for (const sample of buffer) sum += sample * sample;
  return Math.sqrt(sum / buffer.length);
}

async function browserVoices() {
  if (!window.speechSynthesis) return [];
  const ready = speechSynthesis.getVoices();
  if (ready.length) return ready;
  return new Promise((resolve) => {
    const finish = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    setTimeout(finish, 800);
  });
}

const isNatural = (voice) => /natural|neural/i.test(voice?.name || '');

async function findVoice(code) {
  const voices = (await browserVoices()).filter((v) => v.lang.toLowerCase().startsWith(code.toLowerCase()));
  const rank = (v) => (isNatural(v) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/-IN$/i.test(v.lang) ? 1 : 0);
  return voices.sort((a, b) => rank(b) - rank(a))[0];
}

export const splitSentences = (text) =>
  (text.match(/[^.!?।؟]+[.!?।؟]*\s*/g) || [text]).reduce((out, part) => {
    // Join very short pieces so the voice does not sound clipped.
    if (out.length && out.at(-1).length < 25) out[out.length - 1] += part;
    else out.push(part);
    return out;
  }, []).map((s) => s.trim()).filter(Boolean);

export const recogniserSupported = () => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

/**
 * Hands-free conversation: listens, notices when the person stops, and plays replies.
 * Phases: idle, listening, hearing, transcribing, speaking.
 */
export class Voice {
  constructor({ onPhase, onUtterance, onError, getSettings, getLanguage }) {
    Object.assign(this, { onPhase, onUtterance, onError, getSettings, getLanguage });
    this.level = 0; // read by the water animation
    this.phase = 'idle';
    this.floor = 0.006;
    this.playback = 0; // increases to cancel speech in progress
    this.capture = 0; // increases to cancel a recording or transcription in progress
  }

  setPhase(phase) {
    this.phase = phase;
    this.onPhase(phase);
  }

  async openAudio() {
    this.context ??= new AudioContext();
    await this.context.resume();
  }

  async start() {
    const session = (this.session = (this.session || 0) + 1);
    await this.openAudio();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (session !== this.session) { // stopped while the permission prompt was open
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    this.stream = stream;
    this.source = this.context.createMediaStreamSource(stream);
    this.mic = this.context.createAnalyser();
    this.mic.fftSize = 1024;
    this.source.connect(this.mic);
    this.buffer = new Float32Array(this.mic.fftSize);
    this.timer = setInterval(() => this.tick(), TICK);
    return true;
  }

  stop() {
    this.session = (this.session || 0) + 1;
    clearInterval(this.timer);
    this.cancelCapture();
    this.cancelSpeech();
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = this.source = this.mic = null;
    this.level = 0;
    this.setPhase('idle');
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.context?.close();
  }

  get live() { return Boolean(this.stream); }

  listen() {
    if (!this.live) return;
    this.cancelCapture();
    this.setPhase('listening');
    if (this.getSettings().recogniser === 'browser' && recogniserSupported()) this.listenInBrowser();
    else this.record();
  }

  cancelCapture() {
    this.capture += 1;
    this.speechMs = this.quietMs = this.turnMs = 0;
    if (this.recorder?.state === 'recording') this.recorder.stop();
    this.recorder = null;
    this.recognition?.abort();
    this.recognition = null;
  }

  record() {
    const id = this.capture;
    const chunks = [];
    const recorder = new MediaRecorder(this.stream);
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = async () => {
      if (id !== this.capture) return;
      this.recorder = null;
      this.setPhase('transcribing');
      try {
        const audio = await toBase64(new Blob(chunks, { type: recorder.mimeType }));
        const { listen } = this.getSettings();
        const heard = await api.transcribe(audio, listen === 'auto' ? '' : listen);
        if (id !== this.capture) return;
        if (heard.text) this.onUtterance(heard.text, heard.language);
        else this.listen();
      } catch {
        if (id !== this.capture) return;
        this.onError('I could not make out that recording. Try again, or type instead.');
        this.listen();
      }
    };
    this.recorder = recorder;
    this.speechMs = this.quietMs = this.turnMs = 0;
    recorder.start();
  }

  listenInBrowser() {
    const id = this.capture;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    const { listen } = this.getSettings();
    const code = listen === 'auto' ? this.getLanguage() : listen;
    recognition.lang = language(code === 'hi-Latn' ? 'hi' : code)?.speech || 'en-IN';
    let text = '';
    let failure = '';
    recognition.onresult = (event) => { text = [...event.results].map((r) => r[0].transcript).join(' ').trim(); };
    recognition.onerror = (event) => { failure = event.error; };
    recognition.onend = () => {
      if (id !== this.capture) return;
      if (text) this.onUtterance(text, code);
      else if (!failure || failure === 'no-speech') this.listen();
      else {
        this.stop();
        this.onError("This browser's speech recognition is not available. Switch to MindLens recognition in settings.");
      }
    };
    this.recognition = recognition;
    recognition.start();
  }

  tick() {
    if (!this.mic) return;
    const volume = loudness(this.mic, this.buffer);
    if (this.phase === 'speaking') {
      if (this.out) this.level = Math.min(1, loudness(this.out, this.outBuffer) * 6);
      else this.level = 0.3 + 0.2 * Math.sin(performance.now() / 140);
      this.loudMs = volume > Math.max(0.05, this.floor * 6) ? (this.loudMs || 0) + TICK : 0;
      if (this.getSettings().interrupt && this.loudMs > 300) this.interrupt();
      return;
    }
    this.level = ['listening', 'hearing'].includes(this.phase) ? Math.min(1, volume * 8) : this.level * 0.8;
    if (this.recorder?.state !== 'recording') return;

    const talking = volume > Math.max(0.012, this.floor * 3);
    if (!talking) this.floor = this.floor * 0.95 + volume * 0.05;
    if (talking) {
      this.speechMs += TICK;
      this.quietMs = 0;
      if (this.phase === 'listening' && this.speechMs >= MIN_SPEECH_MS) this.setPhase('hearing');
    } else {
      this.quietMs += TICK;
    }
    this.turnMs += TICK;
    if (this.phase === 'hearing' && (this.quietMs >= SILENCE_MS || this.turnMs >= MAX_TURN_MS)) this.recorder.stop();
    else if (this.phase === 'listening' && this.quietMs >= 600) {
      this.speechMs = 0; // a cough or a click, not a sentence
      if (this.turnMs > 15_000) this.listen(); // drop long silence
    }
  }

  interrupt() {
    this.cancelSpeech();
    this.listen();
  }

  cancelSpeech() {
    this.playback += 1;
    this.loudMs = 0;
    try { this.node?.stop(); } catch { /* already finished */ }
    this.node = this.out = null;
    window.speechSynthesis?.cancel();
    this.release?.();
    this.release = null;
  }

  /** Speak a reply. Resolves true if it finished, false if it was interrupted. */
  async speak(text, code = 'en') {
    if (this.disposed) return false;
    this.cancelSpeech();
    this.cancelCapture();
    const id = this.playback;
    const { voice: preference, pace } = this.getSettings();
    const base = code.split('-')[0];
    const local = await findVoice(base);
    if (id !== this.playback) return false;
    const useBrowser = preference === 'browser' || (preference === 'auto' && isNatural(local));
    this.setPhase('speaking');

    const sentences = splitSentences(text);
    const fetchAudio = (i) => (i < sentences.length
      ? api.speak(sentences[i], base, pace).then((r) => (r.supported ? r.audio : null)).catch(() => null)
      : null);
    let pending = useBrowser ? null : fetchAudio(0);
    let silent = false;
    for (let i = 0; i < sentences.length; i += 1) {
      const audio = await pending;
      if (id !== this.playback) return false;
      pending = audio ? fetchAudio(i + 1) : null; // prepare the next sentence while this one plays
      const played = audio ? await this.playAudio(audio) : await this.playBrowser(sentences[i], local, pace);
      if (id !== this.playback) return false;
      if (!played) { silent = true; break; }
    }
    if (silent) this.onError('There is no voice for this language on this device, so the reply is shown as text.');
    return true;
  }

  async playAudio(base64) {
    await this.openAudio();
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const buffer = await this.context.decodeAudioData(bytes.buffer);
    return new Promise((resolve) => {
      const node = this.context.createBufferSource();
      node.buffer = buffer;
      this.out = this.context.createAnalyser();
      this.outBuffer = new Float32Array(this.out.fftSize);
      node.connect(this.out).connect(this.context.destination);
      node.onended = () => resolve(true);
      this.release = () => resolve(false);
      this.node = node;
      node.start();
    });
  }

  playBrowser(text, voice, pace) {
    if (!voice) return Promise.resolve(false);
    this.out = null;
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = pace;
      utterance.onend = () => resolve(true);
      utterance.onerror = () => resolve(false);
      this.release = () => resolve(false);
      this.utterance = utterance; // some browsers drop onend if this is garbage collected
      speechSynthesis.speak(utterance);
    });
  }
}
