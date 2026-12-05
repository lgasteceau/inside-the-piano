import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PianoMark } from "../components/PianoMark";
import { translations } from "../data/i18n";
import type { Locale } from "../data/locales";
import { siteName } from "./site";

const ink = "#1f1d1a";
const accent = "#9b3d42";

function GrandActionDrawing() {
  return (
    <svg width="490" height="390" viewBox="0 0 490 390" fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
      <path d="M38 321h410M408 93v228M124 294v27" stroke="#c4b8a5" strokeDasharray="5 6" />
      <path d="M216 84h218M216 93h218M216 102h218" stroke="#786f61" />
      <path d="M420 81v25h14V81zM405 81v25h-12V81z" fill="#cda675" />
      <path d="M57 262l274 12v23H57z" fill="#fffdf9" />
      <path d="M143 266l188 8v23H143z" fill="#cda675" />
      <circle cx="151" cy="279" r="6" fill="#b58a46" />
      <path d="M202 271l11-35 77-11 38 9-9 13-88 8-7 17z" fill="#cda675" />
      <circle cx="311" cy="239" r="5" fill="#b58a46" />
      <path d="M265 231l12-37h10l-8 26 19-4 2 9z" fill="#ad8153" />
      <path d="M224 197l114-25 3 10-114 25z" fill="#cda675" />
      <circle cx="337" cy="177" r="6" fill="#b58a46" />
      <path d="M235 201c-9-5-15-14-13-24 2-12 8-21 17-28 11 4 22 13 27 24s0 20-8 24z" fill="#cda675" />
      <path d="M223 184c-9-7-10-19-2-29l14-17c11 1 27 9 33 20 3 6 3 13-1 19-4-10-13-16-26-20-10 8-15 17-18 27z" fill={accent} />
      <path d="M219 176c-9-6-10-18-5-29 5-10 14-18 21-22 16 1 30 10 36 23 5 10 3 17-1 22-4-13-16-24-34-27-10 8-16 20-17 33z" fill="#f3e8d8" />
      <path d="M189 175c-9-17-7-36 11-56" stroke={accent} strokeDasharray="4 5" />
      <path d="M191 122l9-4-1 10" stroke={accent} strokeLinecap="round" />
      <path d="M147 296v14m-7 0h14" stroke="#92816c" />
    </svg>
  );
}

export async function socialImage(locale: Locale, size: { width: number; height: number }) {
  const fontsPath = join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans");
  const [regular, bold] = await Promise.all([
    readFile(join(fontsPath, "Geist-Regular.ttf")),
    readFile(join(fontsPath, "Geist-Bold.ttf")),
  ]);
  const t = translations[locale];

  return new ImageResponse(
    <div style={{
      display: "flex", width: "100%", height: "100%", padding: 32, color: ink, backgroundColor: "#f8f6f0",
      fontFamily: "Geist",
      backgroundImage: "linear-gradient(to right, #eae5da 1px, transparent 1px), linear-gradient(to bottom, #eae5da 1px, transparent 1px)",
      backgroundSize: "24px 24px",
    }}>
      <div style={{ display: "flex", width: "100%", height: "100%", border: "1px solid #d5cfc2", padding: 38, gap: 20 }}>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", gap: 24 }}>
          <PianoMark size={62} />
          <div style={{ display: "flex", maxWidth: 470, fontSize: 83, fontWeight: 700, letterSpacing: -5, lineHeight: 1 }}>
            {siteName}
          </div>
          <div style={{ display: "flex", maxWidth: 480, fontSize: 28, lineHeight: 1.3, color: "#625d52" }}>
            {t.socialSubtitle}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: 518, borderLeft: "1px solid #d5cfc2" }}>
          <GrandActionDrawing />
          <div style={{ color: accent, fontSize: 20, letterSpacing: 1.7 }}>{t.instruments.grand.toUpperCase()}</div>
        </div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Geist", data: regular, weight: 400 }, { name: "Geist", data: bold, weight: 700 }] },
  );
}
