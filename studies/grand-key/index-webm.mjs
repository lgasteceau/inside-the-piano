import assert from "node:assert/strict";

// Chrome MediaRecorder emits a sequential WebM with no duration or seek
// table. This deliberately handles its VP9/Opus stream only. Keep the two
// tracks, timestamps and compressed frames byte-for-byte, recording each
// keyframe’s cluster position for click-to-seek in the local review.
// https://www.matroska.org/technical/elements.html
// https://www.webmproject.org/docs/container/
function vint(bytes, at, id = false) {
  const first = bytes[at];
  assert(first > 0, "Invalid WebM integer");
  const n = Math.clz32(first) - 23;
  let value = id ? first : first & (255 >> n);
  let unknown = !id && value === 255 >> n;
  for (let i = 1; i < n; i++) {
    const next = bytes[at + i];
    unknown = unknown && next === 255;
    value = 256 * value + next;
  }
  if (unknown) value = Infinity;
  assert(!Number.isFinite(value) || Number.isSafeInteger(value));
  return { value, n };
}
function read(bytes, at) {
  const id = vint(bytes, at, true),
    size = vint(bytes, at + id.n);
  const offset = at + id.n + size.n;
  const end = Number.isFinite(size.value) ? offset + size.value : bytes.length;
  assert(end <= bytes.length && offset > at);
  return {
    id: id.value,
    at,
    offset,
    end,
    unknown: !Number.isFinite(size.value),
    payload: bytes.subarray(offset, end),
    raw: bytes.subarray(at, end),
  };
}
function children(data) {
  const rows = [];
  for (let i = 0; i < data.length; ) {
    const row = read(data, i);
    rows.push(row);
    i = row.end;
  }
  return rows;
}
function unsigned(value, n = 4) {
  const b = Buffer.alloc(n);
  b.writeUIntBE(value, 0, n);
  return b;
}
function idBytes(id) {
  return unsigned(id, Math.ceil(Math.log2(id + 1) / 8));
}
function element(id, ...data) {
  const payload = Buffer.concat(data);
  let n = 1;
  while (payload.length >= 2 ** (7 * n) - 1) n++;
  return Buffer.concat([
    idBytes(id),
    unsigned(payload.length + 2 ** (7 * n), n),
    payload,
  ]);
}
function numeric(row) {
  return row.payload.readUIntBE(0, row.payload.length);
}
const info = 0x1549a966,
  tracks = 0x1654ae6b,
  cluster = 0x1f43b675,
  cues = 0x1c53bb6b;
export function indexWebM(data) {
  const ebml = read(data, 0),
    segment = read(data, ebml.end);
  assert.equal(ebml.id, 0x1a45dfa3);
  assert.equal(segment.id, 0x18538067);
  assert.equal(segment.end, data.length);
  const b = segment.payload,
    blocks = [],
    points = [],
    trees = [];
  let clock, streams, video, audio;
  let lastAudio = 0,
    lastVideo = 0,
    aFrames = 0,
    vFrames = 0,
    clusterStart = 0;
  const videoTimes = [];
  for (let pos = 0; pos < b.length; ) {
    const item = read(b, pos);
    pos = item.end;
    if (item.id === info) {
      clock = children(item.payload);
      assert.equal(
        numeric(clock.find((c) => c.id === 0x2ad7b1)),
        1e6,
        "Expected milliseconds",
      );
      continue;
    }
    if (item.id === tracks) {
      streams = item.raw;
      for (const track of children(item.payload).filter((t) => t.id === 0xae)) {
        const fields = children(track.payload);
        const codec = fields.find((f) => f.id === 0x86).payload.toString();
        const index = numeric(fields.find((f) => f.id === 0xd7));
        if (codec === "V_VP9") video = index;
        else if (codec === "A_OPUS") audio = index;
        else throw Error(`Unexpected WebM track ${codec}`);
      }
      continue;
    }
    if ([0x114d9b74, cues, 0xec].includes(item.id)) continue;
    assert.equal(
      item.id,
      cluster,
      `Unexpected top level element ${item.id.toString(16)}`,
    );
    let end = item.offset,
      stamp;
    while (end < item.end) {
      const row = read(b, end);
      if (item.unknown && [cluster, cues].includes(row.id)) break;
      if (row.id === 0xe7) stamp = numeric(row);
      if (row.id === 0xa3) {
        const id = vint(row.payload, 0);
        const time = stamp + row.payload.readInt16BE(id.n);
        assert.ok(time >= 0);
        if (id.value === video) {
          ++vFrames;
          lastVideo = time;
          videoTimes.push(time);
          if (row.payload[id.n + 2] & 128)
            points.push({ time, start: clusterStart });
        } else if (id.value === audio) {
          ++aFrames;
          lastAudio = time;
        } else throw Error("Unexpected stream");
        blocks.push(row.raw);
      } else if (row.id !== 0xe7)
        throw Error(`Unknown block ${row.id.toString(16)}`);
      end = row.end;
    }
    pos = end;
    const result = element(cluster, b.subarray(item.offset, end));
    trees.push(result);
    clusterStart += result.length;
  }
  assert(
    clock && streams && video && audio && points.length && aFrames && vFrames,
  );
  const duration = Math.max(lastAudio + 60, lastVideo + 1000 / 60);
  const time = Buffer.alloc(8);
  time.writeDoubleBE(duration);
  const timing = element(
    info,
    ...clock.filter((r) => r.id !== 0x4489).map((r) => r.raw),
    element(0x4489, time),
  );
  const seek = (id, at) =>
    element(
      0x4dbb,
      element(0x53ab, idBytes(id)),
      element(0x53ac, unsigned(at)),
    );
  const head = (base) =>
    element(
      0x114d9b74,
      seek(info, base),
      seek(tracks, base + timing.length),
      seek(cues, base + timing.length + streams.length),
    );
  const header = head(head(0).length);
  const index = (base) =>
    element(
      cues,
      ...points.map(({ time, start }) =>
        element(
          0xbb,
          element(0xb3, unsigned(time)),
          element(
            0xb7,
            element(0xf7, unsigned(video, 1)),
            element(0xf1, unsigned(base + start)),
          ),
        ),
      ),
    );
  const table = index(
    header.length + timing.length + streams.length + index(0).length,
  );
  const output = Buffer.concat([
    ebml.raw,
    element(segment.id, header, timing, streams, table, ...trees),
  ]);
  const rebuilt = children(read(output, ebml.end).payload);
  const check = rebuilt
    .filter((s) => s.id === cluster)
    .flatMap((s) => children(s.payload).filter((r) => r.id === 0xa3));
  assert.equal(check.length, blocks.length);
  assert.ok(check.every((r, i) => r.raw.equals(blocks[i])));
  return {
    output,
    summary: {
      duration,
      vFrames,
      aFrames,
      lastVideo,
      lastAudio,
      clusters: trees.length,
      cues: points.length,
      videoTimes,
    },
  };
}
