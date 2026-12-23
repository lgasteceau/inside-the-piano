import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import {
  destination,
  identical,
  launch,
  open,
  renderer,
  save,
  settle,
} from "./browser.mjs";

// Render at deterministic angles. The resulting playback rate is independent
// of acquisition and encoding time. Do not derive live FPS from these films.
const out = await destination();
const fps = 30;
const encoder =
  process.env.GRAND_FFMPEG ||
  join(homedir(), "Library/Caches/ms-playwright/ffmpeg-1013/ffmpeg-mac");
const device = { width: 1152, height: 720, dpr: 1.5 };
const arc = (view, delta, start = -delta / 2, n = 120, opened = true) => ({
  view,
  n,
  opened,
  start,
  delta,
});
const reels = [
  {
    id: "rotation",
    title: "La silhouette ouverte",
    note: "Un tour de la ceinture, du pupitre et du couvercle en studio.",
    shots: [arc("ensemble", Math.PI * 2, 0, 600)],
  },
  {
    id: "ferme",
    title: "Le reflet sur la laque",
    note: "Un tour en studio, couvercle baissé et clavier visible.",
    shots: [arc("ensemble", Math.PI * 2, 0, 480, false)],
  },
  {
    id: "matieres",
    title: "Du clavier à la roue",
    note: "Clavier, biseaux, feutres, nervure, fonte, chevalet, spires, boucles, table, lyre et roulette. Une coupe toutes les quatre secondes.",
    shots: [
      arc("clavier", 0.55),
      arc("touches", -0.46),
      arc("feutre", 0.43),
      arc("nervure", -0.39),
      arc("fonte", 0.51),
      arc("cuivre", 0.42),
      arc("spires", -0.27),
      arc("attaches", 0.31),
      arc("table", -0.42),
      arc("lyre", 0.59),
      arc("roulette", -0.71),
    ],
  },
  {
    id: "salle",
    title: "Les reflets de la salle",
    note: "Deux mouvements en perspective devant les panneaux, le parquet et le rideau procéduraux de D.",
    room: true,
    shots: [
      arc("ensemble", 1.17, -0.71, 240),
      arc("ensemble", -1.38, 0.69, 240, false),
    ],
  },
  {
    id: "duo",
    title: "C à gauche, D à droite",
    note: "Les deux versions suivent exactement les mêmes étapes, en studio. Comparer les reflets et les détails du chevalet en plein écran.",
    pair: true,
    shots: [
      arc("ensemble", 1.32, -0.69, 150),
      arc("ensemble", -1.33, 0.79, 150, false),
      arc("clavier", 0.47),
      arc("cuivre", 0.43),
    ],
  },
];
const requested = process.env.GRAND_REELS?.split(" ");
const browser = await launch(),
  errors = [],
  proof = [];
try {
  for (const reel of reels) {
    if (requested && !requested.includes(reel.id)) continue;
    const { id, pair, room, shots } = reel;
    const profile = pair ? { ...device, dpr: 1 } : device;
    const page = await open(
      browser,
      profile,
      errors,
      `capture&v=D${room ? "&lumiere=salle&optique=photo" : ""}`,
    );
    const context = await renderer(page);
    const target = join(out, `${id}.webm`);
    const ff = spawn(
      encoder,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-c:v",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libvpx-vp9",
        "-b:v",
        "0",
        "-crf",
        "17",
        "-threads",
        "4",
        "-row-mt",
        "1",
        "-deadline",
        "realtime",
        "-cpu-used",
        "4",
        "-pix_fmt",
        "yuv420p",
        "-f",
        "webm",
        target,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const exit = once(ff, "exit");
    let count = 0,
      paired = 0;
    const sequence = [];
    try {
      for (const { view, n, opened, start, delta } of shots) {
        const left = [];
        for (const version of pair ? ["C", "D"] : ["D"]) {
          await page.evaluate(
            ([v, o, id]) => window.study.select(v, o, id),
            [view, opened, version],
          );
          await settle(page);
          for (let i = 0; i < n; i++) {
            const angle = start + (delta * i) / n;
            const pose = await page.evaluate(async (a) => {
              const probe = window.study;
              probe.orbit(a);
              await new Promise(requestAnimationFrame);
              await new Promise(requestAnimationFrame);
              const { position, orientation, zoom, target, projection } =
                probe.read();
              return { position, orientation, zoom, target, projection };
            }, angle);
            let frame = await page.screenshot({
              type: "jpeg",
              quality: 98,
              animations: "disabled",
            });
            assert.deepEqual(errors, []);
            if (version === "C") {
              left.push({ pose, frame });
              continue;
            }
            if (pair) {
              identical(left[i].pose, pose, "Camera mismatch in paired movie");
              const { width, height } = profile;
              frame = await sharp({
                create: {
                  width: width * 2,
                  height,
                  channels: 3,
                  background: "black",
                },
              })
                .composite([
                  { input: left[i].frame, top: 0, left: 0 },
                  { input: frame, top: 0, left: width },
                ])
                .jpeg({ quality: 98, chromaSubsampling: "4:4:4" })
                .toBuffer();
              paired++;
            }
            sequence.push({ view, opened, index: i, angle, pose });
            if (count % fps === 0) {
              await writeFile(join(out, `${id}-${count / fps}.jpg`), frame, {
                flag: "wx",
                mode: 0o600,
              });
            }
            if (!ff.stdin.write(frame)) await once(ff.stdin, "drain");
            count++;
            if (count % 120 === 0) console.log(id, view, count);
          }
        }
      }
    } finally {
      ff.stdin.end();
    }
    const [code] = await exit;
    assert.equal(code, 0);
    assert.equal(
      count,
      shots.reduce((a, s) => a + s.n, 0),
    );
    if (pair) assert.equal(paired, count);
    const bytes = (await stat(target)).size;
    const dimensions = {
      width: profile.width * profile.dpr * (pair ? 2 : 1),
      height: profile.height * profile.dpr,
    };
    proof.push({
      ...reel,
      ...dimensions,
      count,
      paired,
      bytes,
      fps,
      duration: count / fps,
      context,
    });
    await save(out, `${id}-poses.json`, sequence);
    await copyFile(join(out, `${id}-0.jpg`), join(out, `${id}.jpg`));
    console.log("Finished", id, count, bytes, paired);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await save(out, "films.json", { browser: browser.version(), proof, errors });
  await browser.close();
}
