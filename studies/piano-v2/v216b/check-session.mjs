import assert from "node:assert/strict";
import test from "node:test";
import { speeds, stepMs } from "../v216a/cursor.mjs";
import { marker } from "./programme.mjs";
import { readSettings, Session, writeSettings } from "./session.mjs";

const passage = "vue=analyse&mesure=17&debut=16&fin=18&boucle=1&vitesse=0.75";
const make = (raw = passage) => new Session(new URLSearchParams(raw));

test("les paramètres de Comprendre et ceux du répertoire restent indépendants", () => {
  const url = new URL(
    "http://127.0.0.1/?mode=jouer&mesure=3&vitesse=1&detail=1&vue=dessus",
  );
  assert.equal(new Session(readSettings(url)).cursor.at, 0);
  const session = make();
  writeSettings(url, { ...session.query, detail: "fiche" });
  assert.equal(url.searchParams.get("mesure"), "3");
  assert.equal(url.searchParams.get("vitesse"), "1");
  assert.equal(url.searchParams.get("detail"), "1");
  assert.equal(url.searchParams.get("vue"), "dessus");
  assert.equal(readSettings(url).get("detail"), "fiche");
  assert.deepEqual(new Session(readSettings(url)).query, session.query);
  writeSettings(url, { detail: null });
  assert.equal(url.searchParams.has("rep-detail"), false);
});

test("le programme ouvre un parcours silencieux, sans départ automatique", () => {
  for (const raw of ["", "vue=inconnu&mesure=48", "vue=constructor&fin=999"]) {
    const session = make(raw);
    assert.ok(session.library && session.landing && !session.analysis);
    assert.equal(session.cursor.running, false);
    assert.equal(session.cursor.at, 0);
    assert.equal(session.enter("__proto__", 0), false);
    assert.equal(marker(session.cursor), "Levée et 25 mesures");
  }
});

test("une mesure sélectionnée reste identique après plusieurs allers-retours", () => {
  const session = make();
  const c = session.cursor;
  const initial = c.query;
  assert.equal(marker(c), "Mesure 17 · Boucle 16–18 · 0,75×");
  for (const view of [
    "contemplation",
    "analyse",
    "programme",
    "analyse",
    "contemplation",
  ]) {
    assert.ok(session.enter(view, 10000));
    assert.deepEqual(c.query, initial);
    assert.equal(session.cursor, c);
    assert.equal(c.running, false);
    assert.equal(c.turn, 1);
  }
});

test("un changement de mode ne remet à zéro ni la fraction de mesure ni le tour", () => {
  for (const rate of speeds) {
    const session = make(),
      c = session.cursor;
    c.speed(rate, 0);
    const unit = stepMs / rate;
    c.start(0);
    session.enter("contemplation", 0.5 * unit);
    assert.ok(c.running);
    assert.equal(c.at, 17);
    assert.equal(c.elapsed, stepMs / 2);
    session.enter("analyse", 2.25 * unit);
    assert.equal(c.at, 16);
    assert.equal(c.turn, 2);
    assert.equal(c.elapsed, stepMs / 4);
    assert.ok(c.running && c.loop);
    assert.equal(c.rate, rate);
  }
});

test("programme et jeu libre suspendent le repère, sans perdre les bornes", () => {
  const session = make(),
    c = session.cursor;
  c.start(0);
  session.enter("programme", 800);
  assert.equal(c.running, false);
  assert.equal(c.elapsed, 600);
  session.enter("contemplation", 1800);
  c.start(3000);
  session.switchActivity(false, 4200);
  assert.equal(session.enter("analyse", 5000), false);
  c.tick(6400);
  assert.equal(c.running, false);
  assert.equal(c.at, 18);
  assert.equal(c.elapsed, 100);
  session.switchActivity(true, 8000);
  assert.equal(session.screen, "contemplation");
  assert.deepEqual(c.query, {
    debut: 16,
    fin: 18,
    mesure: 18,
    vitesse: 0.75,
    boucle: 1,
  });
});
test("la boucle sur la levée reste partageable, à l’arrêt au premier tour", () => {
  const session = make();
  session.cursor.range(0, 0, true);
  session.cursor.start(0);
  session.enter("contemplation", 2 * stepMs);
  assert.equal(session.cursor.turn, 2);
  const url = new URLSearchParams(
    Object.entries(session.query).filter(([, v]) => v !== null),
  );
  const other = new Session(url);
  assert.deepEqual(other.query, session.query);
  assert.equal(other.cursor.turn, 1);
  assert.equal(other.cursor.running, false);
});
test("à la fin d’un passage sans répétition, le mode suivant reste arrêté", () => {
  const session = make(),
    c = session.cursor;
  c.range(8, 9, false);
  c.start(0);
  session.enter("contemplation", 3 * stepMs);
  assert.equal(c.at, 9);
  assert.ok(c.finished && !c.running);
  session.enter("analyse", 4 * stepMs);
  c.start(8 * stepMs);
  assert.equal(c.at, 8);
});
