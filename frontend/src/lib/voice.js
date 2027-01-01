import { api } from './api';
import { language } from './content';

const TICK = 50;
const SILENCE_MS = 1500; // people pause to think
const MIN_SPEECH_MS = 250;
const MAX_TURN_MS = 60_000;
const EXPRESSIVE = ['as', 'bn', 'en', 'gu', 'hi', 'kn', 'ml', 'mr', 'or', 'pa', 'ta', 'te'];
const VOICE_START_MS = 25_000; // the first line can wait for a GPU
const VOICE_NEXT_MS = 15_000;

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
 * Phases: idle, listening, hearing, transcribing, preparing, speaking.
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
    this.speech?.cancel();
    this.speech = null;
    window.speechSynthesis?.cancel();
    this.release?.();
    this.release = null;
  }

  /**
   * Speak a reply. `said` is text, or lines of { text, tone } from the agent.
   * Resolves true if it finished, false if it was interrupted.
   *
   * The expressive voice comes first. If it is busy, out of its daily allowance
   * or does not know the language, the remaining lines use a simpler voice.
   */
  async speak(said, code = 'en') {
    if (this.disposed) return false;
    this.cancelSpeech();
    this.cancelCapture();
    const id = this.playback;
    const { voice, pace } = this.getSettings();
    const base = code.split('-')[0];
    const lines = Array.isArray(said) && said.length ? said : splitSentences(String(said)).map((text) => ({ text }));
    this.level = 0;
    this.setPhase('preparing');

    let done = 0;
    if (voice !== 'browser' && EXPRESSIVE.includes(base)) {
      const speech = (this.speech = api.perform(lines, base, voice, pace));
      try {
        let coming = speech.next(VOICE_START_MS);
        for (;;) {
          const part = await coming;
          if (id !== this.playback) return false;
          if (!part) return true;
          this.setPhase('speaking');
          coming = speech.next(VOICE_NEXT_MS);
          coming.catch(() => {}); // handled when it is awaited above
          if (part.audio && !await this.playAudio(part.audio)) return false;
          done = part.index + 1;
          if (done < lines.length && !await this.rest(part.pause)) return false;
        }
      } catch {
        if (id !== this.playback) return false;
        speech.cancel();
        console.warn('The expressive voice is not available right now. Using a simpler one.');
      }
    }
    if (done >= lines.length) return true;
    return this.speakSimply(lines.slice(done), base, pace, voice === 'browser', id);
  }

  /** Play one of the recordings in public/voice. Resolves true, or false if interrupted or missing. */
  async playRecording(name) {
    if (this.disposed) return false;
    this.cancelSpeech();
    this.cancelCapture();
    const id = this.playback;
    const response = await fetch(`/voice/${name}.mp3`);
    if (!response.ok) throw new Error('missing');
    const audio = await toBase64(await response.blob());
    if (id !== this.playback) return false;
    this.setPhase('speaking');
    return this.playAudio(audio);
  }

  async speakSimply(lines, base, pace, onDevice, id) {
    const local = await findVoice(base);
    if (id !== this.playback) return false;
    this.setPhase('speaking');
    const fetchAudio = (i) => (i < lines.length
      ? api.speak(lines[i].text, base, pace, lines[i].tone).then((r) => (r.supported ? r : null)).catch(() => null)
      : null);
    let pending = onDevice || isNatural(local) ? null : fetchAudio(0);
    for (let i = 0; i < lines.length; i += 1) {
      const part = await pending;
      if (id !== this.playback) return false;
      pending = part ? fetchAudio(i + 1) : null; // prepare the next sentence while this one plays
      const played = part ? await this.playAudio(part.audio) : await this.playBrowser(lines[i].text, local, pace);
      if (id !== this.playback) return false;
      if (!played) {
        this.onError('There is no voice for this language on this device, so the reply is shown as text.');
        break;
      }
      if (i < lines.length - 1 && !await this.rest(part?.pause ?? 350)) return false;
    }
    return true;
  }

  /** The silence between two sentences. Resolves false if interrupted. */
  rest(ms) {
    const id = this.playback;
    this.level = 0;
    return new Promise((resolve) => { setTimeout(() => resolve(id === this.playback), ms); });
  }

  async playAudio(base64) {
    const id = this.playback;
    await this.openAudio();
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const buffer = await this.context.decodeAudioData(bytes.buffer);
    if (id !== this.playback) return false;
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
