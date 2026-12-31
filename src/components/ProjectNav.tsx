'use client';

import { useEffect, useRef } from 'react';
import type { ProjectCategory } from '@/config/projectCategories';

interface Props {
  /** Fired when a button is pinned (category) or unpinned (null). */
  onSelect: (category: ProjectCategory | null) => void;
}

// index → category. Left button (0) is the golden desert = hackathon;
// right button (1) is the Miami sunset = personal. Matches the reference art.
const INDEX_TO_CATEGORY: ProjectCategory[] = ['hackathon', 'personal'];

/**
 * The decorative star divider + the two animated landscape buttons, ported
 * verbatim from phage-landscapes.html. The only deviations from the reference:
 *   • the opaque sky/star background is dropped so the site's real starfield
 *     shows through (the canvas is cleared transparent each frame instead);
 *   • button clicks notify React so the matching project collection can reveal;
 *   • the rAF loop is paused while the canvas is scrolled offscreen.
 * The pixel art, animation timing, palettes, and interaction are unchanged.
 */
export default function ProjectNav({ onSelect }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Keep the latest callback without re-running the (heavy) setup effect.
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const buttons = [...stage.querySelectorAll('button')] as HTMLButtonElement[];

    const narrow = matchMedia('(max-width:820px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let W: number, H: number, coords: number[][], ratio: number;
    const start = performance.now();
    let last = 0;
    const PI = Math.PI;
    const { sin, floor, round, abs } = Math;
    const clamp = (x: number) => Math.min(1, Math.max(0, x));
    const ease = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
    const rand = (i: number) => {
      const v = sin(i * 384.56 + 23.31) * 52417;
      return v - floor(v);
    };

    function layout() {
      W = narrow.matches ? 620 : 1280;
      H = narrow.matches ? 600 : 440;
      coords = narrow.matches ? [[46, 136], [46, 352]] : [[96, 160], [656, 160]];
      ratio = Math.min(2, Math.max(1, devicePixelRatio * canvas!.clientWidth / W));
      canvas!.width = round(W * ratio);
      canvas!.height = round(H * ratio);
      g!.setTransform(canvas!.width / W, 0, 0, canvas!.height / H, 0, 0);
    }
    function box(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
      g!.fillStyle = color;
      g!.fillRect(x, y, w, h);
    }
    function glow(x: number, y: number, r: number, c: string, k = 1) {
      const grad = g!.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, c);
      grad.addColorStop(1, 'transparent');
      g!.save();
      g!.globalAlpha *= clamp(k);
      box(x - r, y - r, r * 2, r * 2, grad);
      g!.restore();
    }
    function stroke(points: number[][], color: string | CanvasGradient, w = 1) {
      g!.beginPath();
      points.forEach(([x, y], i) => (i ? g!.lineTo(x, y) : g!.moveTo(x, y)));
      g!.lineWidth = w;
      g!.strokeStyle = color;
      g!.stroke();
    }
    function star(x: number, y: number, s: number, c: string) {
      g!.save();
      g!.translate(round(x), round(y));
      g!.scale(s, s);
      box(-1, -7, 2, 14, c);
      box(-7, -1, 14, 2, c);
      box(-2, -4, 4, 8, c);
      box(-4, -2, 8, 4, c);
      box(-3, -3, 6, 6, c);
      g!.restore();
    }
    // The reference's opaque sky is replaced by a transparent clear so the
    // site's own starfield remains the backdrop (no second starfield).
    function sky() {
      g!.clearRect(0, 0, W, H);
    }
    function divider(t: number, l: number, r: number) {
      const x = W / 2,
        y = narrow.matches ? 76 : 90;
      for (const side of [-1, 1]) {
        const length = W / 2 - (narrow.matches ? 22 : 42),
          h = side < 0 ? l : r;
        const grad = g!.createLinearGradient(x + side * 48, 0, x + side * length, 0);
        grad.addColorStop(0, '#fff2db');
        grad.addColorStop(0.54, '#a39380');
        grad.addColorStop(1, '#76644e00');
        stroke([[x + side * 45, y + 0.5], [x + side * length, y + 0.5]], grad);
        const col = side < 0 ? '#ffc879' : '#88e4ed';
        if (h > 0) {
          const d = 45 + (length - 55) * ((t * 0.63) % 1),
            xx = x + side * d;
          g!.globalAlpha = h * sin(PI * ((t * 0.63) % 1));
          const grad2 = g!.createLinearGradient(xx, 0, xx - side * 110, 0);
          grad2.addColorStop(0, col);
          grad2.addColorStop(1, 'transparent');
          stroke([[xx, y + 0.5], [xx - side * Math.min(110, d - 45), y + 0.5]], grad2, 2);
          glow(xx, y, 14, col, 0.35);
          star(xx, y, 0.64, col);
          g!.globalAlpha = 1;
        }
        star(x + side * 32, y, 0.69, h > 0.6 ? col : '#efd7ad');
      }
      // Centre star: fixed size, but the surrounding glow keeps pulsing in
      // brightness (its alpha still oscillates).
      glow(x, y, 34, '#ffb659', 0.22 + 0.06 * sin(2.6 * t));
      star(x, y, 2.12, '#ffdfa4');
      star(x, y, 1.45, '#fff6dc');
    }

    // Each landscape is drawn at 264 x 84 and scaled without smoothing.
    const art = document.createElement('canvas');
    art.width = 264;
    art.height = 84;
    const p = art.getContext('2d')!;
    function pix(x: number, y: number, w: number, h: number, c: string | CanvasGradient) {
      p.fillStyle = c;
      p.fillRect(round(x), round(y), round(w), round(h));
    }
    function wash(y: number, h: number, stops: [number, string][]) {
      const fill = p.createLinearGradient(0, y, 0, y + h);
      stops.forEach(([v, c]) => fill.addColorStop(v, c));
      pix(0, y, 264, h, fill);
    }
    function haze(x: number, y: number, w: number, h: number, color: string) {
      p.save();
      p.translate(x, y);
      p.scale(w, h);
      const grad = p.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'transparent');
      p.fillStyle = grad;
      p.fillRect(-1, -1, 2, 2);
      p.restore();
    }
    function night(t: number, i: number) {
      for (let j = 0; j < 95; j++) {
        const x = floor(rand(j + 900 * i) * 264),
          y = floor(rand(j + 770) * 43);
        if (y > 9 && y < 26 && x > 53 && x < 211) continue;
        p.globalAlpha = 0.2 + rand(j + 1) * 0.42 + 0.15 * sin(t * 2 + j);
        if (j % 16 === 0) {
          pix(x - 1, y, 3, 1, '#fff3d7');
          pix(x, y - 1, 1, 3, '#fff3d7');
        }
        pix(x, y, 1, 1, i ? '#d4faff' : '#fff2cd');
      }
      p.globalAlpha = 1;
    }
    // Several asymmetric ridges, with a bright windward face and a darker slip face.
    const ridges: [number, number, number, number, number, string[]][] = [
      [52, 8, 78, 16, 4, ['#ffb35e', '#cf6a30', '#ac4825', '#863221', '#632321']],
      [59, 10, 105, 83, 8, ['#ffc46b', '#dd7b32', '#aa441d', '#72211b', '#481622']],
      [70, 14, 146, 157, 14, ['#ffda79', '#f39a39', '#c5561d', '#762216', '#40151c']],
      [82, 17, 165, 65, 24, ['#ffbd53', '#cb631f', '#943519', '#4e191b', '#260e1a']],
      [95, 17, 187, 170, 32, ['#f89133', '#97341a', '#601c13', '#351219', '#190d17']],
    ];
    function crest(x: number, j: number, t: number): [number, boolean, number] {
      const [base, amp, span, offset, speed] = ridges[j];
      const u = (x - offset - t * speed + 3.3 * sin(x * 0.032 - t * 0.89 + j * 2)) / span;
      const f = u - floor(u);
      const b = 0.64 + 0.08 * sin(0.044 * x + j - 0.93 * t);
      const q = f < b ? f / b : (1 - f) / (1 - b);
      const y =
        base -
        amp * (q * q * (2.28 - 1.28 * q)) +
        2.8 * sin(x * 0.047 + j * 8 - t * 0.69) +
        1.4 * sin(x * 0.088 + 2 * j - t * 1.3);
      return [round(y), f < b, q];
    }
    function desert(t: number, k: number, d: number) {
      wash(0, 84, [
        [0, '#0b0a18'],
        [0.29, '#241426'],
        [0.48, '#86382c'],
        [0.62, '#fc922e'],
        [1, '#af492c'],
      ]);
      haze(39, 48, 116, 30, '#ffb53d9c');
      night(t, 0);
      // A sliver of moon, cut against the sky rather than outlined.
      haze(33, 20, 21, 21, '#ffc56e3d');
      for (let y = -7; y <= 7; y++)
        for (let x = -7; x <= 7; x++)
          if (x * x + y * y <= 49 && (x - 3) ** 2 + (y + 3) ** 2 > 43) pix(33 + x, 20 + y, 1, 1, '#ffe7a1');
      for (let n = 0; n < 24; n++) {
        p.globalAlpha = 0.15 + rand(n) * 0.28;
        pix((rand(77 + n) * 284 + 3 * d) % 284 - 20, 32 + rand(102 + n) * 13, rand(n + 140) * 14 + 3, 1, '#ffa04b');
      }
      p.globalAlpha = 1;
      // Distant sandstone spires and receding mesas.
      for (let x = 0; x < 264; x++) {
        let h = 45 + 1.3 * sin(x * 0.17) + 1.2 * sin(x * 0.41) + rand(x) * 1.55;
        for (const [a, b, c] of [[209, 6, 9], [221, 2, 6], [196, 2, 4], [69, 4, 5], [43, 1, 3]]) {
          const dx = abs(x - a) - b;
          if (dx < 0) h = Math.min(h, 44 - c + floor(rand(x) * 1.2));
          else if (dx < 8) h -= Math.min(4, (8 - dx) * 0.6);
        }
        pix(x, h, 1, 23, '#994326');
        if (x % 4 === 0) pix(x, h, 1, 2, '#b05028');
      }
      const phase = d + t * 0.034;
      ridges.forEach(([, amp], j) => {
        for (let x = 0; x < 264; x++) {
          const [y, lit, q] = crest(x, j, phase);
          if (y >= 84) continue;
          const pal = ridges[j][5];
          const depth = round(2 + amp * q * 0.54);
          pix(x, y, 1, 84 - y, pal[4]);
          if (lit) {
            pix(x, y, 1, depth + 3, pal[3]);
            pix(x, y, 1, depth, pal[2]);
            pix(x, y, 1, 1 + depth * 0.38, pal[1]);
            pix(x, y, 1, 1, pal[0]);
            if (rand(x + j * 36) > 0.5) pix(x, y + depth + rand(x + 12) * 4, 1, 1, pal[2]);
            if (q > 0.6 && rand(5 * x) > 0.5) pix(x, y + 2, 1, 1, pal[0]);
          } else {
            // A curving edge trails from each ridge, tapering down into the shadow.
            const edge = round(1 + (1 - q) * 3);
            pix(x, y, 1, edge, pal[3]);
            pix(x, y, 1, 1, pal[2]);
            if (q > 0.84) pix(x, y, 1, 1, pal[0]);
            if (q > 0.55) {
              const slope = 1 - Math.sqrt((1 - q) / 0.45);
              pix(x, y, 1, round((depth + 3) * slope), pal[3]);
              pix(x, y, 1, round(depth * slope), pal[2]);
              pix(x, y, 1, round((1 + depth * 0.38) * slope), pal[1]);
              if (q > 0.93) pix(x, y, 1, 1, pal[0]);
            }
          }
        }
      });
      // Wind peels grains off the crests. Particle height fades before the type.
      if (k > 0)
        for (let m = 0; m < 200; m++) {
          const u = (rand(m + 209) + d * (0.6 + rand(m + 11) * 0.74)) % 1,
            j = 1 + (m % 3);
          const x0 = rand(m * 3 + 220) * 316 - 52,
            x = x0 + u * (27 + rand(m) * 48);
          const y = crest(x0, j, phase - u * 0.55)[0] - (3 + rand(33 + m) * 17) * sin(u * 2.75) - 1;
          p.globalAlpha = k * sin(PI * u) * (0.25 + 0.72 * rand(m + 9));
          pix(x, y, m % 9 ? 1 : 3, 1, m % 3 ? '#ffd163' : '#ffebac');
        }
      p.globalAlpha = 1;
    }
    function palm(x: number, y: number, h: number, tilt: number, t: number) {
      const color = '#0b071c',
        lean = tilt * h;
      for (let j = 0; j < h; j++) {
        const u = j / h,
          xx = x + lean * u * (1.54 - 0.54 * u),
          w = Math.max(1, round(h * (0.087 - 0.056 * u)));
        pix(xx - w / 2, y - j, w, 1, color);
      }
      const cx = x + lean,
        cy = y - h;
      for (const dir of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const span = h * [0.42, 0.54, 0.37, 0.16][j] * (dir < 0 ? 0.9 : 1),
            rise = h * [0.29, 0.16, 0.08, 0.39][j];
          const end = h * [-0.12, 0.07, 0.29, -0.25][j] + dir * 1.4;
          for (let a = 0; a <= 1; a += 0.024) {
            const ax = cx + dir * a * span,
              ay = cy + end * a * a - sin(PI * a) * rise * 0.75 + sin(a * 3 + t + dir) * a * 0.8;
            const b = (1 - a) * 1.7 + sin(a * PI) * h * 0.08;
            pix(ax, ay, 1, 1 + floor(b), color);
            if (floor(a * span) % 3 === 1) pix(ax, ay + floor(b), 1, round(sin(a * PI) * h * 0.075), color);
          }
        }
    }
    function miami(t: number, k: number, d: number) {
      wash(0, 84, [
        [0, '#0a0926'],
        [0.26, '#251048'],
        [0.44, '#792081'],
        [0.61, '#fb449e'],
        [0.675, '#ff9956'],
        [0.7, '#661859'],
        [1, '#10092a'],
      ]);
      haze(132, 56, 86, 32, '#ff448cbb');
      night(t, 1);
      for (let j = 0; j < 23; j++) {
        p.globalAlpha = 0.15 + rand(j) * 0.38;
        pix((rand(j + 212) * 288 + 1.4 * d) % 288 - 22, 31 + rand(j + 69) * 21, 3 + rand(j + 22) * 21, 1, '#fe67b6');
      }
      p.globalAlpha = 1;
      // Striped sun and haze over Biscayne Bay.
      haze(132, 47, 32, 25, '#ff704899');
      for (let j = -15; j <= 10; j++) {
        if ([-4, 0, 4, 5, 9, 10].includes(j)) continue;
        const dx = floor(Math.sqrt(15.4 ** 2 - j * j));
        pix(132 - dx, 47 + j, 2 * dx + 1, 1, j < -7 ? '#ffe28b' : j < 0 ? '#ffb259' : j < 5 ? '#ff7958' : '#ff4977');
      }
      // Skyline and hotel lights.
      for (let layer = 0; layer < 2; layer++)
        for (const side of [-1, 1]) {
          for (let a = layer ? 36 : 17; a < 140; ) {
            const n = layer * 209 + side * a,
              w = floor(3 + rand(n) * 6);
            const h = floor(3 + rand(n + 4) * Math.min(20, a * 0.24)) + (layer ? 0 : 2);
            const x = 132 + side * a - (side < 0 ? w : 0),
              c = layer ? '#130d35' : '#461858';
            pix(x, 57 - h, w, h, c);
            if (h > 11) {
              pix(x + 1, 55 - h, w - 2, 2, c);
              pix(x + 2, 52 - h, 1, 4, c);
              pix(x + 2, 52 - h, 1, 1, '#ff84ab');
            }
            if (layer) {
              if (a % 2) pix(x, 57 - h, 1, h, '#392163');
              for (let j = 2; j < h; j += 3)
                for (let m = 1; m < w - 1; m += 2)
                  if (rand(x * m + j) > 0.6) pix(x + m, 57 - h + j, 1, 1, m > 2 ? '#ff69ca' : '#7fdfff');
            }
            a += w + (a % 3 == 0 ? 1 : 0);
          }
        }
      wash(57, 27, [
        [0, '#d948a2'],
        [0.1, '#562171'],
        [0.58, '#17103b'],
        [1, '#070825'],
      ]);
      for (let n = 0; n < 193; n++) {
        const u = rand(32 + n);
        p.globalAlpha = (1 - u) * 0.7;
        pix(rand(920 + n) * 264, 58 + u * 26, rand(n + 27) * 8 + 1, 1, n % 3 ? '#ed46cb' : '#43e4ff');
      }
      p.globalAlpha = 1;
      // Perspective is based on inverse distance. Road paint and reflectors
      // share the same distance clock so that they accelerate together.
      const mid = 132;
      for (let row = 0; row < 28; row++) {
        const y = 57 + row,
          a = row / 27,
          r = round(5 + 83 * a),
          z = 1 / (a + 0.055);
        const phase = (z * 0.85 + 1.72 * d) % 1;
        pix(mid - r, y, r * 2 + 1, 1, row < 3 ? '#632354' : row < 8 ? '#321642' : '#16102f');
        const w = round(r * 0.63);
        pix(mid - w, y, 2 * w + 1, 1, '#080b24');
        for (const sign of [-1, 1]) {
          const xx = mid + r * sign;
          pix(xx - round(a * 3), y, round(1 + a * 6), 1, phase < 0.52 ? '#b336a6' : '#522279');
          pix(xx - round(a), y, 1 + round(2 * a), 1, '#69f5ff');
          pix(mid + sign * round(0.85 * r), y, 1 + round(a), 1, '#ff52ad');
          if (row >= 3 && phase < 0.46) pix(mid + sign * round(0.3 * r) - round(1.7 * a), y, 1 + round(a * 3.5), 1, '#ffdfde');
        }
      }
      for (const dir of [-1, 1]) {
        // Palm silhouettes frame the skyline, with smaller ones on the causeway.
        palm(132 + dir * 69, 63, 22, -dir * 0.18, t * 0.66);
        palm(132 + dir * 92, 68, 29, dir * 0.11, t * 0.6);
        palm(132 + dir * 119, 72, 48, -dir * 0.22, t * 0.8);
        palm(132 + dir * 133, 75, 36, -dir * 0.06, t * 0.95);
        for (let j = 0; j < 5; j++) {
          const z = j + 1 - ((d * 1.72) % 1),
            a = 0.85 / z - 0.055;
          if (a > 1.35) continue;
          const x = round(mid + dir * (6 + 92 * a)),
            y = 57 + round(a * 27);
          const h = round(1 + a * 7);
          pix(x - 1, y - h, 2, h, '#160d29');
          pix(x - 1, y - h, round(1 + 3 * a), 1 + round(a), '#7cfaff');
        }
      }
    }

    // Each row of a glyph is a five-bit mask. Ascenders begin on row zero.
    const glyphs: Record<string, number[]> = {
      a: [0, 0, 14, 17, 1, 15, 17, 17, 15],
      b: [16, 16, 22, 25, 17, 17, 17, 25, 22],
      c: [0, 0, 15, 16, 16, 16, 16, 16, 15],
      e: [0, 0, 14, 17, 17, 31, 16, 16, 15],
      h: [16, 16, 22, 25, 17, 17, 17, 17, 17],
      i: [4, 0, 12, 4, 4, 4, 4, 4, 14],
      j: [2, 0, 6, 2, 2, 2, 2, 2, 2, 18, 12],
      k: [16, 16, 17, 18, 20, 24, 20, 18, 17],
      l: [12, 4, 4, 4, 4, 4, 4, 4, 3],
      n: [0, 0, 22, 25, 17, 17, 17, 17, 17],
      o: [0, 0, 14, 17, 17, 17, 17, 17, 14],
      p: [0, 0, 22, 25, 17, 17, 17, 25, 22, 16, 16],
      r: [0, 0, 22, 25, 17, 16, 16, 16, 16],
      s: [0, 0, 15, 16, 16, 14, 1, 1, 30],
      t: [0, 8, 31, 8, 8, 8, 8, 8, 7],
    };
    function label(text: string, x: number, y: number) {
      for (const ch of text) {
        if (ch === ' ') {
          x += 12;
          continue;
        }
        glyphs[ch].forEach((mask, row) => {
          for (let bit = 0; bit < 5; bit++) if (mask & (16 >> bit)) box(x + bit * 2.45, y + row * 2.45, 2.78, 2.78, '#fff9ed');
        });
        x += 16.75;
      }
    }
    function panel(i: number, t: number, k: number, d: number) {
      const [x, y] = coords[i],
        col = i ? '#ff8dd6' : '#ffcc7c';
      g!.save();
      g!.translate(x, y - round(4 * k));
      g!.beginPath();
      g!.roundRect(0, 0, 528, 168, 12);
      g!.shadowColor = i ? '#bd258c99' : '#f98d2c77';
      g!.shadowBlur = k * 22;
      g!.fillStyle = '#11101a';
      g!.fill();
      g!.shadowBlur = 0;
      g!.save();
      g!.clip();
      if (i) miami(t, k, d);
      else desert(t, k, d);
      g!.imageSmoothingEnabled = false;
      g!.drawImage(art, 0, 0, 528, 168);
      box(0, 0, 528, 168, 'rgba(4,3,9,' + 0.16 * (1 - k) + ')');
      const text = i ? 'personal projects' : 'hackathon projects';
      label(text, i ? 126 : 118, 27);
      g!.restore();
      g!.beginPath();
      g!.roundRect(0.5, 0.5, 527, 167, 12);
      g!.strokeStyle = i ? '#895487' : '#a9713b';
      g!.lineWidth = 1;
      g!.stroke();
      if (k) {
        g!.globalAlpha = k;
        g!.strokeStyle = col;
        g!.stroke();
      }
      g!.restore();
    }
    const states = buttons.map(() => ({ from: 0, at: -10, on: false, distance: 0, previous: 0 }));
    function amount(s: (typeof states)[number], t: number) {
      return s.from + ((s.on ? 1 : 0) - s.from) * ease((t - s.at) / 0.44);
    }
    function active(i: number, on: boolean, t: number) {
      const s = states[i];
      if (s.on === on) return;
      s.from = amount(s, t);
      s.at = t;
      s.on = on;
    }
    function render(t: number) {
      const vals = states.map((s) => (reduced.matches ? +s.on : amount(s, t)));
      if (reduced.matches) t = 0;
      sky();
      divider(t, vals[0], vals[1]);
      states.forEach((s, i) => {
        if (!reduced.matches) s.distance += Math.min(0.1, Math.max(0, t - s.previous)) * vals[i];
        s.previous = t;
        panel(i, t, vals[i], s.distance);
      });
    }
    const now = () => (performance.now() - start) / 1000;
    let hover = -1,
      focused = -1,
      pin = -1;
    function update() {
      const which = hover >= 0 ? hover : focused >= 0 ? focused : pin;
      buttons.forEach((b, i) => {
        active(i, which === i, now());
        b.setAttribute('aria-pressed', String(pin === i));
      });
      render(now());
    }

    // ── rAF loop, paused while offscreen or under reduced-motion ──
    let rafId: number | null = null;
    let onscreen = true;
    function frame(ms: number) {
      rafId = requestAnimationFrame(frame);
      if (ms - last > 1000 / 40) {
        render(now());
        last = ms;
      }
    }
    function startLoop() {
      if (rafId == null && onscreen && !reduced.matches) rafId = requestAnimationFrame(frame);
    }
    function stopLoop() {
      if (rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    const onPointerEnter = (i: number) => (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        hover = i;
        update();
      }
    };
    const onPointerLeave = () => {
      hover = -1;
      update();
    };
    const onFocus = (b: HTMLButtonElement, i: number) => () => {
      if (b.matches(':focus-visible')) {
        focused = i;
        update();
      }
    };
    const onBlur = () => {
      focused = -1;
      update();
    };
    const onClick = (i: number) => () => {
      pin = pin === i ? -1 : i;
      update();
      onSelectRef.current(pin === i ? INDEX_TO_CATEGORY[i] : null);
    };
    const enterHandlers: Array<(e: PointerEvent) => void> = [];
    const focusHandlers: Array<() => void> = [];
    const clickHandlers: Array<() => void> = [];
    buttons.forEach((b, i) => {
      const en = onPointerEnter(i);
      const fo = onFocus(b, i);
      const cl = onClick(i);
      enterHandlers.push(en);
      focusHandlers.push(fo);
      clickHandlers.push(cl);
      b.addEventListener('pointerenter', en);
      b.addEventListener('pointerleave', onPointerLeave);
      b.addEventListener('focus', fo);
      b.addEventListener('blur', onBlur);
      b.addEventListener('click', cl);
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pin !== -1) onSelectRef.current(null);
        pin = focused = hover = -1;
        update();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    const onResize = () => {
      layout();
      update();
    };
    window.addEventListener('resize', onResize);
    const onMedia = () => {
      layout();
      stopLoop();
      startLoop();
      update();
    };
    narrow.addEventListener('change', onMedia);
    reduced.addEventListener('change', onMedia);

    // Pause the animation whenever the canvas scrolls out of view.
    const io = new IntersectionObserver(
      (entries) => {
        onscreen = entries[0].isIntersecting;
        if (onscreen) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    layout();
    render(0);
    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      narrow.removeEventListener('change', onMedia);
      reduced.removeEventListener('change', onMedia);
      buttons.forEach((b, i) => {
        b.removeEventListener('pointerenter', enterHandlers[i]);
        b.removeEventListener('pointerleave', onPointerLeave);
        b.removeEventListener('focus', focusHandlers[i]);
        b.removeEventListener('blur', onBlur);
        b.removeEventListener('click', clickHandlers[i]);
      });
    };
  }, []);

  return (
    <div className="project-nav">
      <div className="project-nav__stage" ref={stageRef} aria-label="Project navigation">
        <canvas ref={canvasRef} aria-hidden="true" />
        <button type="button" aria-label="Hackathon projects" aria-pressed="false" />
        <button type="button" aria-label="Personal projects" aria-pressed="false" />
      </div>
    </div>
  );
}
