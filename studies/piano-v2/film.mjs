import assert from "node:assert/strict";
import { open } from "node:fs/promises";
import { join } from "node:path";
import {
  camera,
  destination,
  devices,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
} from "./browser.mjs";

// Only this temporary Playwright target and its own Web Audio mix.
// No microphone, application windows, desktop capture or personal profile.
function tap(delayMs) {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...args) {
    const value = connect.call(this, destination, ...args);
    if (
      this.context instanceof AudioContext &&
      destination === this.context.destination
    ) {
      window.tap ??= this.context.createMediaStreamDestination();
      // Optional, recording-only lip sync. The original destination,
      // instrument and instrumentation graph are unchanged. The capture
      // branch waits for Chrome's screen transfer and WebM audio lead.
      const offset = this.context.createDelay(0.24);
      offset.delayTime.value = delayMs / 1000;
      connect.call(this, offset);
      connect.call(offset, window.tap);
    }
    return value;
  };
}

const root = await destination();
const browser = await launch(),
  errors = [],
  chapters = [];
try {
  const page = await pageFor(browser, devices.desktop, errors);
  const delayMs = Number(process.env.PIANO_MOVIE_OFFSET || 0);
  assert(delayMs >= 0 && delayMs <= 180);
  await page.addInitScript(tap, delayMs);
  await navigate(page);
  const gpu = await renderer(page);
  await page.keyboard.down("k");
  await page.waitForFunction(
    () => window.tap && window.pianoVisit.clock.state === "playing",
  );
  await page.evaluate(() => window.pianoVisit.reset());
  await page.keyboard.up("k");
  await settle(page);
  await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const ctx = canvas.getContext("2d", { alpha: false });
    const video = canvas.captureStream(40);
    const output = new MediaStream([
      ...video.getVideoTracks(),
      ...window.tap.stream.getAudioTracks(),
    ]);
    const mimeType = "video/webm;codecs=vp9,opus";
    const recorder = new MediaRecorder(output, {
      mimeType,
      videoBitsPerSecond: 11000000,
      audioBitsPerSecond: 192000,
    });
    let last = -1,
      origin,
      anim;
    const chunks = [],
      frames = [],
      events = [];
    const end = new Promise((res, rej) => {
      recorder.ondataavailable = (ev) => chunks.push(ev.data);
      recorder.onstop = res;
      recorder.onerror = () => rej(Error("Recorder failed"));
    });
    const stamp = () => performance.now() - origin;
    window.recording = {
      stamp,
      async show({ data, id, captured }) {
        const img = new Image();
        img.src = `data:image/jpeg;base64,${data}`;
        await img.decode();
        if (id <= last) return;
        if (img.width !== canvas.width || img.height !== canvas.height)
          throw Error("Screencast resolution");
        ctx.drawImage(img, 0, 0);
        last = id;
        if (origin)
          frames.push([
            stamp(),
            id,
            captured * 1000 - performance.timeOrigin - origin,
          ]);
      },
      ready: () => last >= 0,
      start() {
        const v = window.pianoVisit;
        v.clock.trace = (e) => events.push({ ...e, t: stamp() });
        origin = performance.now();
        recorder.start(1000);
        // Chrome can stop transmitting a static page. Refresh only the
        // recording surface so a long still frame lasts until the next event.
        function pump() {
          ctx.drawImage(canvas, 0, 0);
          anim = requestAnimationFrame(pump);
        }
        pump();
      },
      async stop() {
        const duration = stamp();
        cancelAnimationFrame(anim);
        recorder.stop();
        await end;
        for (const track of output.getTracks()) track.stop();
        const blob = new Blob(chunks, { type: mimeType });
        for (let i = 0; i < blob.size; i += 491520) {
          const str = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(",")[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob.slice(i, i + 491520));
          });
          await window.addPart(str);
        }
        return { duration, mimeType, events, frames, size: blob.size };
      },
    };
  });
  const session = await page.context().newCDPSession(page);
  let index = 0,
    active = true;
  const pending = new Set();
  session.on("Page.screencastFrame", ({ sessionId, data, metadata }) => {
    void session.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    if (!active || pending.size >= 2) return;
    const item = page
      .evaluate((frame) => window.recording.show(frame), {
        id: index++,
        data,
        captured: metadata.timestamp,
      })
      .catch((err) => errors.push(String(err)))
      .finally(() => pending.delete(item));
    pending.add(item);
  });
  await session.send("Page.startScreencast", {
    format: "jpeg",
    quality: 96,
    everyNthFrame: 1,
  });
  await page.waitForFunction(() => window.recording.ready());
  await page.evaluate(() => window.recording.start());
  const wait = (ms) => page.waitForTimeout(ms);
  const click = async (selector) => {
    await page.locator(selector).click();
    await page.mouse.move(1, 1);
    await settle(page);
  };
  async function chapter(name) {
    const t = await page.evaluate(() => window.recording.stamp());
    chapters.push({ name, t });
    console.log(Math.round(t), name);
  }
  const play = async () => {
    await page.locator(".play").click();
    await page.mouse.move(1, 1);
    await page.waitForFunction(
      () => window.pianoVisit.clock.p === 1 && !window.pianoVisit.clock.live,
    );
    await settle(page);
  };
  await chapter("Le piano à queue");
  await wait(1280);
  const r = await page.locator(".stage").boundingBox();
  const x = r.x + r.width * 0.5,
    y = r.y + r.height * 0.54;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 38; i++) {
    const t = (1 - Math.cos((i * Math.PI) / 38)) / 2;
    await page.mouse.move(x + 57 * t, y + 17 * t);
    await wait(22);
  }
  await page.mouse.up();
  await page.mouse.move(1, 1);
  await settle(page);
  const before = await camera(page);
  await wait(650);
  await chapter("Le couvercle et son appui");
  await click(".stops button:first-child");
  await wait(480);
  await click(".stops button:nth-child(2)");
  await wait(580);
  await chapter("Éclaté et retour au clavier");
  await click(".stops button:nth-child(4)");
  await wait(860);
  const expanded = await camera(page);
  await play();
  identical(
    expanded,
    await camera(page),
    "Reassemble to play, restore the exploded layout",
  );
  await wait(620);
  await click(".stops button:nth-child(2)");
  await wait(590);
  await chapter("Du piano à la mécanique");
  await click("nav button:last-child");
  await wait(1120);
  await click(".steps button:last-child");
  await chapter("Le geste au ralenti");
  await play();
  await wait(650);
  await chapter("Échappement et frappe");
  await click('[data-at="echappement"]');
  await wait(710);
  await click(".choices button:nth-child(3)");
  await wait(1020);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 43; i++) {
    const t = (1 - Math.cos((i * Math.PI) / 43)) / 2;
    await page.mouse.move(x - 59 * t, y + 19 * t);
    await wait(22);
  }
  await page.mouse.up();
  await page.mouse.move(1, 1);
  await settle(page);
  await wait(500);
  await click(".cta");
  await wait(1110);
  await click(".choices button:nth-child(4)");
  await wait(1150);
  await chapter("Le départ de l’étouffoir à 23 mm");
  const ruler = 'button[aria-label^="Mesurer"]';
  await click(ruler);
  await page
    .locator(".chronology .menu button:last-child")
    .scrollIntoViewIfNeeded();
  await wait(1960);
  await click(".chronology .menu button:first-child");
  await wait(1310);
  await click(ruler);
  await wait(2050);
  await click("dialog header button");
  await chapter("Le geste et sa coupe");
  await click(".choices button:nth-child(2)");
  await click(".steps button:last-child");
  await wait(710);
  await play();
  await wait(850);
  await chapter("Retour du feutre à 634 ms");
  await click(ruler);
  await page
    .locator(".chronology .menu button:last-child")
    .scrollIntoViewIfNeeded();
  await wait(870);
  await click(".chronology .menu button:last-child");
  await wait(1350);
  await chapter("Tenue et relâchement en temps réel");
  await click(".rates button:nth-child(2)");
  await wait(420);
  await page.keyboard.down("k");
  await page.waitForFunction(() => window.pianoVisit.clock.state === "holding");
  await wait(1370);
  await page.keyboard.up("k");
  await page.waitForFunction(() => window.pianoVisit.clock.p === 1);
  await settle(page);
  await wait(740);
  await chapter("Le cadrage retrouvé");
  await click("nav button:first-child");
  const after = await camera(page);
  for (const k of ["position", "orientation", "target", "zoom", "projection"])
    identical(before[k], after[k], `Return to frame ${k}`);
  await wait(1470);
  await chapter("Sources et crédits");
  await click("footer button:last-child");
  await page
    .locator('dialog a[href="/audio/salamander/credits.txt"]')
    .scrollIntoViewIfNeeded();
  await wait(3100);
  await click("dialog header button");
  await wait(850);
  active = false;
  await session.send("Page.stopScreencast");
  await Promise.all([...pending]);
  const file = await open(join(root, "geste.webm"), "wx");
  await page.exposeFunction("addPart", async (data) =>
    file.writeFile(Buffer.from(data, "base64")),
  );
  const result = await page
    .evaluate(() => window.recording.stop())
    .finally(() => file.close());
  const report = {
    ...result,
    chapters,
    delayMs,
    gpu,
    browser: browser.version(),
    errors,
  };
  await save(root, "report.json", report);
  assert.equal(result.events.filter((e) => e.type === "attack").length, 5);
  assert(result.frames.length > 120);
  assert.deepEqual(errors, []);
  console.log(result.duration, result.frames.length, result.size);
} finally {
  await browser.close();
}
