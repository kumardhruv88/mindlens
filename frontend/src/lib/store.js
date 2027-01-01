import { useSyncExternalStore } from 'react';

const KEY = 'mindlens_v2';
const LEGACY = ['session_history', 'recent_session_analysis', 'mindlens_prefs', 'mindlens_max_history', 'mindlens_hf_token'];

const EMPTY = {
  consent: null,
  profile: { name: '', memory: [] },
  settings: { region: 'IN', listen: 'auto', recogniser: 'server', voice: 'vaidehi', pace: 1, remember: true, interrupt: false },
  moods: [], checkins: [], thoughts: [], activities: [], sessions: [], analyses: [], plan: {},
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    // Before the expressive voice these held 'auto' or 'server', and the default pace was 0.95.
    if (['auto', 'server'].includes(saved.settings?.voice)) Object.assign(saved.settings, { voice: 'vaidehi', pace: 1 });
    return {
      ...EMPTY, ...saved,
      profile: { ...EMPTY.profile, ...saved.profile },
      settings: { ...EMPTY.settings, ...saved.settings },
    };
  } catch {
    return EMPTY;
  }
}

let state = load();
const listeners = new Set();

export function update(change) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    console.warn('This browser could not save the latest change. Its storage may be full or blocked.');
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getState = () => state;
export const useStore = () => useSyncExternalStore(subscribe, getState);
export const newId = () => crypto.randomUUID();

/** Add an item to the front of a list such as moods or checkins. */
export const add = (list, item) => update((s) => ({ [list]: [{ id: newId(), at: Date.now(), ...item }, ...s[list]] }));
export const remove = (list, id) => update((s) => ({ [list]: s[list].filter((x) => x.id !== id) }));
export const patch = (list, id, fields) =>
  update((s) => ({ [list]: s[list].map((x) => (x.id === id ? { ...x, ...fields } : x)) }));
export const setSetting = (key, value) => update((s) => ({ settings: { ...s.settings, [key]: value } }));

export function eraseAll() {
  [KEY, ...LEGACY].forEach((key) => localStorage.removeItem(key));
  state = EMPTY;
  listeners.forEach((listener) => listener());
}

export function download(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const formatDate = (at) =>
  new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const formatDay = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
