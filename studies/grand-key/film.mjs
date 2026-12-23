import assert from "node:assert/strict";
import { open } from "node:fs/promises";
import { join } from "node:path";
import {
  desktop,
  destination,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  switchTo,
} from "./browser.mjs";

// Record this render and this page’s own digital mix. No getDisplayMedia,
// computer audio, camera, media device or personal browser profile.
function tap() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...args) {
    const value = connect.call(this, destination, ...args);
    if (
      this.context instanceof AudioContext &&
      destination === this.context.destination
    ) {
      window.tap ??= this.context.createMediaStreamDestination();
      connect.call(this, window.tap);
    }
    return value;
  };
}
const shots = [
  ["front", "La touche dans le clavier", "Enfoncement de 10,1 mm", "real"],
  ["ghost", "Sous le pupitre", "Une seule note dans le piano D", "slow"],
  ["action", "La chaîne mécanique", "Du pilote au marteau", "slow"],
  ["escape", "L’échappement", "Le bâton quitte le rouleau", "slow"],
  ["strike", "La frappe", "Les trois cordes sont libres", "slow"],
  ["check", "Le rebond", "L’attrape reçoit la queue du marteau", "slow"],
  ["mute", "Le retour de l’étouffoir", "Le feutre rejoint les cordes", "slow"],
  [
    "action",
    "Le cycle complet",
    "Son du piano Salamander, Alexander Holm · CC BY 3.0",
    "real",
  ],
];
const dir = await destination();
const errors = [];
const browser = await launch();
try {
  const page = await pageFor(browser, desktop, errors);
  await page.addInitScript(tap);
  await navigate(page, "capture&vue=action");
  const gpu = await renderer(page);
  await page.keyboard.down("k");
  await page.waitForFunction(
    () => window.tap && window.keyStudy.clock.state === "playing",
  );
  await page.evaluate(() => window.keyStudy.clock.reset());
  await page.keyboard.up("k");
  for (const view of [...new Set(shots.map((row) => row[0]))])
    await switchTo(page, view);
  const selected = process.env.KEY_CLIP
    ? shots.filter((_, i) =>
        process.env.KEY_CLIP.split(",").includes(String(i + 1)),
      )
    : shots;
  const file = await open(join(dir, "do4.webm"), "wx");
  await page.exposeFunction("appendChunk", async (data) => {
    await file.writeFile(Buffer.from(data, "base64"));
  });
  const result = await page
    .evaluate(async (list) => {
      const a = window.keyStudy,
        c = a.clock,
        source = document.querySelector("canvas");
      const rest = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const raf = () => new Promise(requestAnimationFrame);
      await Promise.all(
        ["500 24px Geist", "500 24px Mono", "36px Georgia"].map((spec) =>
          document.fonts.load(spec),
        ),
      );
      const canvas = document.createElement("canvas");
      canvas.width = 1440;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d", { alpha: false });
      const video = canvas.captureStream(60);
      const output = new MediaStream([
        ...video.getVideoTracks(),
        ...window.tap.stream.getAudioTracks(),
      ]);
      const mimeType = "video/webm;codecs=vp9,opus";
      const recorder = new MediaRecorder(output, {
        mimeType,
        videoBitsPerSecond: 13000000,
        audioBitsPerSecond: 192000,
      });
      const blocks = [];
      const finished = new Promise((res, rej) => {
        recorder.ondataavailable = (event) => {
          if (event.data.size) blocks.push(event.data);
        };
        recorder.onstop = res;
        recorder.onerror = (e) =>
          rej(e.error || Error("Recording interrupted"));
      });
      const ink = "#221f1a",
        paper = "#faf9f5",
        teal = "#106457",
        dim = "#70685c",
        line = "#d2cbbf",
        red = "#a2472c";
      function text(value, x, y, font, color = ink, align = "left") {
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(value, x, y);
      }
      function box(x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      }
      const grad = ctx.createRadialGradient(605, 390, 0, 605, 390, 1020);
      grad.addColorStop(0, "#fffdf9");
      grad.addColorStop(0.59, "#f3f0e9");
      grad.addColorStop(1, "#e1dbd0");
      const number = new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const label = [
        "Repos",
        "Transmission",
        "Échappement",
        "Frappe",
        "Rebond",
        "Tenue",
        "Retour",
        "Étouffement",
        "Relâchement",
      ];
      const marks = [0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, 0.93, 1];
      const chapters = [],
        events = [],
        frames = [];
      let active = false,
        shot = 0,
        origin = 0,
        anim = 0;
      const head = () => String(shot + 1).padStart(2, "0");
      function draw() {
        const [, title, caption, tempo] = list[shot];
        const pos =
          c.step === 0 && c.p > 0 ? 1 : c.step === 5 && c.p > 0.65 ? 6 : c.step;
        box(0, 0, 1440, 1080, paper);
        box(0, 90, 1440, 900, grad);
        ctx.drawImage(source, 0, 90);
        box(0, 89, 1440, 1, line);
        box(0, 990, 1440, 1, line);
        text("Inside the Piano", 38, 54, "32px Georgia");
        box(279, 27, 1, 37, line);
        text("DO4", 307, 54, "600 21px Mono", teal);
        text(title, 403, 54, "550 27px Geist");
        text(
          tempo === "slow" ? "RALENTI" : "TEMPS RÉEL",
          1292,
          53,
          "500 19px Mono",
          teal,
          "right",
        );
        box(1318, 27, 1, 37, line);
        text(
          `${head()} / ${String(list.length).padStart(2, "0")}`,
          1410,
          53,
          "500 18px Mono",
          dim,
          "right",
        );
        text(label[pos], 37, 1031, "600 25px Geist", pos === 3 ? red : teal);
        text(caption, 37, 1060, "400 19px Geist", dim);
        const metrics = [
          ["Touche", c.pose.travel],
          ["Écart marteau", c.pose.gap],
          ["Étouffoir", c.pose.lifter],
        ];
        for (const [i, [name, v]] of metrics.entries()) {
          const x = 927 + 163 * i;
          text(name, x, 1026, "450 18px Geist", dim);
          text(`${number.format(Math.max(v, 0))} mm`, x, 1058, "520 22px Mono");
        }
        const start = 600,
          w = 258;
        box(start, 1034, w, 3, line);
        box(start, 1034, c.p * w, 3, teal);
        for (const p of marks) {
          ctx.fillStyle = p === 0.44 ? red : p <= c.p ? teal : line;
          ctx.beginPath();
          ctx.arc(start + p * w, 1035, p === c.p ? 8 : 4.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      a.rendered = (at) => {
        if (!active) return;
        draw();
        frames.push({ shot, at: at - origin, p: c.p });
      };
      c.trace = (e) => events.push({ ...e, shot, t: e.at - origin });
      for (const [index, [view, , , rate]] of list.entries()) {
        active = false;
        shot = index;
        c.reset();
        a.change(view);
        c.setRate(rate);
        for (let i = 0; i < 8; i++) await raf();
        if (a.read().view !== view) throw Error("Wrong view");
        active = true;
        const before = frames.length;
        c.wake();
        while (before === frames.length) await raf();
        if (index === 0) {
          origin = performance.now();
          frames[0].at = 0;
          recorder.start(1000);
          // Keep transmitting the still poses as well as the animated ones.
          const pump = () => {
            c.wake();
            anim = requestAnimationFrame(pump);
          };
          pump();
        }
        chapters.push({ index, view, at: performance.now() - origin, rate });
        await rest(rate === "slow" ? 310 : index === 0 ? 1020 : 530);
        await c.play();
        while (c.live) await raf();
        await rest(
          rate === "slow" ? 300 : index === list.length - 1 ? 1600 : 680,
        );
      }
      const duration = performance.now() - origin;
      cancelAnimationFrame(anim);
      recorder.stop();
      await finished;
      for (const track of output.getTracks()) track.stop();
      delete a.rendered;
      const blob = new Blob(blocks, { type: mimeType });
      for (let j = 0; j < blob.size; j += 491520) {
        const str = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(blob.slice(j, j + 491520));
        });
        await window.appendChunk(str);
      }
      return { chapters, events, frames, mimeType, duration, size: blob.size };
    }, selected)
    .finally(() => file.close());
  await save(dir, "film.json", {
    ...result,
    selected,
    errors,
    gpu,
    browser: browser.version(),
  });
  console.log(result.duration, result.size, result.frames.length);
  assert.deepEqual(errors, []);
  for (const { index } of result.chapters) {
    const times = result.events.filter((e) => e.shot === index);
    assert.deepEqual(
      times.map((e) => e.type),
      ["start", "strike", "attack", "seated", "release", "end"],
    );
    const positions = result.frames
      .filter((f) => f.shot === index)
      .map((f) => f.p);
    assert.ok(positions.includes(0.44) && positions.includes(0.93));
  }
} finally {
  await browser.close();
}
