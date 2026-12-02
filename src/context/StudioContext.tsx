import React, { createContext, useContext, useEffect, useState } from 'react';
import { t as translateKey } from '../i18n/translations';
import {
  getCurrentUser,
  getDatabase,
  getStoredLanguage,
  setStoredLanguage,
  subscribeStorage,
} from '../services';
import { Language, StudioDatabase, User } from '../types';

interface StudioContextValue {
  db: StudioDatabase;
  currentUser: User | null;
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  refresh: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<StudioDatabase>(() => getDatabase());
  const [currentUser, setCurrentUser] = useState<User | null>(() => getCurrentUser());
  const [lang, setLangState] = useState<Language>(() => getStoredLanguage());

  const refresh = () => {
    setDb(getDatabase());
    setCurrentUser(getCurrentUser());
  };

  const setLang = (next: Language) => {
    setLangState(next);
    setStoredLanguage(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const unsub = subscribeStorage(() => refresh());
    const onWin = () => refresh();
    window.addEventListener('storage', onWin);
    return () => {
      unsub();
      window.removeEventListener('storage', onWin);
    };
  }, []);

  const t = (key: string) => translateKey(lang, key);

  return (
    <StudioContext.Provider value={{ db, currentUser, lang, setLang, t, refresh }}>
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
