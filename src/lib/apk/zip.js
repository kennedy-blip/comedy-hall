/** Minimal store-only ZIP writer (works in Node + browser). */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u16(view, offset, value) {
  view.setUint16(offset, value, true);
}
function u32(view, offset, value) {
  view.setUint32(offset, value >>> 0, true);
}

const enc = new TextEncoder();

export function makeZip(entries) {
  const prepared = entries.map((e) => {
    const data = typeof e.data === 'string' ? enc.encode(e.data) : e.data;
    const name = enc.encode(e.name);
    return { name, data, crc: crc32(data) };
  });

  let localSize = 0;
  for (const e of prepared) localSize += 30 + e.name.length + e.data.length;
  let centralSize = 0;
  for (const e of prepared) centralSize += 46 + e.name.length;
  const total = localSize + centralSize + 22;
  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  let offset = 0;
  const localOffsets = [];
  const dosTime = (20 << 11) | 0;
  const dosDate = ((2025 - 1980) << 9) | (1 << 5) | 6;

  for (const e of prepared) {
    localOffsets.push(offset);
    u32(view, offset, 0x04034b50);
    u16(view, offset + 4, 20);
    u16(view, offset + 6, 0);
    u16(view, offset + 8, 0);
    u16(view, offset + 10, dosTime);
    u16(view, offset + 12, dosDate);
    u32(view, offset + 14, e.crc);
    u32(view, offset + 18, e.data.length);
    u32(view, offset + 22, e.data.length);
    u16(view, offset + 26, e.name.length);
    u16(view, offset + 28, 0);
    bytes.set(e.name, offset + 30);
    bytes.set(e.data, offset + 30 + e.name.length);
    offset += 30 + e.name.length + e.data.length;
  }

  const centralStart = offset;
  prepared.forEach((e, i) => {
    u32(view, offset, 0x02014b50);
    u16(view, offset + 4, 20);
    u16(view, offset + 6, 20);
    u16(view, offset + 8, 0);
    u16(view, offset + 10, 0);
    u16(view, offset + 12, dosTime);
    u16(view, offset + 14, dosDate);
    u32(view, offset + 16, e.crc);
    u32(view, offset + 20, e.data.length);
    u32(view, offset + 24, e.data.length);
    u16(view, offset + 28, e.name.length);
    u16(view, offset + 30, 0);
    u16(view, offset + 32, 0);
    u16(view, offset + 34, 0);
    u16(view, offset + 36, 0);
    u32(view, offset + 38, 0);
    u32(view, offset + 42, localOffsets[i]);
    bytes.set(e.name, offset + 46);
    offset += 46 + e.name.length;
  });

  u32(view, offset, 0x06054b50);
  u16(view, offset + 4, 0);
  u16(view, offset + 6, 0);
  u16(view, offset + 8, prepared.length);
  u16(view, offset + 10, prepared.length);
  u32(view, offset + 12, offset - centralStart);
  u32(view, offset + 16, centralStart);
  u16(view, offset + 20, 0);

  return bytes;
}
