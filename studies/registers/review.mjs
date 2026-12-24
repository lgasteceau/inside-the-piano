import { readFile, mkdir, copyFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const input = resolve(process.argv[2]);
const before = resolve(process.argv[3]);
const out = fileURLToPath(
  new URL("../../build/registers/review/", import.meta.url),
);
await mkdir(out, { recursive: true });
const { results, errors } = JSON.parse(
  await readFile(resolve(input, "report.json"), "utf8"),
);
if (errors.length || !results.length) throw Error("Recette incomplète");
const views = {
  longueurs: "Longueurs",
  macro: "Macro",
  bout: "En bout",
  vibration: "Vibration figée",
  experience: "Corde idéale",
  loupe: "Loupe · nouvelle",
  piano: "Piano · nouvelle",
};
const devices = {
  pc: "PC",
  laptop: "PC compact",
  tablet: "Tablette",
  mobile: "Mobile",
  compact: "Petit mobile",
};
for (const { name } of results)
  for (const view in views) {
    const file = name + "-" + view + ".png";
    await copyFile(resolve(input, file), resolve(out, file));
    if (!["loupe", "piano"].includes(view))
      await copyFile(resolve(before, file), resolve(out, "A-" + file));
  }
const options = (count) =>
  Object.entries(views)
    .slice(0, count)
    .map(([v, t]) => '<option value="' + v + '">' + t + "</option>")
    .join("");
await writeFile(
  resolve(out, "index.html"),
  `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="data:,"><title>Comparaison · Du grave à l’aigu</title>
<style>body{margin:2vh auto;background:#faf7ef;font:15px/1.5 system-ui;color:#382a22;max-width:1320px;padding:0 3vw}h1{font:500 clamp(28px,4vw,48px) Georgia;margin:12px 0}a,input{color:#903525;accent-color:#903525}nav,label,section{display:flex;align-items:center;gap:12px;flex-wrap:wrap}select{font:inherit;border:1px solid #baaa95;background:#fffdf9;padding:7px;min-height:44px;color:#382a22}figure{position:relative;margin:12px auto;width:fit-content;max-width:100%;border:1px solid #c5b495}img{display:block;max-height:65vh;max-width:100%}#left{position:absolute;inset:0}i{position:absolute;top:0;bottom:0;border-left:2px solid #903525}section{justify-content:space-between}input{width:100%;height:28px;margin:6px 0}output{font-variant-numeric:tabular-nums}p{max-width:90ch}</style>
<nav><a href="/">Manipuler le prototype</a> · <a href="http://127.0.0.1:5469/?page=history&id=pianov251">Étude dans Timeline</a></nav>
<h1>Du grave à l’aigu · Comparer</h1>
<section><label>V2.5<select id="a">${options(5)}</select></label><select aria-label="Format" id="d">${results.map((r) => '<option value="' + r.name + '">' + devices[r.name] + " · " + r.width + " × " + r.height + "</option>").join("")}</select><label>V2.5.1<select id="b">${options(7)}</select></label></section>
<figure><img id="right" alt=""><img id="left" alt=""><i></i></figure>
<label>Part de gauche <output></output><input type="range" min="0" max="100" value="50" aria-label="Part de gauche"></label>
<p id="perf"></p><p>Le choix de gauche aligne les deux versions. À droite, explorez aussi la loupe et le modèle D, sans équivalent direct en V2.5. La vue d’ensemble compare les longueurs. La macro compare les diamètres. Les deux vues utilisent des échelles différentes. Les cadences décrivent les intervalles d’affichage dans Chrome sur un seul ordinateur.</p>
<script>
const data=${JSON.stringify(results)}, q=s=>document.querySelector(s), A=q("#a"),B=q("#b"),D=q("#d"),range=q("input");
A.value=B.value="macro"; A.oninput=()=>B.value=A.value;
function display(){
for(const [id,p] of [["#left",A],["#right",B]]){
 q(id).src=(p===A?"A-":"")+D.value+"-"+p.value+".png";q(id).alt=p.selectedOptions[0].text
}
const {perf}=data.find(r=>r.name===D.value);
q("#perf").textContent="Vibration V2.5.1 · "+perf.fps.toFixed(1)+" images/s · intervalle médian "+perf.median.toFixed(1)+" ms · p95 "+perf.p95.toFixed(1)+" ms";
}
function drag(){q("#left").style.clipPath="inset(0 "+(100-range.value)+"% 0 0)";q("i").style.left=range.value+"%";q("output").value=range.value+" %"}
for(const el of [A,B,D])el.onchange=display;range.oninput=drag;display();drag();
</script></html>`,
);
