import { writable, derived, get } from 'svelte/store';
import {
  INITIAL_LOCATIONS,
  INITIAL_DEMO_PLAYERS,
  INITIAL_SPONSORS,
  INITIAL_FEEDBACKS,
} from '../data/initialData.js';
import { getCurrentMonthLabelLt } from '../utils/lt.js';

const STORAGE_KEY = 'kauno_tyrinetojas_svelte_v1';
const LOCATIONS_SCHEMA_VERSION = 2;
let idCounter = 0;
let storageQuotaWarned = false;
const toastTimers = new Map();

function makeId(prefix) {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

function isValidLocation(loc) {
  return (
    loc &&
    typeof loc === 'object' &&
    typeof loc.id === 'string' &&
    typeof loc.name === 'string' &&
    Number.isFinite(loc.lat) &&
    Number.isFinite(loc.lng)
  );
}

function createInitialState() {
  const defaultState = {
    theme: 'light',
    nickname: 'KaunoSeklys',
    locationsVersion: LOCATIONS_SCHEMA_VERSION,
    locations: INITIAL_LOCATIONS,
    completed: {},
    demoPlayers: INITIAL_DEMO_PLAYERS,
    sponsors: INITIAL_SPONSORS,
    feedbacks: INITIAL_FEEDBACKS,
    lastMonthWinners: null,
  };

  if (typeof window === 'undefined') return defaultState;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaultState;
    }

    const initialById = new Map(INITIAL_LOCATIONS.map((l) => [l.id, l]));
    const needsCoordUpgrade = parsed.locationsVersion !== LOCATIONS_SCHEMA_VERSION;
    const validLocations = Array.isArray(parsed.locations)
      ? parsed.locations.filter(isValidLocation).map((loc) => {
          const updated = initialById.get(loc.id);
          if (!updated) return loc;
          const nextPhoto =
            typeof loc.referenceImage === 'string' && loc.referenceImage.startsWith('data:image/svg+xml')
              ? updated.referenceImage
              : loc.referenceImage;
          if (needsCoordUpgrade) {
            return {
              ...loc,
              name: updated.name,
              district: updated.district,
              lat: updated.lat,
              lng: updated.lng,
              clue: updated.clue,
              referenceImage: updated.referenceImage,
            };
          }
          return nextPhoto !== loc.referenceImage ? { ...loc, referenceImage: nextPhoto } : loc;
        })
      : INITIAL_LOCATIONS;

    const validWinners =
      parsed.lastMonthWinners &&
      typeof parsed.lastMonthWinners === 'object' &&
      Array.isArray(parsed.lastMonthWinners.winners)
        ? parsed.lastMonthWinners
        : null;

    return {
      ...defaultState,
      locationsVersion: LOCATIONS_SCHEMA_VERSION,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      nickname: typeof parsed.nickname === 'string' && parsed.nickname.trim() ? parsed.nickname.trim().slice(0, 24) : 'KaunoSeklys',
      locations: validLocations,
      demoPlayers: Array.isArray(parsed.demoPlayers) ? parsed.demoPlayers : INITIAL_DEMO_PLAYERS,
      sponsors: Array.isArray(parsed.sponsors) ? parsed.sponsors : INITIAL_SPONSORS,
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : INITIAL_FEEDBACKS,
      completed:
        parsed.completed && typeof parsed.completed === 'object' && !Array.isArray(parsed.completed)
          ? parsed.completed
          : {},
      lastMonthWinners: validWinners,
    };
  } catch {
    return defaultState;
  }
}

function applyThemeToDom(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

const initialState = createInitialState();
applyThemeToDom(initialState.theme);

export const appState = writable(initialState);
export const toasts = writable([]);

appState.subscribe((state) => {
  applyThemeToDom(state.theme);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageQuotaWarned = false;
    } catch {
      if (!storageQuotaWarned) {
        storageQuotaWarned = true;
        addToast('warning', 'Naršyklės atmintis pilna', 'Nepavyko išsaugoti visų duomenų į localStorage.');
      }
    }
  }
});

export const userStats = derived(appState, ($state) => {
  const entries = Object.values($state.completed || {});
  const totalPoints = entries.reduce((sum, item) => sum + (item?.pointsAwarded || 0), 0);
  return {
    completedCount: entries.length,
    totalPoints,
  };
});

export const leaderboardTop10 = derived([appState, userStats], ([$state, $userStats]) => {
  const safeNick = typeof $state.nickname === 'string' ? $state.nickname.trim() : '';
  const currentUserEntry = {
    id: 'current-user',
    nickname: safeNick || 'KaunoSeklys',
    completedCount: $userStats.completedCount,
    points: $userStats.totalPoints,
    isCurrentUser: true,
  };

  const players = Array.isArray($state.demoPlayers) ? $state.demoPlayers : [];
  const combined = [...players, currentUserEntry];
  combined.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return b.completedCount - a.completedCount;
  });

  return combined.slice(0, 10);
});

export function addToast(type, title, message = '') {
  const id = makeId('toast');
  toasts.update((list) => [...list, { id, type, title, message }]);
  const timer = setTimeout(() => {
    removeToast(id);
  }, 4500);
  toastTimers.set(id, timer);
}

export function removeToast(id) {
  const timer = toastTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    toastTimers.delete(id);
  }
  toasts.update((list) => list.filter((t) => t.id !== id));
}

export function toggleTheme() {
  appState.update((s) => ({
    ...s,
    theme: s.theme === 'light' ? 'dark' : 'light',
  }));
}

export function setNickname(nickname) {
  const clean = typeof nickname === 'string' ? nickname.trim().slice(0, 24) : '';
  if (!clean) {
    addToast('warning', 'Įveskite slapyvardį');
    return false;
  }
  appState.update((s) => ({ ...s, nickname: clean }));
  addToast('success', 'Slapyvardis išsaugotas', clean);
  return true;
}

export function recordDiscovery(location, photoDataUrl, verifiedDistanceMeters) {
  if (!location || !location.id || !Number.isFinite(verifiedDistanceMeters)) {
    return false;
  }
  const current = get(appState);
  if (current.completed[location.id]) {
    addToast('warning', 'Vieta jau atrasta');
    return false;
  }

  const discovery = {
    locationId: location.id,
    completedAt: new Date().toISOString(),
    pointsAwarded: location.points,
    photoDataUrl,
    verifiedDistanceMeters: Math.round(verifiedDistanceMeters),
  };

  appState.update((s) => ({
    ...s,
    completed: {
      ...s.completed,
      [location.id]: discovery,
    },
  }));

  addToast('success', `Vieta atrasta (+${location.points} tšk.)`, location.name);
  return true;
}

export function addLocation(loc) {
  const newLoc = {
    ...loc,
    id: makeId('loc'),
    createdAt: new Date().toISOString(),
  };
  appState.update((s) => ({
    ...s,
    locations: [newLoc, ...s.locations],
  }));
  addToast('success', 'Vieta pridėta', newLoc.name);
}

export function updateLocation(updatedLoc) {
  const current = get(appState);
  const existing = current.locations.find((l) => l.id === updatedLoc.id);
  if (!existing) {
    addToast('error', 'Vieta nerasta');
    return;
  }
  appState.update((s) => ({
    ...s,
    locations: s.locations.map((l) => (l.id === updatedLoc.id ? { ...existing, ...updatedLoc } : l)),
  }));
  addToast('success', 'Pakeitimai išsaugoti', updatedLoc.name);
}

export function deleteLocation(id) {
  const current = get(appState);
  const target = current.locations.find((l) => l.id === id);
  if (!target) return;
  appState.update((s) => {
    const nextCompleted = { ...s.completed };
    delete nextCompleted[id];
    return {
      ...s,
      locations: s.locations.filter((l) => l.id !== id),
      completed: nextCompleted,
    };
  });
  addToast('info', 'Vieta pašalinta', target.name);
}

export function addSponsor(sponsor) {
  const newSponsor = { ...sponsor, id: makeId('sp') };
  appState.update((s) => ({
    ...s,
    sponsors: [...s.sponsors, newSponsor],
  }));
  addToast('success', 'Rėmėjas pridėtas', newSponsor.name);
}

export function updateSponsor(updated) {
  const current = get(appState);
  const existing = current.sponsors.find((sp) => sp.id === updated.id);
  if (!existing) {
    addToast('error', 'Rėmėjas nerastas');
    return;
  }
  appState.update((s) => ({
    ...s,
    sponsors: s.sponsors.map((sp) => (sp.id === updated.id ? { ...existing, ...updated } : sp)),
  }));
  addToast('success', 'Rėmėjas atnaujintas', updated.name);
}

export function deleteSponsor(id) {
  const current = get(appState);
  const target = current.sponsors.find((sp) => sp.id === id);
  if (!target) return;
  appState.update((s) => ({
    ...s,
    sponsors: s.sponsors.filter((sp) => sp.id !== id),
  }));
  addToast('info', 'Rėmėjas ištrintas', target.name);
}

export function submitFeedback(ageGroup, rating, suggestion) {
  const entry = {
    id: makeId('fb'),
    ageGroup,
    rating: Number(rating),
    suggestion: suggestion.trim(),
    createdAt: new Date().toISOString(),
  };
  appState.update((s) => ({
    ...s,
    feedbacks: [entry, ...s.feedbacks],
  }));
  addToast('success', 'Ačiū už atsiliepimą!');
}

export function exportStateBackupJson() {
  if (typeof document === 'undefined') return false;
  try {
    const state = get(appState);
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kauno-tyrinetojas-kopija-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addToast('success', 'Atsarginė kopija paruošta');
    return true;
  } catch {
    addToast('error', 'Nepavyko eksportuoti kopijos');
    return false;
  }
}

export function simulateMonthEndReset() {
  const top3 = get(leaderboardTop10).slice(0, 3);
  const monthLabel = getCurrentMonthLabelLt();

  exportStateBackupJson();

  appState.update((s) => ({
    ...s,
    lastMonthWinners: {
      monthLabel,
      winners: top3,
      simulatedAt: new Date().toISOString(),
    },
    completed: {},
    demoPlayers: s.demoPlayers.map((p) => ({
      ...p,
      completedCount: 0,
      points: 0,
    })),
  }));

  addToast('success', 'Mėnesio ciklas užbaigtas', 'Išrinktas Top 3 ir atnaujinti taškai.');
}

export function resetAllDemoData() {
  appState.update((s) => ({
    ...s,
    locations: INITIAL_LOCATIONS,
    completed: {},
    demoPlayers: INITIAL_DEMO_PLAYERS,
    sponsors: INITIAL_SPONSORS,
    feedbacks: INITIAL_FEEDBACKS,
    lastMonthWinners: null,
  }));
  addToast('info', 'Pradiniai duomenys atstatyti');
}
