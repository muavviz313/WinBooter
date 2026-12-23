import type { FileChecksums } from '../types/bootforge';

// Streaming chunked MD5, SHA-1, and SHA-256 hash engine.
// Handles multi-GB ISO images in 2 MB slices without loading the entire file into RAM.

const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB

// ---------- MD5 (RFC 1321) ----------
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = new Uint32Array(64);
for (let i = 0; i < 64; i++) {
  MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
}

class Md5Hasher {
  private a = 0x67452301;
  private b = 0xefcdab89;
  private c = 0x98badcfe;
  private d = 0x10325476;
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalLen = 0;

  update(data: Uint8Array): void {
    let offset = 0;
    this.totalLen += data.length;

    if (this.bufLen > 0) {
      const copy = Math.min(64 - this.bufLen, data.length);
      this.buf.set(data.subarray(0, copy), this.bufLen);
      this.bufLen += copy;
      offset += copy;
      if (this.bufLen === 64) {
        this.processBlock(this.buf, 0);
        this.bufLen = 0;
      }
    }

    while (offset + 64 <= data.length) {
      this.processBlock(data, offset);
      offset += 64;
    }

    if (offset < data.length) {
      this.buf.set(data.subarray(offset), 0);
      this.bufLen = data.length - offset;
    }
  }

  private processBlock(chunk: Uint8Array, offset: number): void {
    const m = new Uint32Array(16);
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      m[i] = chunk[j] | (chunk[j + 1] << 8) | (chunk[j + 2] << 16) | (chunk[j + 3] << 24);
    }

    let A = this.a;
    let B = this.b;
    let C = this.c;
    let D = this.d;

    for (let i = 0; i < 64; i++) {
      let f = 0;
      let g = 0;
      if (i < 16) {
        f = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        f = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        f = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      const temp = D;
      D = C;
      C = B;
      const sum = (A + f + MD5_K[i] + m[g]) | 0;
      const s = MD5_S[i];
      B = (B + ((sum << s) | (sum >>> (32 - s)))) | 0;
      A = temp;
    }

    this.a = (this.a + A) | 0;
    this.b = (this.b + B) | 0;
    this.c = (this.c + C) | 0;
    this.d = (this.d + D) | 0;
  }

  digest(): string {
    const bitLen = this.totalLen * 8;
    const padLen = (this.bufLen < 56 ? 56 : 120) - this.bufLen;
    const pad = new Uint8Array(padLen + 8);
    pad[0] = 0x80;

    const low = bitLen >>> 0;
    const high = Math.floor(bitLen / 0x100000000) >>> 0;
    for (let i = 0; i < 4; i++) {
      pad[padLen + i] = (low >>> (i * 8)) & 0xff;
      pad[padLen + 4 + i] = (high >>> (i * 8)) & 0xff;
    }

    // Feed padding without changing totalLen
    const savedTotal = this.totalLen;
    this.update(pad);
    this.totalLen = savedTotal;

    const out = new Uint8Array(16);
    const words = [this.a, this.b, this.c, this.d];
    for (let i = 0; i < 4; i++) {
      out[i * 4] = words[i] & 0xff;
      out[i * 4 + 1] = (words[i] >>> 8) & 0xff;
      out[i * 4 + 2] = (words[i] >>> 16) & 0xff;
      out[i * 4 + 3] = (words[i] >>> 24) & 0xff;
    }
    return toHex(out);
  }
}

// ---------- SHA-1 (FIPS 180-4) ----------
class Sha1Hasher {
  private h0 = 0x67452301;
  private h1 = 0xefcdab89;
  private h2 = 0x98badcfe;
  private h3 = 0x10325476;
  private h4 = 0xc3d2e1f0;
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalLen = 0;
  private w = new Uint32Array(80);

  update(data: Uint8Array): void {
    let offset = 0;
    this.totalLen += data.length;

    if (this.bufLen > 0) {
      const copy = Math.min(64 - this.bufLen, data.length);
      this.buf.set(data.subarray(0, copy), this.bufLen);
      this.bufLen += copy;
      offset += copy;
      if (this.bufLen === 64) {
        this.processBlock(this.buf, 0);
        this.bufLen = 0;
      }
    }

    while (offset + 64 <= data.length) {
      this.processBlock(data, offset);
      offset += 64;
    }

    if (offset < data.length) {
      this.buf.set(data.subarray(offset), 0);
      this.bufLen = data.length - offset;
    }
  }

  private processBlock(chunk: Uint8Array, offset: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      w[i] = (chunk[j] << 24) | (chunk[j + 1] << 16) | (chunk[j + 2] << 8) | chunk[j + 3];
    }
    for (let i = 16; i < 80; i++) {
      const v = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (v << 1) | (v >>> 31);
    }

    let a = this.h0;
    let b = this.h1;
    let c = this.h2;
    let d = this.h3;
    let e = this.h4;

    for (let i = 0; i < 80; i++) {
      let f = 0;
      let k = 0;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = (b << 30) | (b >>> 2);
      b = a;
      a = temp;
    }

    this.h0 = (this.h0 + a) | 0;
    this.h1 = (this.h1 + b) | 0;
    this.h2 = (this.h2 + c) | 0;
    this.h3 = (this.h3 + d) | 0;
    this.h4 = (this.h4 + e) | 0;
  }

  digest(): string {
    const bitLen = this.totalLen * 8;
    const padLen = (this.bufLen < 56 ? 56 : 120) - this.bufLen;
    const pad = new Uint8Array(padLen + 8);
    pad[0] = 0x80;

    const high = Math.floor(bitLen / 0x100000000) >>> 0;
    const low = bitLen >>> 0;
    for (let i = 0; i < 4; i++) {
      pad[padLen + i] = (high >>> ((3 - i) * 8)) & 0xff;
      pad[padLen + 4 + i] = (low >>> ((3 - i) * 8)) & 0xff;
    }

    const savedTotal = this.totalLen;
    this.update(pad);
    this.totalLen = savedTotal;

    const out = new Uint8Array(20);
    const words = [this.h0, this.h1, this.h2, this.h3, this.h4];
    for (let i = 0; i < 5; i++) {
      out[i * 4] = (words[i] >>> 24) & 0xff;
      out[i * 4 + 1] = (words[i] >>> 16) & 0xff;
      out[i * 4 + 2] = (words[i] >>> 8) & 0xff;
      out[i * 4 + 3] = words[i] & 0xff;
    }
    return toHex(out);
  }
}

// ---------- SHA-256 (FIPS 180-4) ----------
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

class Sha256Hasher {
  private h0 = 0x6a09e667;
  private h1 = 0xbb67ae85;
  private h2 = 0x3c6ef372;
  private h3 = 0xa54ff53a;
  private h4 = 0x510e527f;
  private h5 = 0x9b05688c;
  private h6 = 0x1f83d9ab;
  private h7 = 0x5be0cd19;
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalLen = 0;
  private w = new Uint32Array(64);

  update(data: Uint8Array): void {
    let offset = 0;
    this.totalLen += data.length;

    if (this.bufLen > 0) {
      const copy = Math.min(64 - this.bufLen, data.length);
      this.buf.set(data.subarray(0, copy), this.bufLen);
      this.bufLen += copy;
      offset += copy;
      if (this.bufLen === 64) {
        this.processBlock(this.buf, 0);
        this.bufLen = 0;
      }
    }

    while (offset + 64 <= data.length) {
      this.processBlock(data, offset);
      offset += 64;
    }

    if (offset < data.length) {
      this.buf.set(data.subarray(offset), 0);
      this.bufLen = data.length - offset;
    }
  }

  private processBlock(chunk: Uint8Array, offset: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      w[i] = (chunk[j] << 24) | (chunk[j + 1] << 16) | (chunk[j + 2] << 8) | chunk[j + 3];
    }
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15];
      const y = w[i - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = this.h0;
    let b = this.h1;
    let c = this.h2;
    let d = this.h3;
    let e = this.h4;
    let f = this.h5;
    let g = this.h6;
    let h = this.h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    this.h0 = (this.h0 + a) | 0;
    this.h1 = (this.h1 + b) | 0;
    this.h2 = (this.h2 + c) | 0;
    this.h3 = (this.h3 + d) | 0;
    this.h4 = (this.h4 + e) | 0;
    this.h5 = (this.h5 + f) | 0;
    this.h6 = (this.h6 + g) | 0;
    this.h7 = (this.h7 + h) | 0;
  }

  digest(): string {
    const bitLen = this.totalLen * 8;
    const padLen = (this.bufLen < 56 ? 56 : 120) - this.bufLen;
    const pad = new Uint8Array(padLen + 8);
    pad[0] = 0x80;

    const high = Math.floor(bitLen / 0x100000000) >>> 0;
    const low = bitLen >>> 0;
    for (let i = 0; i < 4; i++) {
      pad[padLen + i] = (high >>> ((3 - i) * 8)) & 0xff;
      pad[padLen + 4 + i] = (low >>> ((3 - i) * 8)) & 0xff;
    }

    const savedTotal = this.totalLen;
    this.update(pad);
    this.totalLen = savedTotal;

    const out = new Uint8Array(32);
    const words = [this.h0, this.h1, this.h2, this.h3, this.h4, this.h5, this.h6, this.h7];
    for (let i = 0; i < 8; i++) {
      out[i * 4] = (words[i] >>> 24) & 0xff;
      out[i * 4 + 1] = (words[i] >>> 16) & 0xff;
      out[i * 4 + 2] = (words[i] >>> 8) & 0xff;
      out[i * 4 + 3] = words[i] & 0xff;
    }
    return toHex(out);
  }
}

function toHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export async function computeFileChecksums(
  file: File,
  onProgress?: (percent: number, processedBytes: number, totalBytes: number) => void,
  signal?: AbortSignal,
): Promise<FileChecksums> {
  const start = performance.now();
  const md5 = new Md5Hasher();
  const sha1 = new Sha1Hasher();
  const sha256 = new Sha256Hasher();

  const total = file.size;
  let offset = 0;

  while (offset < total) {
    if (signal?.aborted) {
      throw new DOMException('Checksum calculation cancelled.', 'AbortError');
    }
    const end = Math.min(offset + CHUNK_SIZE, total);
    const slice = await file.slice(offset, end).arrayBuffer();
    const bytes = new Uint8Array(slice);

    md5.update(bytes);
    sha1.update(bytes);
    sha256.update(bytes);

    offset = end;
    onProgress?.(total === 0 ? 100 : Math.min(100, Math.round((offset / total) * 100)), offset, total);

    // Yield to browser UI thread between chunks so progress bar remains responsive
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  onProgress?.(100, total, total);

  return {
    fileName: file.name,
    sizeBytes: total,
    md5: md5.digest(),
    sha1: sha1.digest(),
    sha256: sha256.digest(),
    computedAt: Date.now(),
    durationMs: Math.max(1, Math.round(performance.now() - start)),
  };
}

export function detectHashAlgorithm(input: string): 'md5' | 'sha1' | 'sha256' | 'unknown' {
  const clean = input.trim().replace(/\s+/g, '');
  if (/^[0-9a-fA-F]{32}$/.test(clean)) return 'md5';
  if (/^[0-9a-fA-F]{40}$/.test(clean)) return 'sha1';
  if (/^[0-9a-fA-F]{64}$/.test(clean)) return 'sha256';
  return 'unknown';
}
