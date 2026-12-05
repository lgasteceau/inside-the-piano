import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { LocalePreference } from "../components/LocalePreference";
import { ServiceWorker } from "../components/ServiceWorker";
import { translations } from "../data/i18n";
import { localeHeader, localePaths, type Locale } from "../data/locales";
import { alternatePaths, siteName, siteUrl } from "./site";
import "./globals.css";

async function requestLocale(): Promise<Locale> {
  return (await headers()).get(localeHeader) === "en" ? "en" : "fr";
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const { title, description, keywords } = translations[locale];
  const canonical = localePaths[locale];
  return {
    metadataBase: siteUrl,
    title,
    description,
    keywords,
    alternates: { canonical, languages: alternatePaths },
    openGraph: {
      type: "website",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      alternateLocale: locale === "fr" ? "en_US" : "fr_FR",
      url: canonical,
      siteName,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
    appleWebApp: { capable: true, statusBarStyle: "default", title: siteName },
  };
}

export const viewport: Viewport = { themeColor: "#f3f0e9" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await requestLocale();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": ["LearningResource", "WebApplication"],
    name: siteName,
    description: translations[locale].description,
    url: new URL(localePaths[locale], siteUrl).href,
    inLanguage: locale,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    learningResourceType: "Interactive simulation",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
  };

  return (
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is serialized from site metadata and escapes opening angle brackets. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
        <LocalePreference initialLocale={locale}>{children}</LocalePreference>
        <ServiceWorker />
      </body>
    </html>
  );
}
