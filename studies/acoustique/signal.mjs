// Ce fichier n'analyse que des signaux décodés. Les niveaux sont secs, avant le gain d'écoute.
const round = (value) => Math.round(value * 100) / 100;
const db = (energy) => 10 * Math.log10(Math.max(energy, 1e-12));
const pixels = (value) => Math.round(Math.max(-96, value) * 10) / 10;
const max = (a) => a.reduce((m, n) => Math.max(m, n), -Infinity);

// Énergie moyenne des deux canaux. Une opposition de phase ne les annule pas.
function windows(left, right, width, step, partial = false) {
  const values = [];
  let sum = 0;
  let end = 0;
  for (let i = 0; i + (partial ? 1 : width) <= left.length; i += step) {
    const stop = Math.min(left.length, i + width);
    for (; end < stop; end++) sum += left[end] ** 2 + right[end] ** 2;
    values.push(db(sum / (2 * (stop - i))));
    for (let p = i; p < Math.min(stop, i + step); p++)
      sum -= left[p] ** 2 + right[p] ** 2;
  }
  return values;
}

// FFT radice 2, fenêtre de Hann périodique. Puissance par canal puis moyenne.
function bins(samples, from, size) {
  const real = new Float64Array(size);
  const imag = new Float64Array(size);
  for (let k = 0, rev = 0; k < size; k++) {
    real[rev] =
      samples[from + k] * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / size));
    let bit = size >> 1;
    while (rev & bit) {
      rev ^= bit;
      bit >>= 1;
    }
    rev ^= bit;
  }
  for (let length = 2; length <= size; length *= 2) {
    const half = length / 2;
    for (let i = 0; i < half; i++) {
      const c = Math.cos((-2 * Math.PI * i) / length);
      const s = Math.sin((-2 * Math.PI * i) / length);
      for (let j = i; j < size; j += length) {
        const k = j + half;
        const x = real[k] * c - imag[k] * s;
        const y = real[k] * s + imag[k] * c;
        real[k] = real[j] - x;
        imag[k] = imag[j] - y;
        real[j] += x;
        imag[j] += y;
      }
    }
  }
  // 2/N pour le spectre unilatéral, facteur 2 pour le gain cohérent de Hann.
  return real
    .subarray(0, size / 2)
    .map((x, i) => (x * x + imag[i] ** 2) * (4 / size) ** 2);
}

function spectrum(left, right, rate, size, nominal) {
  const start = Math.round(rate * 0.1);
  const a = bins(left, start, size);
  const b = bins(right, start, size);
  const powers = a.map((v, i) => db((v + b[i]) / 2));
  const step = rate / size;
  const peaks = [];
  for (let i = 1; i < powers.length - 1; i++) {
    const f = i * step;
    const [u, v, w] = [powers[i - 1], powers[i], powers[i + 1]];
    if (f < 20 || f > 8000 || !(v > u && v >= w && v > -90)) continue;
    const delta = (0.5 * (u - w)) / (u - 2 * v + w);
    peaks.push({ hz: round((i + delta) * step), db: round(v) });
  }
  peaks.sort((p, q) => q.db - p.db);
  const near = peaks.find(
    (p) => Math.abs(1200 * Math.log2(p.hz / nominal)) <= 55,
  );
  // Courbe condensée, maximum par intervalle logarithmique, sans rééchantillonnage audio.
  const band = new Array(360).fill(null);
  for (let i = 1; i < powers.length; i++) {
    const f = i * step;
    const j = Math.floor((Math.log(f / 20) / Math.log(400)) * band.length);
    if (j >= 0 && j < band.length)
      band[j] = Math.max(band[j] ?? -96, pixels(powers[i]));
  }
  return { band, near: near ?? null, peaks: peaks.slice(0, 4) };
}

function landmarks(attack) {
  const peak = max(attack);
  const onset = (delta) =>
    attack.findIndex(
      (v, i) => v >= peak - delta && attack[i + 1] >= peak - delta,
    );
  return {
    onset45: onset(45),
    onset35: onset(35),
    peakAt: attack.indexOf(peak),
    peakRms: round(peak),
  };
}

// Un bloc commence après le second repère et couvre au moins quatre cycles.
// Chercher une ressemblance à un décalage d'une période théorique. Il ne
// s'agit ni d'un accordeur ni de la datation physique du choc.
function regularity(left, right, rate, nominal, timing) {
  const period = Math.round(rate / nominal);
  const pairs = Math.max(3, Math.ceil((0.012 * rate) / period) - 1);
  const first = (timing.onset35 * rate) / 1000;
  for (let offset = first; offset < rate * 0.4; offset += period) {
    let min = 1;
    for (let n = 0; n < pairs; n++) {
      let a = 0,
        b = 0,
        ab = 0;
      const start = offset + n * period;
      for (let j = start; j < start + period; j++) {
        const k = j + period;
        a += left[j] ** 2 + right[j] ** 2;
        b += left[k] ** 2 + right[k] ** 2;
        ab += left[j] * left[k] + right[j] * right[k];
      }
      const floor = db(Math.min(a, b) / (2 * period));
      min = Math.min(
        min,
        floor < timing.peakRms - 35
          ? 0
          : ab / Math.max(1e-14, Math.sqrt(a * b)),
      );
      if (min < 0.65) break;
    }
    if (min >= 0.65)
      return {
        start: round((offset * 1000) / rate),
        end: round(((offset + (pairs + 1) * period) * 1000) / rate),
        min: round(min),
        period,
        pairs,
      };
  }
  return null;
}

export function analyse(buffer, midi) {
  const { sampleRate: rate, length, numberOfChannels: channels } = buffer;
  if (channels !== 2 || rate !== 48000 || length < 96000)
    throw Error("Analyse attendue en stéréo, 48 kHz, deux secondes au moins.");
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  const perMs = rate / 1000;
  const attack = windows(left, right, 5 * perMs, perMs);
  const timing = landmarks(attack);
  const stereo = [left, right].map((c) =>
    landmarks(windows(c, c, 5 * perMs, perMs)),
  );
  const decay = windows(left, right, 50 * perMs, 50 * perMs, true);
  const peak50 = max(decay);
  const peakIndex = decay.indexOf(peak50);
  const dropIndex = decay.findIndex(
    (v, i) =>
      i > peakIndex &&
      i + 5 <= decay.length &&
      v <= peak50 - 20 &&
      decay.slice(i, i + 5).every((n) => n <= peak50 - 20),
  );
  let peak = 0;
  for (let i = 0; i < length; i++)
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const nominal = 440 * 2 ** ((midi - 69) / 12);
  const preview = Array.from({ length: 96 }, (_, i) => {
    let m = 0;
    for (let n = i * 1000; n < (i + 1) * 1000; n++)
      m = Math.max(m, Math.abs(left[n]), Math.abs(right[n]));
    return Math.round(1000 * m);
  });
  const { band, peaks } = spectrum(left, right, rate, 16384, nominal);
  const { near } = spectrum(left, right, rate, 65536, nominal);
  return {
    frames: length,
    pcm: length * channels * 4,
    rate,
    channels,
    peak: round(db(peak * peak)),
    ...timing,
    stereo,
    endRms: round(
      windows(left.subarray(-4800), right.subarray(-4800), 4800, 4800)[0],
    ),
    regular: regularity(left, right, rate, nominal, timing),
    drop: dropIndex < 0 ? null : round((dropIndex - peakIndex) * 0.05),
    near,
    peaks,
    preview,
    attack: attack.slice(0, 151).map(pixels),
    decay: decay.map(pixels),
    band,
  };
}

// Décalage de B par rapport à A dans ce décodeur. Aucune correction à la lecture.
export function relative(a, b, channel = 0) {
  const x = a.getChannelData(channel),
    y = b.getChannelData(channel);
  const score = (lag, stride) => {
    let xx = 0,
      yy = 0,
      xy = 0;
    for (let i = 0; i < 12000; i += stride) {
      const p = x[i],
        q = y[i + lag] ?? 0;
      xx += p * p;
      yy += q * q;
      xy += p * q;
    }
    return xy / Math.max(1e-15, Math.sqrt(xx * yy));
  };
  let best = -1,
    shift = 0;
  for (let k = -3072; k <= 3072; k++) {
    const s = score(k, 12);
    if (s > best) {
      best = s;
      shift = k;
    }
  }
  return {
    lag: shift,
    ms: round(shift / 48),
    rho: Math.round(score(shift, 1) * 10000) / 10000,
  };
}
