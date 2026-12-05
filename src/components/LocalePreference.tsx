"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { translations } from "../data/i18n";
import { browserLocale, localePaths, type Locale } from "../data/locales";
import { usePianoStore } from "../store/usePianoStore";

const LocaleContext = createContext<Locale>("fr");

export function useLocale() {
  return useContext(LocaleContext);
}

export function useTranslations() {
  return translations[useLocale()];
}

export function LocalePreference({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const pathname = usePathname();
  const preferred = usePianoStore((state) => state.locale);
  const [detected, setDetected] = useState(initialLocale);
  const explicitLocale = pathname === localePaths.en ? "en" : pathname === localePaths.fr ? "fr" : null;
  const locale = explicitLocale ?? preferred ?? detected;

  useEffect(() => {
    void usePianoStore.persist.rehydrate();
    setDetected(browserLocale(navigator.languages));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    if (!explicitLocale) {
      document.title = translations[locale].title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", translations[locale].description);
    }
  }, [explicitLocale, locale]);

  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}
