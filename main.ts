// news-image-20261204 entry — Node 22, standard library only.
//
// The program draws the front page itself: a 1024x1024 newspaper poster
// summing up Friday 4 December 2026, rendered with a small raster canvas
// (rectangles, lines, circles, triangles and a 5x7 bitmap font) and encoded
// to PNG with the standard library (node:zlib). Nothing is read from disk
// except this file: no clock, no randomness, no network, so every run
// writes byte-identical output.
//
// The stories are the verified news of 4 December 2026 listed in NEWS.md
// (hero: the Sarov nuclear-centre blast; cards: US jobs, Bitcoin, EU aid
// to Ukraine, Kyiv strikes, Gaza, Netanyahu, the shadow fleet, shipping
// climate talks; ticker: Syria, Lebanon, Hormuz, WEF, Iran, sport/weather).
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;
const BYTE_CAP = 1048576;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const PAPER: RGB = [245, 239, 225];
const CARD: RGB = [255, 253, 242];
const INK: RGB = [26, 26, 26];
const BODY: RGB = [51, 51, 51];
const GREY: RGB = [85, 85, 85];
const RED: RGB = [140, 29, 24];
const NAVY: RGB = [28, 53, 87];
const GOLD: RGB = [154, 116, 0];
const GREEN: RGB = [30, 107, 58];
const LIGHT: RGB = [217, 226, 238];
const CREAM: RGB = [245, 239, 225];
const YELLOW: RGB = [255, 207, 92];
const ORANGE: RGB = [230, 126, 34];

type RGB = [number, number, number];

// ---------------------------------------------------------------------------
// 5x7 bitmap font (uppercase; lowercase is folded to uppercase). Each glyph
// is 7 rows of 5 cells, '#' on and '.' off.
// ---------------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '\u2022': ['.....', '.....', '.##..', '.##..', '.##..', '.....', '.....'],
};

function cleanText(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00b7/g, '-')
    .replace(/\u20ac/g, 'EUR')
    .replace(/\u00d7/g, 'X');
}

// ---------------------------------------------------------------------------
// Raster canvas
// ---------------------------------------------------------------------------

class Canvas {
  readonly data = new Uint8Array(W * H * 3);

  constructor() {
    this.fillRect(0, 0, W, H, PAPER);
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) this.set(xx, yy, c);
    }
  }

  hline(x: number, y: number, w: number, c: RGB): void {
    this.fillRect(x, y, w, 1, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = -r; yy <= r; yy += 1) {
      const half = Math.floor(Math.sqrt(r * r - yy * yy));
      for (let xx = -half; xx <= half; xx += 1) this.set(cx + xx, cy + yy, c);
    }
  }

  ring(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const t = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    }
  }

  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y += 1) {
      const xs: number[] = [];
      const edges: Array<[number, number, number, number]> = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.ceil(Math.min(...xs));
        const hi = Math.floor(Math.max(...xs));
        for (let x = lo; x <= hi; x += 1) this.set(x, y, c);
      }
    }
  }

  text(str: string, x: number, y: number, scale: number, c: RGB): number {
    let cx = x;
    for (const ch of cleanText(str)) {
      const glyph = FONT[ch] ?? FONT['?']!;
      for (let row = 0; row < 7; row += 1) {
        const bits = glyph[row]!;
        for (let col = 0; col < 5; col += 1) {
          if (bits[col] === '#') {
            this.fillRect(cx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
    return cx - x;
  }

  textWidth(str: string, scale: number): number {
    return cleanText(str).length * 6 * scale - scale;
  }

  wrap(str: string, maxChars: number): string[] {
    const words = cleanText(str).split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      if (cur === '') {
        cur = word;
      } else if (cur.length + 1 + word.length <= maxChars) {
        cur += ' ' + word;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }

  block(str: string, x: number, y: number, maxWidth: number, scale: number, c: RGB, leading: number): number {
    const maxChars = Math.max(1, Math.floor((maxWidth + scale) / (6 * scale)));
    const lines = this.wrap(str, maxChars);
    let yy = y;
    for (const line of lines) {
      this.text(line, x, yy, scale, c);
      yy += 7 * scale + leading;
    }
    return yy;
  }
}

// ---------------------------------------------------------------------------
// PNG encoding (stdlib zlib + hand-rolled CRC32; deterministic)
// ---------------------------------------------------------------------------

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePng(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y += 1) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(canvas.data.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from(PNG_MAGIC),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Story icons (52x52, drawn procedurally)
// ---------------------------------------------------------------------------

function drawIcon(cv: Canvas, kind: string, x: number, y: number, bg: RGB): void {
  cv.fillRect(x, y, 52, 52, bg);
  const cx = x + 26;
  const cy = y + 26;
  if (kind === 'blast') {
    for (let a = 0; a < 12; a += 1) {
      const t = (a * Math.PI) / 6;
      cv.line(cx, cy, Math.round(cx + 21 * Math.cos(t)), Math.round(cy + 21 * Math.sin(t)), YELLOW);
    }
    cv.circle(cx, cy, 12, ORANGE);
    cv.circle(cx, cy, 6, CREAM);
  } else if (kind === 'jobs') {
    cv.fillRect(x + 10, y + 30, 8, 14, CREAM);
    cv.fillRect(x + 22, y + 22, 8, 22, CREAM);
    cv.fillRect(x + 34, y + 14, 8, 30, YELLOW);
    cv.line(x + 8, y + 34, x + 44, y + 12, YELLOW);
  } else if (kind === 'coin') {
    cv.circle(cx, cy, 18, CREAM);
    cv.text('B', x + 16, y + 12, 4, NAVY);
  } else if (kind === 'eu') {
    for (let a = 0; a < 12; a += 1) {
      const t = (a * Math.PI) / 6;
      cv.circle(Math.round(cx + 16 * Math.cos(t)), Math.round(cy + 16 * Math.sin(t)), 2, YELLOW);
    }
    cv.circle(cx, cy, 5, YELLOW);
  } else if (kind === 'war') {
    cv.fillRect(x + 8, y + 28, 10, 16, CREAM);
    cv.fillRect(x + 21, y + 20, 10, 24, CREAM);
    cv.fillRect(x + 34, y + 32, 10, 12, CREAM);
    cv.circle(cx, y + 14, 8, ORANGE);
    cv.circle(cx, y + 14, 4, YELLOW);
  } else if (kind === 'gaza') {
    cv.triangle(x + 8, y + 40, cx, y + 14, x + 44, y + 40, CREAM);
    cv.line(cx, y + 14, cx, y + 8, YELLOW);
    cv.fillRect(x + 6, y + 42, 40, 3, YELLOW);
  } else if (kind === 'inquiry') {
    cv.circle(cx, y + 16, 10, CREAM);
    cv.fillRect(x + 12, y + 26, 5, 16, CREAM);
    cv.fillRect(x + 24, y + 26, 5, 16, CREAM);
    cv.fillRect(x + 36, y + 26, 5, 16, CREAM);
    cv.fillRect(x + 10, y + 43, 32, 3, CREAM);
  } else if (kind === 'fleet') {
    cv.fillRect(x + 12, y + 14, 8, 10, CREAM);
    cv.fillRect(x + 22, y + 14, 8, 10, YELLOW);
    cv.fillRect(x + 32, y + 14, 8, 10, CREAM);
    cv.triangle(x + 8, y + 28, x + 44, y + 28, x + 38, y + 42, NAVY);
    cv.triangle(x + 8, y + 28, x + 38, y + 42, x + 14, y + 42, NAVY);
    cv.fillRect(x + 10, y + 28, 32, 3, NAVY);
    cv.line(x + 26, y + 14, x + 26, y + 8, NAVY);
  } else if (kind === 'climate') {
    cv.circle(cx, cy, 17, CREAM);
    cv.ring(cx, cy, 17, GREEN);
    cv.line(x + 12, cy - 8, x + 40, cy + 8, GREEN);
    cv.line(x + 12, cy + 8, x + 40, cy - 8, GREEN);
    cv.circle(x + 42, y + 10, 6, YELLOW);
  }
}

// ---------------------------------------------------------------------------
// The front page
// ---------------------------------------------------------------------------

interface Story {
  tag: string;
  accent: RGB;
  icon: string;
  headline: string;
  body: string;
}

const STORIES: Story[] = [
  {
    tag: 'WASHINGTON',
    accent: NAVY,
    icon: 'jobs',
    headline: 'US JOBS SHRINK; JOBLESS RATE FALLS TO 4.0%',
    body: 'Payrolls fell 6,000 in November. The rate is its lowest since January 2025.',
  },
  {
    tag: 'MARKETS',
    accent: GOLD,
    icon: 'coin',
    headline: 'BITCOIN CRASHES BELOW $48,000',
    body: 'Lowest since February 2024, 60% below its peak. Market value falls under $1 trillion.',
  },
  {
    tag: 'BRUSSELS',
    accent: NAVY,
    icon: 'eu',
    headline: 'EU SENDS KYIV 1.79BN EUROS FOR DRONES, AIR DEFENCE',
    body: 'Ninth defence payment under the 90bn euro loan. SAMP/T and Piorun systems included.',
  },
  {
    tag: 'KYIV',
    accent: RED,
    icon: 'war',
    headline: "RUSSIA POUNDS KYIV FOR A THIRD DAY",
    body: 'At least 10 killed in the capital. Strikes hit power substations, cutting electricity.',
  },
  {
    tag: 'GAZA',
    accent: GREEN,
    icon: 'gaza',
    headline: 'GAZA CAMPS DECLARED DISASTER ZONES',
    body: 'Winter storms flood thousands of tents. Suspected meningitis cases quadruple, the UN says.',
  },
  {
    tag: 'ISRAEL',
    accent: RED,
    icon: 'inquiry',
    headline: 'NETANYAHU ACCEPTS OCT. 7 STATE INQUIRY',
    body: 'A first for the prime minister. PM-elect Eisenkot races to form a government by Sunday.',
  },
  {
    tag: 'PARIS',
    accent: GOLD,
    icon: 'fleet',
    headline: "40 NATIONS TIGHTEN NET ON RUSSIA'S SHADOW FLEET",
    body: 'Allies step up inspections, sanctions and interdictions of tankers moving Russian oil.',
  },
  {
    tag: 'CLIMATE',
    accent: GREEN,
    icon: 'climate',
    headline: 'SHIPPING CARBON PRICE DELAYED TO 2027',
    body: 'IMO talks end with no deal on a carbon price. EU summer weather damage hit 112bn euros.',
  },
];

const TICKER =
  "ALSO TODAY - SYRIA: IDF KILLS 6 GUNMEN NEAR GOLAN - LEBANON: HEZBOLLAH 'FRIDAY OF ANGER' BLOCKS AIRPORT ROAD - " +
  'HORMUZ: IRAN SAYS 3 TANKERS HIT MINES - WEF: LAGARDE CHOSEN AS NEXT CHAIR - IRAN: US BLOCKADE COST $33BN - ' +
  'TIGER WOODS RETURNS AFTER 865 DAYS - CALIFORNIA STORM KILLS 3';

function drawFrontPage(): Canvas {
  const cv = new Canvas();
  const MX = 30; // side margin
  const CW = W - 2 * MX; // 964 content width

  // Masthead
  cv.text('THE WORLD IN ONE DAY', MX, 14, 2, RED);
  const right = 'ONE IMAGE - 16 STORIES';
  cv.text(right, MX + CW - cv.textWidth(right, 2), 14, 2, RED);
  cv.fillRect(MX, 34, CW, 3, INK);

  // Headline date
  const h1 = '4 DECEMBER 2026';
  cv.text(h1, Math.floor((W - cv.textWidth(h1, 6)) / 2), 44, 6, INK);

  // Dateline pill
  const pillText = 'FRIDAY - WORLD NEWS';
  const pillW = cv.textWidth(pillText, 2) + 32;
  const pillX = Math.floor((W - pillW) / 2);
  cv.fillRect(pillX, 94, pillW, 26, NAVY);
  cv.text(pillText, pillX + 16, 99, 2, PAPER);

  // Hero panel
  const heroY = 128;
  const heroH = 156;
  cv.fillRect(MX, heroY, CW, heroH, NAVY);
  const tx = MX + 16;
  cv.text('SAROV, RUSSIA - TOP STORY', tx, heroY + 12, 2, YELLOW);
  const heroHeadEnd = cv.block("BLAST KILLS 5 AT RUSSIA'S SECRET NUCLEAR ARMS LAB", tx, heroY + 32, 600, 3, PAPER, 2);
  cv.block(
    'A powder charge self-detonates at the Sarov weapons centre. Officials say no radiation leaked and there is no threat to the public.',
    tx,
    heroHeadEnd + 4,
    600,
    2,
    LIGHT,
    2,
  );
  // Hero illustration: explosion over the closed city
  const ix = MX + CW - 302 - 16;
  const iy = heroY + 14;
  cv.fillRect(ix, iy, 302, heroH - 28, PAPER);
  cv.fillRect(ix, iy + 96, 302, 32, INK);
  cv.fillRect(ix + 18, iy + 66, 34, 30, GREY);
  cv.fillRect(ix + 62, iy + 52, 26, 44, GREY);
  cv.fillRect(ix + 240, iy + 70, 40, 26, GREY);
  for (let a = 0; a < 12; a += 1) {
    const t = (a * Math.PI) / 6;
    cv.line(ix + 150, iy + 52, Math.round(ix + 150 + 44 * Math.cos(t)), Math.round(iy + 52 + 44 * Math.sin(t)), GOLD);
  }
  cv.circle(ix + 150, iy + 52, 26, ORANGE);
  cv.circle(ix + 150, iy + 52, 14, YELLOW);
  cv.circle(ix + 150, iy + 52, 6, CREAM);
  cv.fillRect(ix + 8, iy + 8, 96, 22, RED);
  cv.text('5 DEAD', ix + 16, iy + 12, 2, PAPER);

  // Story grid: 2 columns x 4 rows
  const gridY = 296;
  const cardW = Math.floor((CW - 13) / 2);
  const cardH = 140;
  const gap = 8;
  STORIES.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = MX + col * (cardW + 13);
    const y = gridY + row * (cardH + gap);
    cv.fillRect(x, y, cardW, cardH, CARD);
    cv.fillRect(x, y, cardW, 7, s.accent);
    cv.fillRect(x, y, cardW, 2, INK);
    cv.fillRect(x, y + cardH - 2, cardW, 2, INK);
    cv.fillRect(x, y, 2, cardH, INK);
    cv.fillRect(x + cardW - 2, y, 2, cardH, INK);
    drawIcon(cv, s.icon, x + 12, y + 18, s.accent);
    const cx0 = x + 76;
    cv.text(s.tag, cx0, y + 16, 2, s.accent);
    const headEnd = cv.block(s.headline, cx0, y + 36, cardW - 88, 2, INK, 2);
    cv.block(s.body, cx0, headEnd + 2, cardW - 88, 2, BODY, 2);
  });

  // Ticker
  const tickY = gridY + 4 * cardH + 3 * gap + 8;
  const tickH = 80;
  cv.fillRect(MX, tickY, CW, tickH, CARD);
  cv.fillRect(MX, tickY, CW, 2, INK);
  cv.fillRect(MX, tickY + tickH - 2, CW, 2, INK);
  cv.fillRect(MX, tickY, 2, tickH, INK);
  cv.fillRect(MX + CW - 2, tickY, 2, tickH, INK);
  cv.block(TICKER, MX + 12, tickY + 8, CW - 24, 2, BODY, 2);

  // Footer
  const footY = tickY + tickH + 10;
  cv.fillRect(MX, footY, CW, 3, INK);
  cv.text('SOURCES: REUTERS, AP, BLS, EU COMMISSION, UN, GUARDIAN', MX, footY + 9, 2, GREY);
  const fRight = 'FRIDAY 4 DECEMBER 2026';
  cv.text(fRight, MX + CW - cv.textWidth(fRight, 2), footY + 9, 2, INK);

  return cv;
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function digestHex(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function run(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const png = encodePng(drawFrontPage());
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, 'entry.png');
  writeFileSync(target, png);

  const written = readFileSync(target);
  const faults: string[] = [];
  if (written.length > BYTE_CAP) {
    faults.push(`entry.png is ${written.length} bytes, above the ${BYTE_CAP} byte limit`);
  }
  if (written.length < 24 || !PNG_MAGIC.every((v, i) => written[i] === v)) {
    faults.push('entry.png does not parse as a PNG');
  } else {
    const w = written.readUInt32BE(16);
    const h = written.readUInt32BE(20);
    if (w !== W || h !== H) faults.push(`entry.png is ${w}x${h}, expected ${W}x${H}`);
  }
  if (!written.includes(Buffer.from('IEND', 'ascii'))) {
    faults.push('entry.png has no IEND chunk, so the image data is incomplete');
  }
  if (faults.length > 0) {
    for (const fault of faults) console.error(`main.ts: gate fault: ${fault}`);
    throw new Error(`entry.png failed ${faults.length} gate check(s); see above`);
  }
  console.error(`main.ts: wrote ${written.length} byte entry.png (${W}x${H}), sha256 ${digestHex(written)}`);
}

run();
