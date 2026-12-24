import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const [gallery, shots, previous, prototype, links, before] = process.argv
  .slice(2)
  .map((x) => resolve(x));
const out = fileURLToPath(
  new URL("../../build/piano-v253/review/", import.meta.url),
);
await mkdir(out, { recursive: true });
const sets = [
  {
    label: "Galerie",
    views: {
      first: "Première visite",
      menu: "Menu compact",
      all: "Galerie",
      return: "Reprise",
      geste: "Le geste",
      cordes: "Après la frappe",
      pedale: "Pédale forte",
      piano: "Piano entier",
    },
    layouts: ["desktop", "pc", "tablet", "mobile", "small"],
  },
  {
    label: "Registres",
    views: {
      longueurs: "Longueurs",
      macro: "Macro",
      loupe: "Loupe",
      bout: "En bout",
      vibration: "Vibration",
      experience: "Corde idéale",
      piano: "Piano annoté",
    },
    layouts: ["pc", "laptop", "tablet", "mobile", "compact"],
  },
  {
    label: "Anatomie",
    views: { anatomie: "Cordes du D" },
    layouts: ["desktop", "tablet", "mobile", "small"],
  },
];
for (const [i, set] of sets.entries()) {
  set.sizes = [];
  for (const k of set.layouts) {
    for (const key of Object.keys(set.views)) {
      const paths =
        i === 2
          ? [
              resolve(before, k + "-anatomie.png"),
              resolve(links, k + "-anatomie.png"),
            ]
          : i
            ? [
                resolve(prototype, k + "-" + key + ".png"),
                resolve(shots, k + "-" + key + ".png"),
              ]
            : [
                resolve(previous, k + "-v252-" + key + ".png"),
                resolve(gallery, k + "-v253-" + key + ".png"),
              ];
      const sizes = [];
      for (const [side, file] of paths.entries()) {
        const img = await readFile(file);
        sizes.push(img.readUInt32BE(16) + " × " + img.readUInt32BE(20));
        await copyFile(
          file,
          resolve(out, [i, k, key, side].join("-") + ".png"),
        );
      }
      assert.equal(sizes[0], sizes[1]);
      if (key === Object.keys(set.views)[0]) set.sizes.push(sizes[0]);
    }
  }
}
await writeFile(
  resolve(out, "index.html"),
  `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="data:,"><title>Revue de la V2.5.2</title>
<style>body{margin:2vh auto;background:#faf7ef;font:15px/1.5 system-ui;color:#382a22;max-width:1320px;padding:0 3vw}h1{font:500 clamp(26px,4vw,48px) Georgia;margin:12px 0}a,input{color:#903525;accent-color:#903525}nav,label,section{display:flex;align-items:center;gap:12px;flex-wrap:wrap}select{font:inherit;border:1px solid #baaa95;background:#fffdf9;padding:7px;min-height:44px;color:#382a22}figure{position:relative;margin:12px auto;width:fit-content;max-width:100%;border:1px solid #c5b495}img{display:block;max-height:65vh;max-width:100%}#left{position:absolute;inset:0}i{position:absolute;top:0;bottom:0;border-left:2px solid #903525}section{justify-content:space-between}input{width:100%;height:28px;margin:6px 0}output{font-variant-numeric:tabular-nums}</style>
<nav><a href="/?mode=comprendre&visite=premiere">Galerie</a><a href="/?mode=comprendre&parcours=registres">Parcours 04</a><a href="http://127.0.0.1:5469/?page=history&id=pianov253">Timeline</a></nav>
<h1>V2.5.2 et V2.5.3 · Du grave à l’aigu</h1>
<section><label>Comparer<select id="a"><option value="0">Galerie</option><option value="1">Registres</option><option value="2">Anatomie</option></select></label><select aria-label="Vue" id="v"></select><select aria-label="Format" id="d"></select><strong>V2.5.2 à gauche · V2.5.3 à droite</strong></section>
<figure><img id="right" alt="V2.5.3"><img id="left" alt="Témoin"><i></i></figure>
<label>Part du témoin <output></output><input type="range" min="0" max="100" value="50" aria-label="Part du témoin"></label>
<script>
const data=${JSON.stringify(sets)},q=s=>document.querySelector(s), A=q("#a"),V=q("#v"),D=q("#d"),range=q("input");
function display(){
const prefix=[A.value,D.value,V.value].join("-");
q("#left").src=prefix+"-0.png";q("#right").src=prefix+"-1.png";
}
function choose(){const s=data[A.value];V.replaceChildren(...Object.entries(s.views).map(([v,t])=>new Option(t,v)));D.replaceChildren(...s.layouts.map((k,i)=>new Option(s.sizes[i],k)));if(+A.value===1)V.value="vibration";display()}
function drag(){q("#left").style.clipPath="inset(0 "+(100-range.value)+"% 0 0)";q("i").style.left=range.value+"%";q("output").value=range.value+" %"}
A.value=location.search.includes("anatomie")?"2":location.search.includes("registres")?"1":"0";A.onchange=choose;V.onchange=D.onchange=display;range.oninput=drag;choose();drag();
</script></html>`,
);
