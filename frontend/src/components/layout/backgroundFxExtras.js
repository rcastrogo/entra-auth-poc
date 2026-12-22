// Efectos extra para BackgroundFX (basados en CreditsScreen y en la paleta de metaballs)

const TAU = Math.PI * 2;

function rgb(hex) {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? [...c].map((x) => x + x).join('') : c.slice(0, 6);
  const n = parseInt(full, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Color que va rotando por la paleta
function cycle(colors, t) {
  const i = Math.floor(t) % colors.length;
  const a = rgb(colors[i]);
  const b = rgb(colors[(i + 1) % colors.length]);
  const k = t - Math.floor(t);
  return a.map((v, j) => v + (b[j] - v) * k);
}

/* ---------- Canvas 2D ---------- */
export const EXTRA_2D = {
  // Metaballs en buffer de baja resolución con anillo transparente
  blobs({ ctx, w, h, t, dt, cfg, mouse, state }) {
    ctx.fillStyle = cfg.background;
    ctx.fillRect(0, 0, w, h);

    const bw = 150;
    const bh = Math.max(40, Math.min(300, Math.round((bw * h) / w)));
    const count = Math.max(4, Math.round(16 * cfg.density));
    if (!state.buf || state.balls.length !== count) {
      state.buf = document.createElement('canvas');
      state.buf.width = bw;
      state.buf.height = bh;
      state.bctx = state.buf.getContext('2d', { willReadFrequently: true });
      state.balls = Array.from({ length: count }, () => ({
        x: Math.random() * bw,
        y: Math.random() * bh,
        vx: (Math.random() - 0.5) * 50,
        vy: (Math.random() - 0.5) * 50,
        r: 8 + Math.random() * 22,
      }));
    }

    const b = state.bctx;
    b.clearRect(0, 0, bw, bh);
    state.balls.forEach((o, i) => {
      o.x += o.vx * dt * cfg.speed;
      o.y += o.vy * dt * cfg.speed;
      if (o.x < 0 || o.x > bw) o.vx = o.x < 0 ? Math.abs(o.vx) : -Math.abs(o.vx);
      if (o.y < 0 || o.y > bh) o.vy = o.y < 0 ? Math.abs(o.vy) : -Math.abs(o.vy);
      const follow = i === 0 && cfg.interactive && mouse.active;
      const x = follow ? (mouse.x / w) * bw : o.x;
      const y = follow ? (mouse.y / h) * bh : o.y;
      const g = b.createRadialGradient(x, y, 1, x, y, o.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      b.fillStyle = g;
      b.beginPath();
      b.arc(x, y, o.r, 0, TAU);
      b.fill();
    });

    const img = b.getImageData(0, 0, bw, bh);
    const d = img.data;
    const [r, g, bl] = cycle(cfg.colors, t * 0.25);
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = bl;
      if (a > 90 && a < 120) d[i + 3] = 0; // el "anillo" característico
    }
    b.putImageData(img, 0, 0);

    ctx.save();
    ctx.globalAlpha = cfg.opacity;
    ctx.drawImage(state.buf, 0, 0, w, h);
    ctx.restore();
  },

  // Partículas que forman un texto, rebotan y se dispersan
  textParticles({ ctx, w, h, t, dt, cfg, mouse, state }) {
    ctx.fillStyle = cfg.background;
    ctx.fillRect(0, 0, w, h);

    const text = cfg.text || 'Credits';
    const key = `${text}|${cfg.density}`;

    const FONT = 400; // resolución del muestreo, no el tamaño en pantalla

    if (state.key !== key) {
      const c = document.createElement('canvas');
      const x = c.getContext('2d', { willReadFrequently: true });
      const font = `bold ${FONT}px Arial`;
      x.font = font;
      c.width = Math.ceil(x.measureText(text).width) + 40;
      c.height = Math.ceil(FONT * 1.3);
      x.font = font; // cambiar el tamaño del canvas reinicia el contexto
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(text, c.width / 2, c.height / 2);
      const data = x.getImageData(0, 0, c.width, c.height).data;
      // el paso crece con la fuente para no multiplicar las partículas
      const step = Math.max(2, Math.round(FONT / 30 / Math.sqrt(cfg.density)));
      state.pts = [];
      for (let py = 0; py < c.height; py += step) {
        for (let px = 0; px < c.width; px += step) {
          if (data[(py * c.width + px) * 4 + 3] > 128) {
            state.pts.push({
              tx: px - c.width / 2, ty: py - c.height / 2,
              x: Math.random() * w, y: Math.random() * h,
              rx: Math.random(), ry: Math.random(),
              k: 4 + Math.random() * 3, // llegan antes a su sitio
            });
          }
        }
      }
      state.textW = c.width;
      state.step = step;
      state.key = key;
    }

    // margen en cada lado: 0.15 = 15 %
    const pad = cfg.padding ?? 0.15;
    const areaW = w * (1 - 2 * pad);
    const areaH = h * (1 - 2 * pad);
    const scale = Math.min(areaW / state.textW, areaH / FONT);

    // Fases del ciclo (segundos), configurables desde cfg
    const formSeconds = cfg.textFormSeconds ?? 1.5;       // se forma el texto
    const holdSeconds = cfg.textHoldSeconds ?? 1;         // quieto para leerlo
    const bounceCount = cfg.textBounces ?? 2;             // número de rebotes
    const bounceSeconds = cfg.textBounceSeconds ?? 1.4;   // duración de cada rebote
    const scatterSeconds = cfg.textScatterSeconds ?? 1;   // dispersión

    const bounceTotal = bounceCount * bounceSeconds;
    const phase = t % (formSeconds + holdSeconds + bounceTotal + scatterSeconds);
    const bounceTime = phase - formSeconds - holdSeconds;
    const scatter = bounceTime >= bounceTotal;
    const u = bounceTime > 0 && !scatter ? (bounceTime % bounceSeconds) / bounceSeconds : 0;
    const jump = Math.min(h * 0.2, Math.max(0, (areaH - FONT * scale) / 2));
    const cy = h / 2 - 4 * u * (1 - u) * jump;  

    const size = Math.max(1.5, state.step * scale * 0.55);

    ctx.save();
    ctx.globalAlpha = cfg.opacity;
    ctx.fillStyle = `rgb(${cycle(cfg.colors, t * 0.25).join(',')})`;
    for (const p of state.pts) {
      const gx = scatter ? p.rx * w : w / 2 + p.tx * scale;
      const gy = scatter ? p.ry * h : cy + p.ty * scale;
      const e = 1 - Math.exp(-p.k * dt * cfg.speed);
      p.x += (gx - p.x) * e;
      p.y += (gy - p.y) * e;
      if (cfg.interactive && mouse.active) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 80) {
          p.x += (dx / dist) * (80 - dist) * 0.2;
          p.y += (dy / dist) * (80 - dist) * 0.2;
        }
      }
      ctx.fillRect(p.x, p.y, size, size);
    }
    ctx.restore();
  },
};

/* ---------- WebGL ---------- */
export const makeExtraShaders = (HEADER, COMMON) => ({
  shaderBlobs: `${HEADER}${COMMON}
    void main() {
      float m = min(u_res.x, u_res.y);
      vec2 asp = u_res / m;
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / m;
      float field = 0.0;
      int count = int(clamp(16.0 * u_density, 4.0, 24.0));
      for (int i = 0; i < 24; i++) {
        if (i >= count) break;
        float fi = float(i);
        // rebote triangular dentro de la pantalla
        vec2 ph = vec2(fxHash(vec2(fi, 1.0)), fxHash(vec2(fi, 2.0)));
        vec2 sp = 0.03 + 0.07 * vec2(fxHash(vec2(fi, 3.0)), fxHash(vec2(fi, 4.0)));
        vec2 c = (abs(fract(ph + u_time * sp) * 2.0 - 1.0) - 0.5) * asp;
        if (i == 0 && u_mouse.x > 0.0) c = (u_mouse - 0.5 * u_res) / m;
        float r = 0.08 + 0.14 * fxHash(vec2(fi, 5.0));
        float q = max(0.0, 1.0 - length(uv - c) / r);
        field += q * (1.0 - field); // misma acumulación que el alfa en 2D
      }
      float ring = smoothstep(0.34, 0.36, field) * (1.0 - smoothstep(0.46, 0.48, field));
      float k = field * (1.0 - ring);
      float t = mod(u_time * 0.25, 3.0);
      vec3 tint = t < 1.0 ? mix(u_c1, u_c2, t)
                : (t < 2.0 ? mix(u_c2, u_c3, t - 1.0) : mix(u_c3, u_c1, t - 2.0));
      vec3 col = mix(u_bg, tint, k * u_opacity);
      gl_FragColor = vec4(fxFinish(col), 1.0);
    }
  `,

  // Metaballs con un color por bola (textura de paleta N x 1)
  shaderPalette: `${HEADER}${COMMON}
    uniform sampler2D u_palette;
    uniform float u_paletteCount;
    vec3 paletteColor(float idx) {
      float u = (mod(idx, u_paletteCount) + 0.5) / u_paletteCount;
      return texture2D(u_palette, vec2(u, 0.5)).rgb;
    }
    void main() {
      float m = min(u_res.x, u_res.y);
      vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / m;
      int count = int(clamp(floor(10.0 * u_density), 4.0, 32.0));
      float field = 0.0;
      vec3 sum = vec3(0.0);
      float total = 0.0;
      for (int i = 0; i < 32; i++) {
        if (i >= count) break;
        float fi = float(i);
        float ang = u_time * (0.28 + 0.04 * mod(fi, 7.0)) + fi * 2.39996;
        vec2 c = vec2(cos(ang) * (0.24 + 0.12 * sin(fi * 1.7 + u_time * 0.2)),
                      sin(ang * 1.27) * (0.22 + 0.11 * cos(fi * 1.3)));
        if (i == 0 && u_mouse.x > 0.0) c = mix(c, (u_mouse - 0.5 * u_res) / m, 0.35);
        float r = 0.065 + 0.025 * sin(u_time * 1.3 + fi * 1.9);
        vec2 d = p - c;
        float pot = r * r / (dot(d, d) + 0.0008);
        field += pot;
        float wgt = pow(pot, 2.5);
        sum += paletteColor(fi) * wgt;
        total += wgt;
      }
      float mask = smoothstep(1.15, 1.55, field);
      vec3 ball = total > 0.0001 ? sum / total : paletteColor(0.0);
      float rim = smoothstep(1.15, 1.35, field) - smoothstep(1.45, 2.2, field);
      ball += vec3(0.18) * max(rim, 0.0);
      gl_FragColor = vec4(fxFinish(mix(u_bg, ball, mask * u_opacity)), 1.0);
    }
  `,
});

/** Crea o actualiza la textura N x 1 con los colores (NPOT válido: CLAMP + NEAREST). */
export function updatePalette(gl, palette, colors) {
  const key = String(colors);
  if (palette.key === key) {
    gl.bindTexture(gl.TEXTURE_2D, palette.tex);
    return;
  }
  palette.key = key;
  palette.tex = palette.tex || gl.createTexture();
  const data = new Uint8Array(colors.flatMap((c) => [...rgb(c), 255]));
  gl.bindTexture(gl.TEXTURE_2D, palette.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, colors.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
}
