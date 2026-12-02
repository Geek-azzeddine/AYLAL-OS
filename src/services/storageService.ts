import { createInitialDatabase } from '../data/mockData';
import { Language, StudioDatabase } from '../types';

const DB_STORAGE_KEY = 'aylal_studio_db_v2';
const SESSION_STORAGE_KEY = 'aylal_studio_session_v2';
const LANG_STORAGE_KEY = 'aylal_studio_lang_v2';

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeStorage(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners(): void {
  listeners.forEach((l) => l());
}

export function getDatabase(): StudioDatabase {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDatabase();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as StudioDatabase;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 2 || !Array.isArray(parsed.users)) {
      const initial = createInitialDatabase();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    if (!Array.isArray(parsed.promos)) {
      parsed.promos = [];
    }
    return parsed;
  } catch {
    return createInitialDatabase();
  }
}

export function saveDatabase(db: StudioDatabase): StudioDatabase {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
  notifyListeners();
  return db;
}

export function updateDatabase(updater: (current: StudioDatabase) => StudioDatabase): StudioDatabase {
  const current = getDatabase();
  return saveDatabase(updater(current));
}

export function resetDemoDatabase(): StudioDatabase {
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

export function getSessionUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setSessionUserId(userId: string | null): void {
  try {
    if (userId) window.localStorage.setItem(SESSION_STORAGE_KEY, userId);
    else window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
  notifyListeners();
}

export function getStoredLanguage(): Language {
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (val === 'fr' || val === 'en' || val === 'ar') return val;
  } catch {
    // Ignore
  }
  return 'fr';
}

export function setStoredLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  notifyListeners();
}
