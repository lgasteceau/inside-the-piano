import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PianoMark } from "../components/PianoMark";
import { translations } from "../data/i18n";
import type { Locale } from "../data/locales";
import { siteName } from "./site";

const ink = "#1f1d1a";
const accent = "#9b3d42";
const secondary = "#625d52";
const paper = "#f8f6f0";
const surface = "#fffdf9";
const gridLine = "#eae5da";
const frame = "#d5cfc2";
const mono = "Geist Mono";
const drawingWidth = 406;

function GrandActionDrawing() {
  return (
    <svg
      aria-hidden="true"
      width={drawingWidth}
      height="272"
      viewBox="24 54 438 294"
      fill="none"
      stroke={ink}
      strokeWidth="2.5"
      strokeLinejoin="round"
    >
      <path
        d="M38 321h410M408 93v228M124 294v27"
        stroke="#c4b8a5"
        strokeDasharray="5 6"
      />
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
      <path
        d="M235 201c-9-5-15-14-13-24 2-12 8-21 17-28 11 4 22 13 27 24s0 20-8 24z"
        fill="#cda675"
      />
      <path
        d="M223 184c-9-7-10-19-2-29l14-17c11 1 27 9 33 20 3 6 3 13-1 19-4-10-13-16-26-20-10 8-15 17-18 27z"
        fill={accent}
      />
      <path
        d="M219 176c-9-6-10-18-5-29 5-10 14-18 21-22 16 1 30 10 36 23 5 10 3 17-1 22-4-13-16-24-34-27-10 8-16 20-17 33z"
        fill="#f3e8d8"
      />
      <path
        d="M189 175c-9-17-7-36 11-56"
        stroke={accent}
        strokeDasharray="4 5"
      />
      <path d="M191 122l9-4-1 10" stroke={accent} strokeLinecap="round" />
      <path d="M147 296v14m-7 0h14" stroke="#92816c" />
    </svg>
  );
}

function ActionChain({ labels }: { labels: string[] }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 5,
        width: drawingWidth,
        fontFamily: mono,
        fontSize: 15,
      }}
    >
      {labels.map((label, index) => (
        <div
          key={label}
          style={{ display: "flex", alignItems: "center", gap: 5 }}
        >
          {index > 0 && (
            <svg aria-hidden="true" width="16" height="10" viewBox="0 0 16 10">
              <path d="M0 5h10" stroke={ink} />
              <path d="M9 1l7 4-7 4Z" fill={ink} />
            </svg>
          )}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 82,
              height: 38,
              border: `1px solid ${ink}`,
              borderRadius: 6,
              background:
                index === 0 || index === labels.length - 1
                  ? "#f4e3df"
                  : surface,
            }}
          >
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

export async function socialImage(
  locale: Locale,
  size: { width: number; height: number },
) {
  const fontsPath = join(process.cwd(), "node_modules/geist/dist/fonts");
  const [regular, bold, monoRegular] = await Promise.all([
    readFile(join(fontsPath, "geist-sans/Geist-Regular.ttf")),
    readFile(join(fontsPath, "geist-sans/Geist-Bold.ttf")),
    readFile(join(fontsPath, "geist-mono/GeistMono-Regular.ttf")),
  ]);
  const { socialImage: copy, socialSubtitle, parts } = translations[locale];
  const features = [
    { label: copy.features.lab, dot: accent },
    { label: copy.features.comparison, dot: "#b58a46" },
    { label: copy.features.midi, dot: "#55796b" },
  ];

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 32,
        color: ink,
        backgroundColor: paper,
        fontFamily: "Geist",
        backgroundImage: `linear-gradient(to right, ${gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${gridLine} 1px, transparent 1px)`,
        backgroundSize: "24px 24px",
      }}
    >
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          border: `1px solid ${frame}`,
          padding: 32,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "55%",
            paddingRight: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <PianoMark size={50} />
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: "-0.7px",
                  lineHeight: 1,
                }}
              >
                {siteName}
              </div>
              <div
                style={{
                  fontFamily: mono,
                  fontSize: 13,
                  letterSpacing: "1.1px",
                  color: secondary,
                }}
              >
                {copy.motto}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 66,
                fontWeight: 700,
                letterSpacing: "-3.6px",
                lineHeight: 1.01,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span>{copy.headline.lead}</span>
                <div
                  style={{
                    display: "flex",
                    position: "relative",
                    padding: "0 6px",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: 4,
                      bottom: -3,
                      background: "#f5e5bb",
                      borderRadius: 8,
                    }}
                  />
                  <span style={{ position: "relative" }}>
                    {copy.headline.highlight}
                  </span>
                </div>
              </div>
              <span>{copy.headline.tail}</span>
            </div>
            <div
              style={{
                fontSize: 25,
                lineHeight: 1.3,
                color: secondary,
                maxWidth: 490,
              }}
            >
              {socialSubtitle}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {features.map(({ label, dot }) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    border: `1px solid ${ink}`,
                    borderRadius: 999,
                    background: surface,
                    padding: "8px 13px",
                    fontFamily: mono,
                    fontSize: 14,
                  }}
                >
                  <div
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      background: dot,
                    }}
                  />
                  {label}
                </div>
              ))}
            </div>
          </div>
          <div style={{ fontFamily: mono, fontSize: 15, color: secondary }}>
            {copy.topics}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "45%",
            alignItems: "center",
            justifyContent: "center",
            gap: 19,
            border: `1px solid ${ink}`,
            borderRadius: 16,
            background: "#fffdf966",
          }}
        >
          <div
            style={{
              display: "flex",
              border: `1px solid ${ink}`,
              borderRadius: 6,
              background: surface,
              padding: "8px 12px",
              fontFamily: mono,
              fontSize: 15,
            }}
          >
            {copy.drawingTitle}
          </div>
          <GrandActionDrawing />
          <ActionChain
            labels={[
              parts.key.name,
              copy.actionLabel,
              parts.hammer.name,
              parts.strings.name,
            ]}
          />
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Geist", data: regular, weight: 400 },
        { name: "Geist", data: bold, weight: 700 },
        { name: mono, data: monoRegular, weight: 400 },
      ],
    },
  );
}
