import assert from "node:assert/strict";
import test from "node:test";
import { Cursor, lastMeasure, speeds, stepMs } from "./cursor.mjs";

test("les liens conservent le passage et sa vitesse, sans démarrage ni tour fantôme", () => {
  const c = Cursor.fromParams(
    new URLSearchParams("debut=16&fin=18&mesure=17&vitesse=0.75&boucle=1"),
  );
  assert.deepEqual(c.query, {
    debut: 16,
    fin: 18,
    mesure: 17,
    vitesse: 0.75,
    boucle: 1,
  });
  assert.equal(c.running, false);
  assert.equal(c.turn, 1);
  const empty = Cursor.fromParams(
    new URLSearchParams("debut=30&fin=5&mesure=30&vitesse=-1&boucle=1"),
  );
  assert.deepEqual(empty.query, new Cursor().query);
  const pickup = Cursor.fromParams(
    new URLSearchParams("debut=0&fin=0&boucle=1"),
  );
  assert.equal(pickup.query.fin, 0);
  assert.equal(pickup.query.boucle, 1);
});

test("la levée précède 25 mesures indépendantes, sans départ automatique", () => {
  const c = new Cursor();
  c.tick(5000);
  assert.equal(c.at, 0);
  assert.equal(c.running, false);
  c.start(5000);
  c.tick(5000 + 25 * stepMs);
  assert.equal(c.at, lastMeasure);
  assert.equal(c.running, true);
  c.tick(5000 + 26 * stepMs);
  assert.equal(c.finished, true);
  assert.equal(c.running, false);
  c.start(100000);
  assert.equal(c.at, 0);
});
test("passage inclusif et reprise après plusieurs tours manqués à chaque vitesse", () => {
  for (const speed of speeds) {
    const c = new Cursor();
    c.range(16, 18, true);
    c.speed(speed, 0);
    c.start(0);
    c.tick((stepMs * 2) / speed);
    assert.equal(c.at, 18);
    c.tick((stepMs * 60) / speed);
    assert.equal(c.at, 16);
    assert.equal(c.turn, 21);
    c.pause((stepMs * 61) / speed);
    c.tick((stepMs * 99) / speed);
    assert.equal(c.at, 17);
  }
});
test("changement de vitesse à mi-course, pause et reprise", () => {
  const c = new Cursor(7);
  c.start(0);
  c.speed(0.5, stepMs / 2);
  c.tick(stepMs);
  assert.equal(c.at, 7);
  c.pause(stepMs);
  c.start(5000);
  c.tick(5000 + stepMs / 2);
  assert.equal(c.at, 8);
});
test("passage d’un repère, sortie par sélection directe et bornes invalides", () => {
  const c = new Cursor();
  assert.equal(c.range(3, 3, true), true);
  c.start(0);
  c.tick(3 * stepMs);
  assert.equal(c.at, 3);
  assert.equal(c.turn, 4);
  for (const [a, b] of [
    [5, 4],
    [-1, 0],
    [0, 26],
    [4, 4.2],
  ]) {
    assert.equal(c.range(a, b), false);
    assert.equal(c.at, 3);
  }
  c.seek(19);
  assert.equal(c.at, 19);
  assert.equal(c.whole, true);
  assert.equal(c.running, false);
  assert.equal(c.loop, false);
});
