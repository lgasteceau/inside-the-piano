import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  destination,
  home,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
} from "./browser.mjs";
import { compositions } from "./landmarks.mjs";

// A silent comparison, distinct from the real-time timings in measure.mjs.
// Every frame comes from two independent WebGL draws. The encoder receives
// both halves only after the two poses (including the moving parts) agree.
const before = `http://127.0.0.1:${Number(process.env.WITNESS_PORT || 5660)}/`;
const folder = await destination();
const css = await readFile(join(process.env.PIANO_REVIEW, "fonts.css"), "utf8");
const fps = 30;
const timeline = [
  [
    "escape",
    "Le bâton à l’échappement",
    "Rotation au déclenchement",
    0.34,
    0.34,
    0.235,
  ],
  ["levers-rouleau", "Le cuir et le bâton", "Du repos à la frappe", 0, 0.44, 0],
  [
    "levers-chaine",
    "Le chevalet et le levier",
    "De l’attrape au repos",
    0.54,
    1,
    0,
  ],
  [
    "strike",
    "La frappe sous les cordes",
    "Rotation au contact",
    0.44,
    0.44,
    0.28,
  ],
  [
    "etouffoir-contact",
    "L’étouffoir et ses trois entailles",
    "Levée puis retour",
    0,
    1,
    0,
  ],
];
const count = Number(process.env.PIANO_STEPS || 90);
assert(Number.isInteger(count) && count >= 3 && count <= 300);
const base = { width: 960, height: 720, dpr: 1 };
const output = { width: 1920, height: 868, dpr: 1 };
const file = join(folder, "rotation.webm");
const errors = [],
  trace = [];
const browser = await launch();
try {
  const A = await pageFor(browser, base, errors, {}, before);
  const B = await pageFor(browser, base, errors);
  const stage = await pageFor(browser, output, errors);
  await stage.route(`${home}rotation`, (r) =>
    r.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html>
 <html lang="fr"><head><meta charset="utf-8"><style>
 ${css}
 *{box-sizing:border-box;margin:0}
 body{background:#f5efe4;color:#211b16;font:500 24px Geist,sans-serif}
 header,footer{display:flex;align-items:center;justify-content:space-between;padding:0 40px;line-height:1}
 header{height:82px;border-bottom:1px solid #d5c6ab}
 h1{font:550 42px/1 Source,serif;letter-spacing:-.04em}
 b{font:550 22px/1.3 Mono,monospace;color:#8f2f28}
 main{display:flex;position:relative}
 main::after{content:"";position:absolute;inset:0 auto 0 50%;background:#c9b99c;width:1px}
 img{width:960px;height:720px}
 footer{height:66px;color:#625442;border-top:1px solid #d5c6ab}
 footer strong{color:#211b16;font:550 29px/1 Source,serif;letter-spacing:-.03em}
 </style></head>
 <body><header><b></b><h1></h1><span>Do4 · Piano à queue</span></header>
 <main><img alt="Témoin"><img alt="Candidat"></main>
 <footer><strong>V2.1 · Validée</strong><span>Caméras synchronisées · Temps dilaté</span><strong>V2.1.1 · Validée</strong></footer></body></html>`,
    }),
  );
  await stage.goto(`${home}rotation`);
  await stage.evaluate(async () => {
    await Promise.all(
      ["22px Mono", "42px Source", "24px Geist"].map((font) =>
        document.fonts.load(font),
      ),
    );
  });
  const ffmpeg = spawn(
    process.env.FFMPEG || "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-n",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",
      "-an",
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libvpx-vp9",
      "-b:v",
      "0",
      "-crf",
      "14",
      "-deadline",
      "good",
      "-cpu-used",
      "4",
      "-threads",
      "4",
      "-row-mt",
      "1",
      "-g",
      String(count),
      "-f",
      "webm",
      file,
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const closed = once(ffmpeg, "close");
  ffmpeg.stdin.on("error", (err) => errors.push(String(err)));
  try {
    for (const [
      index,
      [id, title, label, from, to, orbit],
    ] of timeline.entries()) {
      const ask = orbit
        ? `capture&temoin=${id}`
        : compositions.find((c) => c.id === id).query;
      await Promise.all([navigate(A, ask, false, before), navigate(B, ask)]);
      const gpu = await renderer(A);
      assert.deepEqual(gpu, await renderer(B));
      if (index === 0)
        await save(folder, "device.json", {
          base,
          output,
          fps,
          count,
          gpu,
          home,
          before,
          timeline,
        });
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1),
          k = 0.5 - 0.5 * Math.cos(t * Math.PI);
        const phase = from + (to - from) * k;
        const angle = orbit * (k * 2 - 1);
        async function sample(page) {
          const pose = await page.evaluate(
            async ({ phase, angle, orbit }) => {
              const v = window.pianoVisit;
              await v.go(phase);
              if (orbit) v.api.orbit(angle);
              await new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              );
              const {
                position,
                orientation,
                projection,
                zoom,
                target,
                phase: p,
                seconds,
                travel,
                gap,
                lifter,
                partWorld,
                buffer,
              } = v.api.read();
              return {
                position,
                orientation,
                projection,
                zoom,
                target,
                phase: p,
                seconds,
                travel,
                gap,
                lifter,
                partWorld,
                buffer,
              };
            },
            { phase, angle, orbit },
          );
          assert(Math.abs(pose.phase - phase) < 1e-8);
          return {
            pose,
            data: (
              await page.screenshot({
                type: "png",
                animations: "disabled",
                scale: "css",
              })
            ).toString("base64"),
          };
        }
        const [a, b] = await Promise.all([sample(A), sample(B)]);
        identical(a.pose, b.pose, id);
        await stage.evaluate(
          async ({ title, label, index, images }) => {
            document.querySelector("h1").textContent = title;
            document.querySelector("b").textContent =
              `0${index + 1} · ${label}`;
            await Promise.all(
              [...document.images].map((image, i) => {
                image.src = `data:image/png;base64,${images[i]}`;
                return image.decode();
              }),
            );
          },
          { title, label, index, images: [a.data, b.data] },
        );
        const frame = await stage.screenshot({
          type: "jpeg",
          quality: 99,
          scale: "css",
        });
        if ([0, Math.floor(count / 2), count - 1].includes(i))
          await writeFile(join(folder, `${id}-${i}.jpg`), frame, {
            flag: "wx",
          });
        if (errors.length) throw Error(errors[0]);
        assert.equal(ffmpeg.exitCode, null);
        if (!ffmpeg.stdin.write(frame)) await once(ffmpeg.stdin, "drain");
        trace.push({ id, i, angle, ...a.pose });
      }
      console.log(id, count, "matching frames");
    }
  } finally {
    ffmpeg.stdin.end();
    assert.equal((await closed)[0], 0);
  }
  assert.deepEqual(errors, []);
  assert.equal(trace.length, count * timeline.length);
} finally {
  await save(folder, "report.json", { errors, trace });
  await browser.close();
}
