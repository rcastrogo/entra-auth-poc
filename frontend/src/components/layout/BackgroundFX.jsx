import { ChevronDown, Sparkles, MoreHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '@/theme/theme';
import { Button } from '@/components/ui/ui';
import { MenuTrigger } from '@/components/ui/MenuTrigger';

const AUTO_MS = 2500;
const STORAGE_KEY = 'bgEffect';
const EVT = 'bg-effect-change';
const TAU = Math.PI * 2;

const DEFAULT_CFG = {
  speed: 1,
  density: 1,
  opacity: 0.05,
  colors: ['#38bdf8', '#818cf8', '#34d399', '#f472b6'],
  background: 'transparent',
  blend: 'lighter', // 'lighter' en oscuro, 'multiply' en claro
  interactive: false,
  fps: 30,
  resolution: 0.6,
};

/* ---------- Utilidades ---------- */
function hexToRgbNorm(hex, fallback = [0.22, 0.74, 0.97]) {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return fallback;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function withAlpha(hex, a) {
  const [r, g, b] = hexToRgbNorm(hex);
  return `rgba(${(r * 255) | 0},${(g * 255) | 0},${(b * 255) | 0},${a})`;
}

function clearBg(ec, fadeAlpha) {
  const { ctx, w, h, cfg } = ec;
  if (fadeAlpha !== undefined) {
    ctx.save();
    ctx.globalAlpha = fadeAlpha;
    ctx.fillStyle = cfg.background;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = cfg.background;
    ctx.fillRect(0, 0, w, h);
  }
}

const pick = (arr, i) => arr[i % arr.length];

/* ==============================================================
   EFECTOS CANVAS 2D  ·  fn(ec) con ec = { ctx, w, h, t, dt, cfg, mouse, state }
   ============================================================== */
const EFFECTS_2D = {
  particles(ec) {
    const { ctx, w, h, cfg, mouse, state, dt } = ec;
    clearBg(ec);
    const count = Math.max(15, Math.round(55 * cfg.density));
    if (!state.pts || state.pts.length !== count) {
      state.pts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 45, vy: (Math.random() - 0.5) * 45,
        r: 1.5 + Math.random() * 2,
        c: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
      }));
    }
    const linkDist = 130;
    ctx.save();
    for (const p of state.pts) {
      p.x += p.vx * dt * cfg.speed;
      p.y += p.vy * dt * cfg.speed;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      if (cfg.interactive && mouse.active) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 120 && d > 0) { p.x += (dx / d) * 2; p.y += (dy / d) * 2; }
      }
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = cfg.colors[0];
    for (let i = 0; i < state.pts.length; i++) {
      const a = state.pts[i];
      for (let j = i + 1; j < state.pts.length; j++) {
        const b = state.pts[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < linkDist) {
          ctx.globalAlpha = cfg.opacity * (1 - d / linkDist) * 0.45;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.globalAlpha = cfg.opacity;
      ctx.fillStyle = a.c;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },

  waves(ec) {
    const { ctx, w, h, t, cfg } = ec;
    clearBg(ec);
    const layers = Math.max(2, Math.round(4 * cfg.density));
    ctx.save();
    ctx.globalAlpha = cfg.opacity * 0.45;
    for (let l = 0; l < layers; l++) {
      const baseY = h * (0.35 + (l / layers) * 0.45);
      const amp = 24 + l * 10;
      const freq = 0.004 + l * 0.0012;
      const phase = t * (0.8 + l * 0.22) + l * 1.3;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) {
        ctx.lineTo(x, baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.5 - phase * 0.7) * (amp * 0.4));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = pick(cfg.colors, l);
      ctx.fill();
    }
    ctx.restore();
  },

  metaballs(ec) {
    const { ctx, w, h, t, cfg, mouse } = ec;
    clearBg(ec);
    const count = Math.max(3, Math.round(6 * cfg.density));
    ctx.save();
    ctx.globalCompositeOperation = cfg.blend;
    ctx.globalAlpha = cfg.opacity * 0.8;
    for (let i = 0; i < count; i++) {
      const ang = t * (0.35 + i * 0.07) + i * 2.1;
      let x = w / 2 + Math.cos(ang) * w * (0.28 + 0.1 * Math.sin(i));
      let y = h / 2 + Math.sin(ang * 1.3) * h * (0.24 + 0.1 * Math.cos(i * 1.3));
      if (i === 0 && cfg.interactive && mouse.active) { x = mouse.x; y = mouse.y; }
      const r = Math.min(w, h) * (0.16 + 0.04 * Math.sin(t + i));
      const col = pick(cfg.colors, i);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(0.55, withAlpha(col, 0.4));
      g.addColorStop(1, withAlpha(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },

  matrix(ec) {
    const { ctx, w, h, cfg, state, dt } = ec;
    clearBg(ec, 0.1);
    const fontSize = Math.max(12, Math.round(16 / Math.max(0.5, cfg.density * 0.9)));
    const cols = Math.floor(w / fontSize);
    const chars = '01アイウエオカキクケコサシスセソ+-/*=';
    if (!state.drops || state.drops.length !== cols) {
      state.drops = Array.from({ length: cols }, () => Math.random() * (h / fontSize));
    }
    ctx.save();
    ctx.globalAlpha = cfg.opacity;
    ctx.font = `${fontSize}px monospace`;
    ctx.fillStyle = cfg.colors[0];
    for (let i = 0; i < cols; i++) {
      const y = state.drops[i] * fontSize;
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * fontSize, y);
      state.drops[i] += (6 + (i % 5)) * dt * cfg.speed;
      if (y > h && Math.random() > 0.975) state.drops[i] = 0;
    }
    ctx.restore();
  },

  starfield(ec) {
    const { ctx, w, h, cfg, state, dt } = ec;
    clearBg(ec, 0.25);
    const count = Math.max(40, Math.round(160 * cfg.density));
    if (!state.stars || state.stars.length !== count) {
      state.stars = Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h, z: Math.random() * w + 1,
      }));
    }
    const cx = w / 2, cy = h / 2;
    ctx.save();
    ctx.globalAlpha = cfg.opacity;
    ctx.fillStyle = cfg.colors[0];
    for (const s of state.stars) {
      s.z -= 260 * dt * cfg.speed;
      if (s.z <= 1) {
        s.x = (Math.random() - 0.5) * w; s.y = (Math.random() - 0.5) * h; s.z = w;
      }
      const k = 280 / s.z;
      ctx.beginPath();
      ctx.arc(cx + s.x * k, cy + s.y * k, Math.max(0.6, (1 - s.z / w) * 3), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },

  flowfield(ec) {
    const { ctx, w, h, t, cfg, state, dt } = ec;
    clearBg(ec, 0.06);
    const count = Math.max(40, Math.round(140 * cfg.density));
    if (!state.flow || state.flow.length !== count) {
      state.flow = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        c: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
      }));
    }
    ctx.save();
    ctx.globalAlpha = cfg.opacity * 0.7;
    ctx.lineWidth = 1.4;
    for (const p of state.flow) {
      const ang = Math.sin(p.x * 0.004 + t * 0.3) * Math.PI + Math.cos(p.y * 0.004 - t * 0.25) * Math.PI;
      const nx = p.x + Math.cos(ang) * 90 * dt * cfg.speed;
      const ny = p.y + Math.sin(ang) * 90 * dt * cfg.speed;
      ctx.strokeStyle = p.c;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny); ctx.stroke();
      p.x = nx; p.y = ny;
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) { p.x = Math.random() * w; p.y = Math.random() * h; }
    }
    ctx.restore();
  },

  lissajous(ec) {
    const { ctx, w, h, t, cfg } = ec;
    clearBg(ec);
    const cx = w / 2, cy = h / 2, rx = w * 0.36, ry = h * 0.36;
    const curves = Math.max(1, Math.round(1 * cfg.density));
    ctx.save();
    ctx.globalAlpha = cfg.opacity * 0.345;
    ctx.lineWidth = 1.6;
    for (let c = 0; c < curves; c++) {
      const a = 3 + c, b = 2 + c * 0.5, delta = t * 0.45 + c * 0.8, k = 1 - c * 0.14;
      ctx.strokeStyle = pick(cfg.colors, c);
      ctx.beginPath();
      for (let i = 0; i <= 240; i++) {
        const u = (i / 240) * TAU;
        const x = cx + Math.sin(a * u + delta) * rx * k, y = cy + Math.sin(b * u) * ry * k;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  },

  bokeh(ec) {
    const { ctx, w, h, t, cfg, state, dt } = ec;
    clearBg(ec);
    const count = Math.max(8, Math.round(18 * cfg.density));
    if (!state.orbs || state.orbs.length !== count) {
      state.orbs = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w, y: Math.random() * h, r: 25 + Math.random() * 65,
        vy: -(8 + Math.random() * 20), phase: Math.random() * TAU, c: pick(cfg.colors, i),
      }));
    }
    ctx.save();
    for (const o of state.orbs) {
      o.y += o.vy * dt * cfg.speed;
      if (o.y + o.r < 0) { o.y = h + o.r; o.x = Math.random() * w; }
      ctx.globalAlpha = cfg.opacity * (0.18 + 0.14 * Math.sin(t * 0.9 + o.phase));
      ctx.fillStyle = o.c;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },

  grid(ec) {
    const { ctx, w, h, t, cfg } = ec;
    clearBg(ec);
    const step = Math.max(24, Math.round(42 / Math.max(0.5, cfg.density)));
    ctx.save();
    ctx.fillStyle = cfg.colors[0];
    for (let x = step / 2; x < w; x += step) {
      for (let y = step / 2; y < h; y += step) {
        const wave = Math.sin(x * 0.015 + t * 1.4) + Math.cos(y * 0.015 + t * 1.1);
        ctx.globalAlpha = cfg.opacity * (0.35 + (wave + 2) * 0.16);
        ctx.beginPath();
        ctx.arc(x, y + wave * 6, Math.max(1.2, 2.8 + wave * 1.8), 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  },

  aurora(ec) {
    const { ctx, w, h, t, cfg } = ec;
    clearBg(ec);
    const bands = Math.max(2, Math.round(3 * cfg.density));
    ctx.save();
    ctx.globalCompositeOperation = cfg.blend === 'lighter' ? 'screen' : 'multiply';
    for (let b = 0; b < bands; b++) {
      const col = pick(cfg.colors, b);
      const baseY = h * (0.3 + b * 0.16);
      const g = ctx.createLinearGradient(0, baseY - 120, 0, baseY + 140);
      g.addColorStop(0, withAlpha(col, 0));
      g.addColorStop(0.5, col);
      g.addColorStop(1, withAlpha(col, 0));
      ctx.globalAlpha = cfg.opacity * 0.35;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 24) {
        ctx.lineTo(x, baseY + Math.sin(x * 0.004 + t * (0.45 + b * 0.15) + b) * 55 + Math.cos(x * 0.009 - t * 0.3) * 25);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  radar(ec) {
    const { ctx, w, h, t, cfg } = ec;
    clearBg(ec);
    const cx = w / 2, cy = h / 2, maxR = Math.min(w, h) * 0.45;
    ctx.save();
    ctx.strokeStyle = cfg.colors[0];
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.globalAlpha = cfg.opacity * 0.25;
      ctx.beginPath(); ctx.arc(cx, cy, (maxR / 4) * i, 0, TAU); ctx.stroke();
    }
    const angle = (t * 0.9) % TAU;
    ctx.globalAlpha = cfg.opacity * 0.65;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
    ctx.stroke();
    ctx.globalAlpha = cfg.opacity * 0.16;
    ctx.fillStyle = cfg.colors[0];
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, maxR, angle - 0.55, angle); ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  hex(ec) {
    const { ctx, w, h, t, cfg } = ec;
    clearBg(ec);
    const size = Math.max(18, Math.round(32 / Math.max(0.5, cfg.density)));
    const dx = size * 1.5, dy = size * Math.sqrt(3), cx = w / 2, cy = h / 2;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = cfg.colors[0];
    let colIdx = 0;
    for (let x = 0; x < w + size; x += dx, colIdx++) {
      for (let y = colIdx % 2 === 0 ? 0 : dy / 2; y < h + size; y += dy) {
        const pulse = 0.5 + 0.5 * Math.sin(Math.hypot(x - cx, y - cy) * 0.018 - t * 2);
        ctx.globalAlpha = cfg.opacity * (0.08 + pulse * 0.35);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const hx = x + Math.cos(a) * size * 0.92, hy = y + Math.sin(a) * size * 0.92;
          if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  // Extra · esfera de bolas 3D girando
  vectorballs(ec) {
    const { ctx, w, h, t, cfg, state } = ec;
    clearBg(ec);
    const N = Math.max(50, Math.round(110 * cfg.density));
    if (!state.pts || state.pts.length !== N) {
      state.pts = Array.from({ length: N }, (_, i) => {
        const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
        return [Math.cos(th) * r, y, Math.sin(th) * r, i];
      });
    }
    const R = Math.min(w, h) * 0.3 * (1 + 0.06 * Math.sin(t * 1.5));
    const cx = w / 2 + Math.sin(t * 0.3) * w * 0.18, cy = h / 2;
    const cay = Math.cos(t * 0.6), say = Math.sin(t * 0.6), cax = Math.cos(t * 0.4), sax = Math.sin(t * 0.4);
    const proj = state.pts.map(([x, y, z, i]) => {
      const x1 = x * cay + z * say, z1 = -x * say + z * cay;
      const y1 = y * cax - z1 * sax, z2 = y * sax + z1 * cax;
      const p = 1.6 / (2.2 - z2);
      return { sx: cx + x1 * R * p, sy: cy + y1 * R * p, z: z2, p, i };
    }).sort((a, b) => a.z - b.z);
    ctx.save();
    for (const q of proj) {
      const rr = R * 0.09 * q.p;
      ctx.globalAlpha = cfg.opacity * (0.145 + (q.z + 1) * 0.1);
      ctx.fillStyle = pick(cfg.colors, q.i);
      ctx.beginPath(); ctx.arc(q.sx, q.sy, rr, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
};

/* ==============================================================
   SHADERS WEBGL (GLSL)
   ============================================================== */
const VERT_SRC = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const SHADER_HEADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_density;
  uniform float u_opacity;
  uniform vec3 u_c1;
  uniform vec3 u_c2;
  uniform vec3 u_c3;
  uniform vec3 u_bg;
`;

const FRAG_SHADERS = {
  shaderPlasma: `${SHADER_HEADER}
    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
      uv *= 2.8 * max(0.4, u_density);
      float t = u_time * 0.7;
      float v = sin(uv.x + t) + sin((uv.y + t) * 0.8) + sin((uv.x + uv.y + t) * 0.7);
      vec2 c = uv + vec2(sin(t * 0.5), cos(t * 0.4)) * 1.6;
      v += sin(sqrt(dot(c, c) + 1.0) + t);
      v *= 0.25;
      vec3 col = mix(u_c1, u_c2, 0.5 + 0.5 * sin(v * 3.14159));
      col = mix(col, u_c3, 0.5 + 0.5 * cos(v * 3.14159 + 1.2));
      gl_FragColor = vec4(mix(u_bg, col, u_opacity * 0.85), 1.0);
    }
  `,
  shaderMeta: `${SHADER_HEADER}
    void main() {
      float m = min(u_res.x, u_res.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / m;
      vec2 mp = (u_mouse - 0.5 * u_res) / m;
      float t = u_time * 0.65;
      float field = 0.0;
      for (int i = 0; i < 6; i++) {
        float fi = float(i);
        vec2 p = vec2(sin(t * (0.7 + fi * 0.13) + fi * 1.9) * 0.45,
                      cos(t * (0.6 + fi * 0.11) + fi * 2.3) * 0.35);
        if (i == 0 && u_mouse.x > 0.0) p = mp;
        float d = length(uv - p);
        field += 0.055 * max(0.6, u_density) / (d * d + 0.015);
      }
      float blob = smoothstep(1.3, 1.85, field);
      float halo = smoothstep(0.45, 1.6, field);
      vec3 col = mix(u_bg, u_c2, halo * 0.55);
      col = mix(col, mix(u_c1, u_c3, 0.5 + 0.5 * sin(uv.x * 3.0 + t)), blob);
      gl_FragColor = vec4(mix(u_bg, col, u_opacity), 1.0);
    }
  `,

  shaderNoise: `${SHADER_HEADER}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
      return v;
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / min(u_res.x, u_res.y);
      uv *= 2.2 * max(0.4, u_density);
      float t = u_time * 0.18;
      vec2 q = vec2(fbm(uv + t), fbm(uv + vec2(5.2, 1.3) - t));
      vec2 r = vec2(fbm(uv + 2.5 * q + vec2(1.7, 9.2)), fbm(uv + 2.5 * q + vec2(8.3, 2.8)));
      float f = fbm(uv + 2.0 * r);
      vec3 col = mix(u_bg, u_c1, smoothstep(0.15, 0.75, f));
      col = mix(col, u_c2, smoothstep(0.35, 0.9, q.x));
      col = mix(col, u_c3, smoothstep(0.55, 1.0, r.y) * 0.65);
      gl_FragColor = vec4(mix(u_bg, col, u_opacity), 1.0);
    }
  `,

  // Extra · túnel clásico de demoscene
  shaderTunnel: `${SHADER_HEADER}
    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
      float r = length(uv) + 0.001;
      float a = atan(uv.y, uv.x) / 3.14159;
      float t = u_time;
      vec2 p = vec2(a * 4.0 + t * 0.15, (0.4 / r) * max(0.5, u_density) + t * 0.8);
      float ch = mod(floor(p.x * 2.0) + floor(p.y * 4.0), 2.0);
      float shade = smoothstep(0.0, 0.6, r);
      vec3 col = mix(u_c1, u_c2, 0.5 + 0.5 * sin(p.y * 2.0));
      col = mix(col, u_c3, ch * 0.5) * (0.6 + 0.4 * ch);
      gl_FragColor = vec4(mix(u_bg, col, shade * u_opacity), 1.0);
    }
  `,

  // Extra · rotozoom con damero
  shaderRotozoom: `${SHADER_HEADER}
    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
      float t = u_time * 0.4;
      float c = cos(t);
      float s = sin(t);
      float z = 2.5 * max(0.4, u_density) * (1.2 + 0.5 * sin(t * 1.3));
      vec2 p = mat2(c, -s, s, c) * uv * z * 3.0;
      float ch = mod(floor(p.x) + floor(p.y), 2.0);
      float x = sin(p.x * 0.8) * sin(p.y * 0.8);
      vec3 col = mix(u_c1, u_c2, ch);
      col = mix(col, u_c3, 0.5 + 0.5 * x) * (0.7 + 0.3 * ch);
      gl_FragColor = vec4(mix(u_bg, col, u_opacity * 0.8), 1.0);
    }
  `,
};

export const BACKGROUND_EFFECTS = [...Object.keys(EFFECTS_2D), ...Object.keys(FRAG_SHADERS)];

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl, fragSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/* ==============================================================
   NÚCLEO: canvas 2D o WebGL según el efecto
   ============================================================== */
export function BackgroundComponent({ effect = 'shaderMeta', config, className, style }) {
  const mode = Object.prototype.hasOwnProperty.call(FRAG_SHADERS, effect) ? 'webgl' : '2d';

  const canvasRef = useRef(null);
  const configRef = useRef({ ...DEFAULT_CFG, ...config });
  const effectRef = useRef(effect);
  const stateRef = useRef({});
  const mouseRef = useRef({ x: -1, y: -1, active: false });

  useEffect(() => { configRef.current = { ...DEFAULT_CFG, ...config }; }, [config]);
  useEffect(() => { effectRef.current = effect; stateRef.current = {}; }, [effect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scaleOf = () => Math.min(1, Math.max(0.2, configRef.current.resolution));
    let rafId = 0;
    let w = 0;
    let h = 0;
    let elapsed = 0;
    let lastRender = performance.now();
    let render = () => {};
    let resizeCanvas = () => {};
    let cleanupGfx = () => {};

    if (mode === '2d') {
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return undefined;
      resizeCanvas = () => {
        const s = scaleOf();
        w = Math.max(1, canvas.clientWidth);
        h = Math.max(1, canvas.clientHeight);
        canvas.width = Math.ceil(w * s);
        canvas.height = Math.ceil(h * s);
        ctx.setTransform(s, 0, 0, s, 0, 0); // se dibuja en px CSS, se rasteriza a menor resolución
        stateRef.current = {};
      };
      render = (dt, cfg) => {
        const fn = EFFECTS_2D[effectRef.current] || EFFECTS_2D.particles;
        fn({ ctx, w, h, t: elapsed, dt, cfg, mouse: mouseRef.current, state: stateRef.current });
      };
    } else {
      const gl = canvas.getContext('webgl', {
        antialias: false, alpha: false, powerPreference: 'low-power',
      });
      if (!gl) return undefined;

      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

      // Los programas se compilan bajo demanda (solo el efecto activo)
      const programs = {};
      const getProgram = (name) => {
        if (name in programs) return programs[name];
        const frag = FRAG_SHADERS[name];
        const prog = frag ? createProgram(gl, frag) : null;
        programs[name] = prog && {
          prog,
          pos: gl.getAttribLocation(prog, 'a_pos'),
          u: Object.fromEntries(
            ['u_res', 'u_time', 'u_mouse', 'u_density', 'u_opacity', 'u_c1', 'u_c2', 'u_c3', 'u_bg']
              .map((n) => [n, gl.getUniformLocation(prog, n)]),
          ),
        };
        return programs[name];
      };

      resizeCanvas = () => {
        const s = scaleOf();
        w = Math.max(1, Math.ceil(canvas.clientWidth * s));
        h = Math.max(1, Math.ceil(canvas.clientHeight * s));
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      };

      render = (dt, cfg) => {
        const entry = getProgram(effectRef.current);
        if (!entry) return;
        const { u } = entry;
        gl.useProgram(entry.prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.enableVertexAttribArray(entry.pos);
        gl.vertexAttribPointer(entry.pos, 2, gl.FLOAT, false, 0, 0);

        const k = w / Math.max(1, canvas.clientWidth);
        const m = mouseRef.current;
        const on = m.active && cfg.interactive;
        gl.uniform2f(u.u_res, w, h);
        gl.uniform1f(u.u_time, elapsed);
        gl.uniform2f(u.u_mouse, on ? m.x * k : -1, on ? h - m.y * k : -1);
        gl.uniform1f(u.u_density, cfg.density);
        gl.uniform1f(u.u_opacity, cfg.opacity);
        gl.uniform3fv(u.u_c1, hexToRgbNorm(cfg.colors[0]));
        gl.uniform3fv(u.u_c2, hexToRgbNorm(cfg.colors[1] || cfg.colors[0]));
        gl.uniform3fv(u.u_c3, hexToRgbNorm(cfg.colors[2] || cfg.colors[0]));
        gl.uniform3fv(u.u_bg, hexToRgbNorm(cfg.background, [0.035, 0.035, 0.043]));
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      cleanupGfx = () => {
        gl.deleteBuffer(quad);
        Object.values(programs).forEach((p) => p && gl.deleteProgram(p.prog));
      };
    }

    // --- Bucle con límite de FPS ---
    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const cfg = configRef.current;
      const interval = 1000 / Math.max(5, cfg.fps);
      if (now - lastRender < interval - 2) return;
      const dt = Math.min(0.1, (now - lastRender) / 1000);
      lastRender = now;
      elapsed += dt * cfg.speed;
      render(dt, cfg);
    };
    const start = () => {
      if (reduce || rafId) return;
      lastRender = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(rafId); rafId = 0; };

    // Con movimiento reducido: unos pasos de "calentamiento" y un fotograma final
    const drawStatic = () => {
      const cfg = configRef.current;
      for (let i = 0; i < 30; i++) { elapsed += 1 / 30; render(1 / 30, cfg); }
    };

    const onResize = () => { resizeCanvas(); if (reduce) drawStatic(); };
    const onVis = () => (document.hidden ? stop() : start());
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top, active: true };
    };
    const onLeave = () => { mouseRef.current = { x: -1, y: -1, active: false }; };

    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    onResize();
    start();

    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      stop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      cleanupGfx();
    };
  }, [mode]);

  return (
    <canvas
      key={mode}
      ref={canvasRef}
      className={className}
      style={{
        position: 'absolute', inset: 0, width: '100%', height: '100%',
        display: 'block', pointerEvents: 'none', ...style,
      }}
      aria-hidden="true"
    />
  );
}

const readPref = () => {
  try { return localStorage.getItem(STORAGE_KEY) || 'auto'; } catch { return 'auto'; }
};

export function useBackgroundEffect() {
  const [pref, setPref] = useState(readPref);
  useEffect(() => {
    const h = () => setPref(readPref());
    window.addEventListener(EVT, h);
    window.addEventListener('storage', h);
    return () => { window.removeEventListener(EVT, h); window.removeEventListener('storage', h); };
  }, []);
  const set = useCallback((v) => {
    try { localStorage.setItem(STORAGE_KEY, v); } catch { /* sin storage */ }
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [pref, set];
}


// ==============================================================
//   Preferencia del usuario + selector
// ==============================================================
const LABELS = {
  classic: 'Ninguno', auto: 'Automático',
  particles: 'Partículas', waves: 'Olas', metaballs: 'Metaballs', matrix: 'Matrix',
  starfield: 'Starfield', flowfield: 'Campo de flujo', lissajous: 'Lissajous',
  bokeh: 'Bokeh', grid: 'Rejilla de puntos', aurora: 'Aurora', radar: 'Radar',
  hex: 'Hexágonos', vectorballs: 'Vector balls',
  shaderPlasma: 'Plasma (GPU)', shaderMeta: 'Metaballs (GPU)',
  shaderNoise: 'Ruido fluido (GPU)', shaderTunnel: 'Túnel (GPU)', shaderRotozoom: 'Rotozoom (GPU)',
};

export function BackgroundFXEffectSelect({ className }) {
  const [pref, set] = useBackgroundEffect();

  const currentLabel = LABELS[pref] || pref;

  const OPTIONS = ['classic', 'auto', ...BACKGROUND_EFFECTS];
  let items = OPTIONS.map((id) => ({
    label: LABELS[id] || id,
    value: id,
    icon: pref === id ? 'check' : 'none',
    selected: pref === id,
    action: () => set(id),
  }));


  return (
    <MenuTrigger items={items}>
      <Button
        type="button"
        variant="outline"
        className={className}
        aria-label="Efecto de fondo"
      >
        <span className="inline-flex items-center gap-2">
          {currentLabel}
          <ChevronDown className="size-4" />
        </span>
      </Button>
    </MenuTrigger>
  );
}

function useIsDark() {
  const get = () => document.documentElement.classList.contains('dark');
  const [dark, setDark] = useState(get);
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(get()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

// ==============================================================
// Componente de la app
// ==============================================================
export default function BackgroundFX() {
  const { showBackground } = useTheme();
  if (!showBackground) return null;
  return <BackgroundLayers />;
}

function BackgroundLayers() {
  const [pref] = useBackgroundEffect();
  const dark = useIsDark();
  const [autoIdx, setAutoIdx] = useState(() => Math.floor(Math.random() * BACKGROUND_EFFECTS.length));

  useEffect(() => {
    if (pref !== 'auto') return undefined;
    const iv = setInterval(() => setAutoIdx((n) => (n + 1) % BACKGROUND_EFFECTS.length), AUTO_MS);
    return () => clearInterval(iv);
  }, [pref]);

  const id = pref === 'auto'
    ? BACKGROUND_EFFECTS[autoIdx]
    : pref === 'classic' || BACKGROUND_EFFECTS.includes(pref) ? pref : BACKGROUND_EFFECTS[0];

  const config = useMemo(() => ({
    speed: 0.48,
    density: 1,
    fps: 30,
    resolution: 0.6,
    interactive: false,
    opacity: dark ? 0.4 : 0.6,
    background: dark ? '#09090b' : '#f6f7fb',
    blend: dark ? 'lighter' : 'multiply',
    colors: dark
      ? ['#38bdf8', '#818cf8', '#34d399', '#f472b6']
      : ['#0ea5e9', '#6366f1', '#10b981', '#ec4899'],
  }), [dark]);

  return (
    <>
      {id !== 'classic' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1 }} aria-hidden="true">
          <BackgroundComponent effect={id} config={config} />
        </div>
      )}
    </>
  );
}
