import { ChevronDown, Sparkles, MoreHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '@/theme/theme';
import { useUiSetting } from '@/settings/uiSettingsStore';
import { CAMERA_MODES } from '@/settings/uiSettings';
import { Button } from '@/components/ui/ui';
import { MenuTrigger } from '@/components/ui/MenuTrigger';
import ComboBox from '@/components/ui/ComboBox';
import { EXTRA_2D, makeExtraShaders, updatePalette } from './backgroundFxExtras';

const TAU = Math.PI * 2;

const DEFAULT_CFG = {
  speed: 1,
  density: 1,
  opacity: 0.5,
  colors: ['#38bdf8', '#818cf8', '#34d399', '#f472b6'],
  background: 'transparent',
  blend: 'lighter',
  interactive: true,
  fps: 30,
  resolution: 0.6,
  camera: 'drift',      // 'off' | 'drift' | 'director' | 'interactive'
  cameraStrength: 1,    // 0..2 · amplitud de pan / zoom / rotación
  text: 'Background Fx',
  padding: 0.15,
  textFormSeconds: 1.5,
  textHoldSeconds: .5,
  textBounces: 2,
  textBounceSeconds: 1.4,
  textScatterSeconds: 1,
  paletteColors: [
    '#60a5fa', '#f87171', '#fde047', // blue-400,  red-400, yellow-300
    '#3b82f6', '#ef4444', '#facc15', // blue-500,  red-500, yellow-400
    '#2563eb', '#dc2626', '#eab308', // blue-600,  red-600, yellow-500
    '#1d4ed8', '#b91c1c', '#ca8a04', // blue-700,  red-700, yellow-600
    '#93c5fd', '#fca5a5', '#fef08a', // blue-300,  red-300, yellow-200
  ],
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
   CÁMARA · pan / zoom / rotación común a 2D y WebGL

   Convención: la cámara mapea pantalla → contenido
     contenido = c + Rot(-r)(pantalla - c) / z + pan · m
   con c = centro, m = min(ancho, alto) y pan en fracciones de m.
   ============================================================== */
export { CAMERA_MODES };

// Efectos 2D con estela (velo semitransparente): con cámara se emborronan, así que la ignoran.
const NO_CAMERA_2D = new Set(['matrix', 'starfield', 'flowfield']);

// Ruta del modo "director": waypoints (pan x/y, zoom multiplicativo, rotación en rad).
// Edita libremente: la cámara los recorre en bucle con easing suave.
const DIRECTOR_PATH = [
  { x: 0.0, y: 0.0, z: 1.0, r: 0.0 },     // plano general
  { x: 0.18, y: -0.08, z: 1.35, r: 0.1 }, // push-in
  { x: -0.2, y: 0.1, z: 1.8, r: -0.15 },  // travelling con zoom
  { x: -0.05, y: 0.2, z: 1.1, r: 0.35 },  // giro (roll)
  { x: 0.22, y: 0.05, z: 0.85, r: 0.0 },  // pull-back
  { x: 0.0, y: -0.15, z: 1.4, r: -0.3 },  // contrapicado
];
const DIRECTOR_LEG = 14; // segundos de tiempo de efecto por tramo

const lerp = (a, b, k) => a + (b - a) * k;

function cameraTarget(mode, s, t, ptr) {
  switch (mode) {
    case 'drift':
      return {
        x: s * (0.1 * Math.sin(t * 0.07) + 0.05 * Math.sin(t * 0.13 + 1.3)),
        y: s * (0.08 * Math.cos(t * 0.06 + 0.5) + 0.04 * Math.sin(t * 0.11)),
        z: Math.exp(s * 0.18 * Math.sin(t * 0.05 + 0.7)),
        r: s * 0.14 * Math.sin(t * 0.045),
      };
    case 'director': {
      const n = DIRECTOR_PATH.length;
      const u = t / DIRECTOR_LEG;
      const i = Math.floor(u) % n;
      const a = DIRECTOR_PATH[i];
      const b = DIRECTOR_PATH[(i + 1) % n];
      const f = u - Math.floor(u);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * f);
      return {
        x: s * lerp(a.x, b.x, e),
        y: s * lerp(a.y, b.y, e),
        z: Math.exp(s * lerp(Math.log(a.z), Math.log(b.z), e)),
        r: s * lerp(a.r, b.r, e),
      };
    }
    case 'interactive': {
      const mx = ptr.active ? ptr.x - 0.5 : 0;
      const my = ptr.active ? ptr.y - 0.5 : 0;
      return {
        x: -mx * 0.16 * s,
        y: -my * 0.16 * s,
        z: Math.exp(s * 0.06 * Math.sin(t * 0.1)),
        r: mx * 0.1 * s,
      };
    }
    default:
      return { x: 0, y: 0, z: 1, r: 0 };
  }
}

// Suavizado exponencial independiente del framerate (zoom en espacio logarítmico)
function stepCamera(cam, tgt, dt, lambda) {
  const k = 1 - Math.exp(-lambda * dt);
  cam.x += (tgt.x - cam.x) * k;
  cam.y += (tgt.y - cam.y) * k;
  cam.r += (tgt.r - cam.r) * k;
  cam.z = Math.exp(Math.log(cam.z) + (Math.log(tgt.z) - Math.log(cam.z)) * k);
}

// Punto de pantalla → punto de contenido (mismo cálculo que fxCam() en GLSL)
function camToContent(px, py, cx, cy, m, x, y, z, r) {
  const dx = px - cx;
  const dy = py - cy;
  const cs = Math.cos(r);
  const sn = Math.sin(r);
  return [(cs * dx + sn * dy) / z + cx + x * m, (-sn * dx + cs * dy) / z + cy + y * m];
}

// En 2D el contenido solo existe en [0,w]x[0,h]: se fuerza un zoom mínimo para no ver los bordes
function coverZoom(cam, w, h) {
  const m = Math.min(w, h);
  const cover = Math.abs(Math.cos(cam.r)) + Math.max(w / h, h / w) * Math.abs(Math.sin(cam.r));
  return Math.max(cam.z, cover + 2 * (Math.abs(cam.x) * (m / w) + Math.abs(cam.y) * (m / h)));
}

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

  ...EXTRA_2D,
};

/* ==============================================================
   SHADERS WEBGL (GLSL)
   ============================================================== */
const VERT_SRC = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

// fxCam() devuelve la coordenada de fragmento ya transformada por la cámara.
// Al compilar, todo `gl_FragCoord.xy` de los shaders se sustituye por `fxCam()`
// (ver getProgram), así que los shaders no necesitan conocer la cámara.
// Dentro de fxCam y fxFinish se usa `vec2(gl_FragCoord.x, gl_FragCoord.y)` a propósito:
// no coincide con el patrón de sustitución y se mantiene en espacio de pantalla.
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
  uniform vec4 u_cam; // xy = pan (fracción de min(res)), z = zoom, w = rotación (rad)

  vec2 fxCam() {
    vec2 c = 0.5 * u_res;
    vec2 p = vec2(gl_FragCoord.x, gl_FragCoord.y) - c;
    float cs = cos(u_cam.w);
    float sn = sin(u_cam.w);
    p = vec2(cs * p.x + sn * p.y, -sn * p.x + cs * p.y) / u_cam.z;
    return p + c + u_cam.xy * min(u_res.x, u_res.y);
  }
`;

const FX_COMMON = `
  float fxHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float fxNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), u.x),
               mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fxFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * fxNoise(p);
      p = p * 2.02 + vec2(7.3, 1.9);
      a *= 0.5;
    }
    return v / 0.875;
  }
  vec3 fxFinish(vec3 col) {
    vec2 sc = vec2(gl_FragCoord.x, gl_FragCoord.y);
    vec2 q = sc / u_res - 0.5;
    col = mix(col, u_bg, smoothstep(0.35, 0.85, length(q)) * 0.4);
    col += (fxHash(sc) - 0.5) * 0.03;
    return clamp(col, 0.0, 1.0);
  }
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
  // Extra · túnel clásico de demoscene
  shaderTunnel: `${SHADER_HEADER}
    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
      float r = length(uv) + 0.001;
      float a = atan(uv.y, uv.x) / 3.14159;
      float t = u_time;
      vec2 p = vec2(a * 4.0 + t * 0.15, (0.4 / r) * max(0.5, u_density) + t * 0.8);

      // Líneas radiales (ángulos) y anillos (profundidad)
      float radialDist = abs(fract(p.x * 3.0) - 0.5);
      float ringDist   = abs(fract(p.y * 6.0) - 0.5);

      float radialLine = 1.0 - smoothstep(0.008, 0.015, radialDist);
      float ringLine   = 1.0 - smoothstep(0.008, 0.025, ringDist);

      // Quita radialLine si solo quieres anillos concéntricos
      float lines = max(radialLine, ringLine);

      // Atenúa el centro para evitar moiré donde convergen las líneas
      float fade = smoothstep(0.05, 0.35, r) * (1.0 - smoothstep(0.9, 1.8, r));
      float v = lines * fade * u_opacity;

      vec3 col = mix(u_bg, u_c1, v);
      gl_FragColor = vec4(col, 1.0);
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

      // 0.5 en los bordes de celda (líneas), 0.0 en el centro
      vec2 gridDist = abs(fract(p) - 0.5);
      float lineX = smoothstep(0.44, 0.49, gridDist.x);
      float lineY = smoothstep(0.44, 0.49, gridDist.y);
      float lines = max(lineX, lineY);

      // Color de las líneas (sin depender de u_bg para la transparencia)
      float wave = 0.5 + 0.5 * sin(p.x * 0.8) * sin(p.y * 0.8);
      vec3 lineCol = mix(u_c1, u_c2, wave);
      float alpha = lines * u_opacity * 0.8;

      // Si tu WebGL context tiene alpha: true con premultipliedAlpha (por defecto):
      gl_FragColor = vec4(lineCol * alpha, alpha);
    }
  `,
  // 3. Haces de luz (god rays) con polvo en suspensión
  shaderRays: `${SHADER_HEADER}${FX_COMMON}
    void main() {
      float asp = u_res.x / u_res.y;
      vec2 uv = gl_FragCoord.xy / u_res;
      vec2 p = vec2(uv.x * asp, uv.y);
      float t = u_time * 0.08;

      float shift = u_mouse.x > 0.0 ? (u_mouse.x / u_res.x - 0.5) * 0.3 : 0.0;
      vec2 src = vec2(asp * (0.2 + shift), 1.3);
      vec2 d = p - src;
      float r = length(d);
      float a = atan(d.y, d.x) * 8.0 * max(0.5, u_density);

      float n = 0.6 * fxNoise(vec2(a + t * 2.0, 0.5)) + 0.4 * fxNoise(vec2(a * 2.3 - t * 3.0, 1.7));
      float ray = smoothstep(0.35, 0.9, n);
      float fall = 1.0 - smoothstep(0.0, 2.4, r);
      float dust = smoothstep(0.82, 1.0, fxNoise(p * 60.0 + vec2(0.0, -t * 8.0)));
      float glow = exp(-r * 1.6) * 0.35;

      float k = clamp(ray * fall * 0.85 + glow + dust * ray * fall * 0.6, 0.0, 1.0);
      vec3 tint = mix(u_c1, u_c2, clamp(uv.x + 0.2 * sin(t), 0.0, 1.0));
      tint = mix(tint, u_c3, clamp(glow * 2.0, 0.0, 1.0));

      vec3 col = mix(u_bg, tint, k);
      col = mix(u_bg, col, u_opacity);
      gl_FragColor = vec4(fxFinish(col), 1.0);
    }
  `,

  // 4. Cáusticas (luz de fondo de piscina)
  shaderCaustics: `${SHADER_HEADER}${FX_COMMON}
    void main() {
      float m = min(u_res.x, u_res.y);
      vec2 uv = gl_FragCoord.xy / m;
      float time = u_time * 0.35 + 23.0;
      vec2 p = mod(uv * 6.28318530718 * 0.9 * max(0.4, u_density), 6.28318530718) - 250.0;
      vec2 i = p;
      float c = 1.0;
      float inten = 0.005;

      for (int n = 0; n < 5; n++) {
        float t = time * (1.0 - (3.5 / float(n + 1)));
        i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
      }
      c /= 5.0;
      c = 1.17 - pow(c, 1.4);
      float k = clamp(pow(abs(c), 8.0) * 1.4, 0.0, 1.0);

      vec3 water = mix(u_c1, u_c2, clamp(gl_FragCoord.y / u_res.y, 0.0, 1.0));
      vec3 base = mix(u_bg, water, 0.28);
      vec3 col = mix(base, mix(u_c3, vec3(1.0), 0.55), k * 0.85);
      col = mix(u_bg, col, u_opacity);
      gl_FragColor = vec4(fxFinish(col), 1.0);
    }
  `,

  // 5. Líneas de contorno topográficas (sin derivadas: AA por gradiente propio)
  shaderContour: `${SHADER_HEADER}${FX_COMMON}
    float hf(vec2 uv, float sc, vec2 off) {
      float h = fxFbm(uv * sc + off) * 1.5;
      if (u_mouse.x > 0.0) {
        vec2 d = uv - u_mouse / min(u_res.x, u_res.y);
        h += 0.25 * exp(-dot(d, d) * 12.0);
      }
      return h;
    }
    void main() {
      float s = min(u_res.x, u_res.y);
      vec2 uv = gl_FragCoord.xy / s;
      float t = u_time * 0.05;
      float sc = 2.2 * max(0.4, u_density);
      vec2 off = vec2(t, -t * 0.7);
      float e = 1.0 / s;

      float h  = hf(uv, sc, off);
      float hx = hf(uv + vec2(e, 0.0), sc, off);
      float hy = hf(uv + vec2(0.0, e), sc, off);

      float levels = 14.0;
      float aa = max(length(vec2(hx - h, hy - h)) * levels, 0.0005);
      float v = h * levels;
      float d1 = abs(fract(v - 0.5) - 0.5);
      float d5 = abs(fract(v / 5.0 - 0.5) - 0.5) * 5.0;
      float line = 1.0 - smoothstep(0.6 * aa, 1.6 * aa, d1);
      float major = 1.0 - smoothstep(0.9 * aa, 2.0 * aa, d5);

      vec3 col = mix(u_bg, u_c2, h * 0.15);
      col = mix(col, u_c1, line * 0.3 + major * 0.35);
      col = mix(u_bg, col, u_opacity);
      gl_FragColor = vec4(fxFinish(col), 1.0);
    }
  `,

  // 6. Nebulosa en capas con parallax y estrellas
  shaderNebula: `${SHADER_HEADER}${FX_COMMON}
    void main() {
      float m = min(u_res.x, u_res.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / m;
      vec2 par = u_mouse.x > 0.0 ? (u_mouse / u_res - 0.5) * 0.15 : vec2(0.0);
      float t = u_time * 0.03;
      float dk = 1.0 - dot(u_bg, vec3(0.3333));
      vec3 col = u_bg;

      for (int l = 0; l < 3; l++) {
        float fl = float(l);
        vec2 p = (uv - par * (0.3 + fl * 0.4)) * (1.2 + fl * 0.7) * max(0.5, u_density)
               + vec2(fl * 7.3, fl * 3.1) + vec2(t * (1.0 + fl * 0.6), t * 0.4);
        float n = fxFbm(p + fxFbm(p * 1.7 + t));
        float c = smoothstep(0.35 + 0.05 * fl, 0.85, n);
        vec3 lc = l == 0 ? u_c1 : (l == 1 ? u_c2 : u_c3);
        col = mix(col, lc, c * (0.5 - 0.1 * fl));
      }

      vec3 starCol = mix(u_c1, vec3(1.0), dk * 0.8);
      for (int l = 0; l < 2; l++) {
        float fl = float(l);
        vec2 g = (uv - par * (0.5 + fl)) * (18.0 + fl * 14.0) * max(0.5, u_density);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float h = fxHash(id + fl * 17.0);
        if (h > 0.93) {
          vec2 off = (vec2(fxHash(id + 3.1), fxHash(id + 7.7)) - 0.5) * 0.6;
          float tw = 0.6 + 0.4 * sin(u_time * (1.0 + h * 2.0) + h * 40.0);
          float s = (1.0 - smoothstep(0.0, 0.12, length(f - off))) * tw;
          col = mix(col, starCol, s * 0.9);
        }
      }

      col = mix(u_bg, col, u_opacity);
      gl_FragColor = vec4(fxFinish(col), 1.0);
    }
  `,

  // 7. Rejilla en perspectiva sutil (AA analítico, sin derivadas)
  shaderGrid: `${SHADER_HEADER}${FX_COMMON}
    void main() {
      float mr = min(u_res.x, u_res.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / mr;
      float hz = 0.12;
      float t = u_time * 0.25;
      float sway = sin(u_time * 0.1) * 0.15 + (u_mouse.x > 0.0 ? (u_mouse.x / u_res.x - 0.5) * 0.4 : 0.0);
      float freq = 2.0 * max(0.4, u_density);

      vec3 col = u_bg;
      float dy = hz - uv.y;
      float glow = exp(-abs(uv.y - hz) * 6.0) * 0.25;

      if (dy > 0.0) {
        float z = 0.35 / dy;
        float wx = (uv.x + sway) * z * freq;
        float wz = (z + t * 3.0) * freq;
        float gx = abs(fract(wx - 0.5) - 0.5);
        float gz = abs(fract(wz - 0.5) - 0.5);
        float aax = z * freq / mr;
        float aaz = z * z * freq / (0.35 * mr);
        float lx = 1.0 - smoothstep(0.0, 1.5 * aax, gx);
        float lz = 1.0 - smoothstep(0.0, 1.5 * aaz, gz);
        float fade = smoothstep(0.0, 0.35, dy);
        float g = max(lx, lz) * fade;
        col = mix(col, mix(u_c1, u_c2, clamp(uv.x + 0.5, 0.0, 1.0)), g * 0.55);
      } else {
        col = mix(col, u_c3, (1.0 - smoothstep(0.0, 0.6, -dy)) * 0.12);
      }

      col = mix(col, u_c2, glow);
      col = mix(u_bg, col, u_opacity);
      gl_FragColor = vec4(fxFinish(col), 1.0);
    }
  `,
};

Object.assign(FRAG_SHADERS, makeExtraShaders(SHADER_HEADER, FX_COMMON));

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
export function BackgroundComponent({ effect = 'shaderMeta', config, className, style}) {
  const mode = Object.prototype.hasOwnProperty.call(FRAG_SHADERS, effect) ? 'webgl' : '2d';

  const canvasRef = useRef(null);
  const configRef = useRef({ ...DEFAULT_CFG, ...config });
  const effectRef = useRef(effect);
  const stateRef = useRef({});
  const mouseRef = useRef({ x: -1, y: -1, active: false });

  useEffect(() => {
    const prev = configRef.current;
    configRef.current = { ...DEFAULT_CFG, ...config };
    // Algunos efectos fijan el color de cada elemento al crearlo.
    if (String(prev.colors) !== String(configRef.current.colors)) stateRef.current = {};
  }, [config]);
  useEffect(() => { effectRef.current = effect; stateRef.current = {}; }, [effect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scaleOf = () => Math.min(1, Math.max(0.2, configRef.current.resolution));
    let rafId = 0;
    let w = 0;
    let h = 0;
    let scale = 0;
    let elapsed = 0;
    let lastRender = performance.now();
    let render = () => {};
    let resizeCanvas = () => {};
    let cleanupGfx = () => {};

    // Estado de la cámara (se conserva al cambiar de efecto dentro del mismo modo de render)
    const cam = { x: 0, y: 0, z: 1, r: 0 };
    let camOn = false;

    const stepCam = (dt, cfg) => {
      const camMode = !reduce && CAMERA_MODES.includes(cfg.camera) ? cfg.camera : 'off';
      const s = Math.min(2, Math.max(0, cfg.cameraStrength ?? 1));
      const cw = canvas.clientWidth || 1;
      const ch = canvas.clientHeight || 1;
      const mo = mouseRef.current;
      const ptr = { active: mo.active && cfg.interactive, x: mo.x / cw, y: mo.y / ch };
      stepCamera(cam, cameraTarget(camMode, s, elapsed, ptr), dt, camMode === 'interactive' ? 3 : 1.6);

      const near = Math.abs(cam.x) + Math.abs(cam.y) + Math.abs(cam.r) + Math.abs(Math.log(cam.z)) < 1e-3;
      if (camMode === 'off' && near) {
        cam.x = 0; cam.y = 0; cam.r = 0; cam.z = 1;
        camOn = false;
      } else {
        camOn = true;
      }
    };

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
        const name = effectRef.current;
        const fn = EFFECTS_2D[name] || EFFECTS_2D.particles;
        const m = mouseRef.current;
        const useCam = camOn && !NO_CAMERA_2D.has(name);
        let mouse = m;

        ctx.save();
        if (useCam) {
          const z = coverZoom(cam, w, h);
          const mm = Math.min(w, h);
          const cx = w / 2;
          const cy = h / 2;
          // Fondo base sin transformar: cubre cualquier esquina que deje la rotación
          ctx.fillStyle = cfg.background;
          ctx.fillRect(0, 0, w, h);
          ctx.translate(cx, cy);
          ctx.scale(z, z);
          ctx.rotate(cam.r);
          ctx.translate(-cx - cam.x * mm, -cy - cam.y * mm);
          if (m.active) {
            const [mx, my] = camToContent(m.x, m.y, cx, cy, mm, cam.x, cam.y, z, cam.r);
            mouse = { x: mx, y: my, active: true };
          }
        }
        fn({ ctx, w, h, t: elapsed, dt, cfg, mouse, state: stateRef.current });
        ctx.restore();
      };
    } else {
      const gl = canvas.getContext('webgl', {
        antialias: false, alpha: false, powerPreference: 'low-power',
      });
      if (!gl) return undefined;

      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

      // Los programas se compilan bajo demanda (solo el efecto activo).
      // Aquí se inyecta la cámara: gl_FragCoord.xy -> fxCam() en todo el shader.
      const programs = {};
      const palette = {};
      const getProgram = (name) => {
        if (name in programs) return programs[name];
        const frag = FRAG_SHADERS[name];
        const prog = frag ? createProgram(gl, frag.replace(/gl_FragCoord\.xy/g, 'fxCam()')) : null;
        programs[name] = prog && {
          prog,
          pos: gl.getAttribLocation(prog, 'a_pos'),
          u: Object.fromEntries(
            ['u_res', 'u_time', 'u_mouse', 'u_density', 'u_opacity', 'u_c1', 'u_c2', 'u_c3', 'u_bg', 'u_cam', 'u_palette', 'u_paletteCount']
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

        // En GL el eje Y va hacia arriba: se invierten pan-y y rotación para que
        // el movimiento se vea igual que en los efectos 2D.
        const k = w / Math.max(1, canvas.clientWidth);
        const m = mouseRef.current;
        let mx = -1;
        let my = -1;
        if (m.active && cfg.interactive) {
          // El ratón se pasa al shader ya en espacio de contenido (inversa de la cámara)
          const [tx, ty] = camToContent(m.x * k, h - m.y * k, w / 2, h / 2, Math.min(w, h), cam.x, -cam.y, cam.z, -cam.r);
          mx = Math.max(0.001, tx); // u_mouse.x <= 0 significa "inactivo" en los shaders
          my = ty;
        }

        gl.uniform2f(u.u_res, w, h);
        gl.uniform1f(u.u_time, elapsed);
        gl.uniform2f(u.u_mouse, mx, my);
        gl.uniform1f(u.u_density, cfg.density);
        gl.uniform1f(u.u_opacity, cfg.opacity);
        gl.uniform4f(u.u_cam, cam.x, -cam.y, cam.z, -cam.r);
        gl.uniform3fv(u.u_c1, hexToRgbNorm(cfg.colors[0]));
        gl.uniform3fv(u.u_c2, hexToRgbNorm(cfg.colors[1] || cfg.colors[0]));
        gl.uniform3fv(u.u_c3, hexToRgbNorm(cfg.colors[2] || cfg.colors[0]));
        gl.uniform3fv(u.u_bg, hexToRgbNorm(cfg.background, [0.035, 0.035, 0.043]));
        if (u.u_palette) {
          updatePalette(gl, palette, cfg.paletteColors ?? cfg.colors);
          gl.uniform1i(u.u_palette, 0);
          gl.uniform1f(u.u_paletteCount, (cfg.paletteColors ?? cfg.colors).length);
        }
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
      if (scaleOf() !== scale) onResize();
      const dt = Math.min(0.1, (now - lastRender) / 1000);
      lastRender = now;
      elapsed += dt * cfg.speed;
      stepCam(dt, cfg);
      render(dt, cfg);
    };
    const start = () => {
      if (reduce || rafId) return;
      lastRender = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(rafId); rafId = 0; };

    // Con movimiento reducido: unos pasos de "calentamiento" y un fotograma final (sin cámara)
    const drawStatic = () => {
      const cfg = configRef.current;
      for (let i = 0; i < 30; i++) { elapsed += 1 / 30; render(1 / 30, cfg); }
    };

   const onResize = () => {
      scale = scaleOf();
      resizeCanvas();
      if (reduce) drawStatic();
      else render(0, configRef.current); // dt = 0: repinta sin avanzar la animación
    };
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
        display: 'block', pointerEvents: 'none', 
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function useBackgroundEffect() {
  return useUiSetting('backgroundFx.effect');
}

export function useBackgroundCamera() {
  return useUiSetting('backgroundFx.camera');
}

// ==============================================================
//   Preferencia del usuario + selectores
// ==============================================================
const LABELS = {
  classic: 'Ninguno', auto: 'Automático',
  particles: 'Partículas', waves: 'Olas', metaballs: 'Metaballs', matrix: 'Matrix',
  starfield: 'Starfield', flowfield: 'Campo de flujo', lissajous: 'Lissajous',
  bokeh: 'Bokeh', grid: 'Rejilla de puntos', aurora: 'Aurora', radar: 'Radar',
  hex: 'Hexágonos', vectorballs: 'Vector balls',
  shaderPlasma: 'Plasma (GPU)', shaderMeta: 'Metaballs (GPU)',
  shaderTunnel: 'Túnel (GPU)', shaderRotozoom: 'Rotozoom (GPU)',
  shaderRays: 'Haces de luz (GPU)', shaderCaustics: 'Cáusticas (GPU)',
  shaderContour: 'Contornos (GPU)', shaderNebula: 'Nebulosa (GPU)',
  shaderGrid: 'Rejilla perspectiva (GPU)',
  shaderBlobs: 'Blobs (GPU)', 
  shaderPalette: 'Metaballs de colores (GPU)',  
  blobs: 'Blobs', 
  textParticles: 'Texto de partículas',
};

const CAMERA_LABELS = {
  off: 'Cámara fija',
  drift: 'Deriva suave',
  director: 'Director (planos)',
  interactive: 'Parallax con ratón',
};

export function BackgroundFXEffectSelect({ className, id, name }) {
  const [pref, set] = useBackgroundEffect();

  const currentLabel = LABELS[pref] || pref;

  const OPTIONS = ['classic', 'auto', ...BACKGROUND_EFFECTS];
  const options = OPTIONS.map((id) => {
    const text = LABELS[id] || id;
    return { value: id, label: id === pref ? currentLabel : text, data: text };
  });

  return (
    <>
      <ComboBox
        id={id || "background-effect"}
        name={name || "background_effect"}
        className={className}
        options={options}
        resolve={(text) => text}
        value={pref}
        onChange={set}
      />
    </>
  );
}

export function BackgroundFXCameraSelect({ className }) {
  const [value, set] = useBackgroundCamera();
  const pref = CAMERA_MODES.includes(value) ? value : DEFAULT_CFG.camera;

  const items = CAMERA_MODES.map((id) => ({
    label: CAMERA_LABELS[id],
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
        aria-label="Cámara del fondo"
      >
        <span className="inline-flex items-center gap-2">
          {CAMERA_LABELS[pref]}
          <ChevronDown className="size-4" />
        </span>
      </Button>
    </MenuTrigger>
  );
}

// ==============================================================
// Componente de la app
// ==============================================================
export default function BackgroundFX({style}) {
  const { showBackground } = useTheme();
  if (!showBackground) return null;
  return <BackgroundLayers style={style} />;
}

function BackgroundLayers({style}) {
  const [fx] = useUiSetting('backgroundFx');
  const { isDark } = useTheme();
  const { effect: pref, autoIntervalMs } = fx;
  const [autoIdx, setAutoIdx] = useState(() => Math.floor(Math.random() * BACKGROUND_EFFECTS.length));

  useEffect(() => {
    if (pref !== 'auto') return undefined;
    const iv = setInterval(() => setAutoIdx((n) => (n + 1) % BACKGROUND_EFFECTS.length), autoIntervalMs);
    return () => clearInterval(iv);
  }, [pref, autoIntervalMs]);

  const id = pref === 'auto'
    ? BACKGROUND_EFFECTS[autoIdx]
    : pref === 'classic' || BACKGROUND_EFFECTS.includes(pref) ? pref : BACKGROUND_EFFECTS[0];

  // `camera` y `cameraStrength` viajan dentro de `fx` y llegan a la config por el spread de `base`
  const config = useMemo(() => {
    const { light, dark, ...base } = fx;
    return { ...base, ...(isDark ? dark : light) };
  }, [fx, isDark]);

  return (
    <>
      {id !== 'classic' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: -1 }} aria-hidden="true">
          <BackgroundComponent effect={id} config={config} style={style}  />
        </div>
      )}
    </>
  );
}
