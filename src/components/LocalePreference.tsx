"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { translations } from "../data/i18n";
import { browserLocale, defaultLocale, localePaths, type Locale } from "../data/locales";
import { usePianoStore } from "../store/usePianoStore";

const LocaleContext = createContext<Locale>(defaultLocale);

export function useLocale() {
  return useContext(LocaleContext);
}

export function useTranslations() {
  return translations[useLocale()];
}

export function LocaleMetadata() {
  const locale = useLocale();
  const { title, description } = translations[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
    </>
  );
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

  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}
