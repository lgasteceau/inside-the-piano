const $ = (id) => document.getElementById(id);
export const fmt = (n, d = 0) =>
  n.toLocaleString("fr-FR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const modes = {
  attaque: {
    field: "attack",
    steps: 150,
    ticks: [0, 25, 50, 75, 100, 125, 150],
    unit: "ms",
    x: (i) => i,
    at: (i) => i,
  },
  decroissance: {
    field: "decay",
    steps: 500,
    ticks: [0, 5, 10, 15, 20, 25],
    unit: "s",
    x: (i) => i * 0.05,
    at: (t) => t * 20,
  },
  timbre: {
    field: "band",
    steps: 359,
    ticks: [20, 50, 100, 200, 500, 1000, 2000, 4000, 8000],
    unit: "Hz",
    x: (i) => 20 * 400 ** ((i + 0.5) / 360),
    at: (t) =>
      Math.max(
        0,
        Math.min(359, (360 * Math.log(t / 20)) / Math.log(400) - 0.5),
      ),
  },
};
function element(tag, attributes, content) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes))
    node.setAttribute(key, value);
  if (content != null) node.textContent = content;
  return node;
}
function description(view, a, b) {
  const first = a.analysis,
    second = b.analysis;
  if (view === "attaque") {
    const times = (data) => `${fmt(data.onset45)} et ${fmt(data.onset35)} ms`;
    return [
      "Quand l’attaque apparaît-elle ?",
      a.label +
        " franchit les repères à " +
        times(first) +
        ", contre " +
        times(second) +
        " pour " +
        b.label +
        ". Ces repères sont placés 45 et 35 dB sous le maximum. Le niveau est mesuré sur 5 ms, chaque milliseconde, depuis le début du fichier.",
    ];
  }
  if (view === "timbre") {
    const f = (data) => `${fmt(data.peaks[0].hz, 1)} Hz`;
    return [
      "Quelle fréquence ressort le plus ?",
      "Le pic le plus fort est proche de " +
        f(first) +
        " pour " +
        a.label +
        " et de " +
        f(second) +
        " pour " +
        b.label +
        ". Le son contient plusieurs fréquences. La plus forte n’est pas toujours celle qui donne son nom à la note. Mesure entre 100 et 441 ms, sur une échelle logarithmique.",
    ];
  }
  const time = (data) =>
    data.drop === null ? "non atteint" : `${fmt(data.drop, 2)} s`;
  return [
    "Combien de temps pour perdre 20 dB ?",
    a.label +
      " · " +
      time(first) +
      " contre " +
      time(second) +
      " pour " +
      b.label +
      ". On part du maximum de chaque prise et on attend une baisse maintenue au moins 250 ms. C’est une mesure de décroissance, pas une durée d’audibilité.",
  ];
}

export function preview(svg, values) {
  svg.replaceChildren(
    element("path", {
      d: values
        .map((v, i) => {
          const h = Math.max(1, v / 20);
          return `M${i * 2 + 1} ${22 - h}v${2 * h}`;
        })
        .join(""),
      stroke: "currentColor",
      "stroke-width": 1.4,
    }),
  );
}

export function graph() {
  const svg = $("figure"),
    range = $("probe"),
    readout = $("probeValues");
  let current, guide, xAt, active;
  let markers = [];
  function read() {
    if (!guide) return;
    const { view, a, b } = current,
      mode = modes[view],
      i = Number(range.value);
    const x = xAt(i);
    guide.setAttribute("transform", `translate(${x},0)`);
    const readings = [a, b].map((item) => {
      const v = item.analysis[mode.field][i];
      return (
        item.label +
        " · " +
        (v == null
          ? view === "timbre"
            ? "hors raie"
            : "fin"
          : `${v <= -96 ? "≤ −96" : fmt(v, 1)} dBFS`)
      );
    });
    const label = `${fmt(mode.x(i), view === "decroissance" ? 2 : 0)} ${mode.unit}`;
    range.setAttribute("aria-valuetext", [label, ...readings].join(", "));
    readout.replaceChildren(
      ...[label, ...readings].map((t) => {
        const span = document.createElement("span");
        span.textContent = t;
        return span;
      }),
    );
  }
  function draw() {
    if (!current) return;
    const { view, a, b } = current;
    const { field, steps, ticks, unit, at } = modes[view];
    const { width: w, height: h, x } = svg.getBoundingClientRect();
    if (!w || !h) return;
    // Les marges passent de px à rem avec le zoom et sur les petits écrans.
    const hit = range.getBoundingClientRect();
    const left = hit.left - x;
    const right = hit.right - x;
    const top = 25,
      base = h - 29;
    xAt = (i) => left + ((right - left) * i) / steps;
    const y = (v) =>
      base - ((base - top) * (96 + Math.max(-96, Math.min(0, v)))) / 96;
    const put = (tag, attrs, content) => element(tag, attrs, content);
    const shapes = [];
    const line = (x1, y1, x2, y2, stroke = "#d8cbb5") =>
      put("line", { x1, y1, x2, y2, stroke });
    const text = (x, y, t, anchor = "middle") =>
      put("text", { x, y, "text-anchor": anchor }, t);
    shapes.push(
      text(
        0,
        14,
        view === "timbre" ? "dBFS · spectre" : "dBFS · niveau RMS",
        "start",
      ),
      text(right, 14, unit, "end"),
    );
    for (const level of [0, -20, -40, -60, -80]) {
      const l = line(left, y(level), right, y(level));
      l.setAttribute("stroke-dasharray", "3 4");
      shapes.push(
        l,
        text(
          left - 8,
          y(level) + 4,
          level === 0 ? "0" : `−${Math.abs(level)}`,
          "end",
        ),
      );
    }
    const available =
      (right - left) /
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const marks =
      available < 11
        ? [ticks[0], ticks.at(-1)]
        : available < 28 && ticks.length > 6
          ? ticks.filter((_, k) => k % 2 === 0)
          : ticks;
    for (const v of marks) {
      const x = xAt(at(v));
      shapes.push(
        line(x, base, x, base + 5, "#927c5d"),
        text(
          x,
          base + 20,
          v >= 1000 ? `${v / 1000}k` : v,
          v === ticks.at(-1) ? "end" : "middle",
        ),
      );
    }
    shapes.push(line(left, base, right, base, "#aa9676"));
    const path = (item, primary) => {
      const points = item.analysis[field];
      const last = Math.min(steps, points.length - 1);
      const color = primary ? "#95332e" : "#775326";
      if (view === "timbre") {
        const half = (right - left) / steps / 4;
        const bars = points
          .map((v, i) =>
            v == null || v <= -96
              ? ""
              : "M" +
                (xAt(i) + (primary ? -half : half)).toFixed(2) +
                " " +
                base +
                "V" +
                y(v).toFixed(2),
          )
          .join("");
        shapes.push(
          put("path", {
            d: bars,
            stroke: color,
            fill: "none",
            "stroke-width": Math.max(0.7, half * 1.65),
          }),
        );
        return;
      }
      const d = points
        .slice(0, last + 1)
        .map(
          (v, i) => `${(i ? "L" : "M") + xAt(i).toFixed(2)} ${y(v).toFixed(2)}`,
        )
        .join("");
      if (primary)
        shapes.push(
          put("path", {
            class: "observed",
            d: `${d}V${base}H${left}Z`,
            fill: color,
            "fill-opacity": 0.082,
          }),
        );
      shapes.push(
        put("path", {
          d,
          stroke: color,
          fill: "none",
          "stroke-width": primary ? 2.45 : 1.9,
          "stroke-dasharray": primary ? "none" : "6 4",
          "stroke-linejoin": "round",
        }),
      );
    };
    path(a, true);
    path(b, false);
    guide = put("g", { "aria-hidden": true });
    guide.append(
      line(0, top, 0, base, "#463a2e"),
      put("path", { d: `M-5 ${top}h10l-5 7z`, fill: "#463a2e" }),
    );
    shapes.push(guide);
    // La sonde verticale appartient au lecteur. Les points ne suivent que la lecture.
    markers =
      view === "decroissance"
        ? [a, b].map((item, i) => {
            const dot = put("circle", {
              "aria-hidden": true,
              class: "playhead",
              visibility: "hidden",
              r: 5.5,
              stroke: "#fffaf0",
              "stroke-width": 2,
              fill: i ? "#775326" : "#95332e",
            });
            shapes.push(dot);
            const data = item.analysis;
            // Une image juste avant l'attaque peut être plus proche que la
            // suivante. Tolérance de demi-image à 60 Hz, limitée au premier
            // point. Ni l'horloge audio ni les instants de mesure ne changent.
            const onset = data.onset45 / 1000;
            return (time, ids) => {
              if (
                !ids.includes(item.id) ||
                time < onset - 1 / 120 ||
                time >= data.frames / data.rate
              ) {
                dot.setAttribute("visibility", "hidden");
                return;
              }
              const idx = Math.min(
                Math.max(time, onset) * 20,
                data.decay.length - 1,
                steps,
              );
              const j = Math.floor(idx);
              const db =
                data.decay[j] +
                (idx - j) *
                  ((data.decay[j + 1] ?? data.decay[j]) - data.decay[j]);
              dot.setAttribute("cx", xAt(idx));
              dot.setAttribute("cy", y(db));
              if (dot.getAttribute("visibility") !== "visible")
                dot.setAttribute("visibility", "visible");
            };
          })
        : [];
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.replaceChildren(...shapes);
    read();
  }
  range.addEventListener("input", read);
  // L'axe correspond au tracé, indépendamment de la largeur du curseur natif.
  const scan = (e) => {
    const rect = range.getBoundingClientRect();
    range.value = String(
      Math.round(((e.clientX - rect.x) / rect.width) * Number(range.max)),
    );
    read();
  };
  range.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    range.focus({ preventScroll: true });
    range.setPointerCapture(e.pointerId);
    active = e.pointerId;
    scan(e);
  });
  range.addEventListener("pointermove", (e) => {
    if (active === e.pointerId) scan(e);
  });
  range.addEventListener("lostpointercapture", () => {
    active = null;
  });
  new ResizeObserver(draw).observe(svg);
  function drawComparison(view, a, b) {
    const mode = modes[view];
    if (view !== current?.view) {
      range.max = String(mode.steps);
      range.value = String({ attaque: 30, decroissance: 40, timbre: 84 }[view]);
    }
    current = { view, a, b };
    const [title, explanation] = description(view, a, b);
    $("insight").textContent = title;
    $("explanation").textContent = explanation;
    draw();
  }
  drawComparison.follow = (time, ids) => {
    for (const mark of markers) mark(time, ids);
  };
  return drawComparison;
}
