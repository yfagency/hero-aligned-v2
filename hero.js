// ---------------------------------------------------------------------------
// YF hero — chaos → alignment → logo. Token-chrome display always on.
//
// Scroll timeline (prog 0→1):
//   0.00–…      CHAOS: tactics pop/emerge on the token-chrome field (always on)
//   0.05–0.34   the yellow spine GROWS; tactics pull into a DNA double helix
//   0.34–…      aligned helix keeps rotating on its own; DEPTH-FOG makes beads
//               shrink + fade out to the back, reappear at the front (smooth)
//   0.40–0.62   camera flies IN, following the spine (3D)
//   0.62–0.85   settles to a SIDE view travelling along the spine
//   0.85–1.00   resolves to the LOGO: tactics melt into fog, the spine settles
//               to the slash at the right size + tilt, then Y & F appear (solid)
// No intro 45° gimmick. Real 3D (yaw/pitch/perspective/depth-sort). No WebGL.
// ---------------------------------------------------------------------------

(function () {
  "use strict";

  const GRY = "rgba(20,18,14,";
  const INK = [20, 18, 14], BG = [242, 240, 234];
  function yel(al) { return "rgba(235,178,12," + al + ")"; }
  const REST_LIGHT = [228, 226, 219], REST_DARK = [172, 168, 158];
  const YELLOW = [235, 178, 12];
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  function rgb(c) { return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
  function rgba(c, a) { return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
  function mixColor(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
  function outBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function hash01(a, b) { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function rand(s) { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); }

  // ---- token-chrome display (always on) -------------------------------------
  const AMBIENT = 0.4, GAIN = 1.5, TMAX = 0.7;
  const LX = 0.436, LY = 0.727, LZ = 0.530, SLOPE = 4.2, TIME_SPEED = 0.0026;
  const PEAK_THRESH = 0.68, PEAK_MAX = 0.88, PEAK_MIX = 0.6, SPARKLE_CUT = 0.82;
  const WAVES = [[0.070, 1.00, 0.35, 1.00, 0.14], [0.050, -0.50, 1.00, 0.90, 0.10], [0.130, 0.80, -0.50, 0.45, 0.20], [0.095, 0.25, 0.95, 0.60, 0.17]];
  function surfaceLuma(x, y, t) {
    let dhx = 0, dhy = 0;
    for (let i = 0; i < WAVES.length; i++) { const w = WAVES[i]; const phase = (x * w[1] + y * w[2]) * w[0] + t * w[4]; const c = Math.cos(phase) * w[3] * w[0]; dhx += c * w[1]; dhy += c * w[2]; }
    let nx = -dhx * SLOPE, ny = -dhy * SLOPE, nz = 1; const il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= il; ny *= il; nz *= il;
    const ndl = nx * LX + ny * LY + nz * LZ; return AMBIENT + (1 - AMBIENT) * (ndl > 0 ? ndl : 0);
  }
  const tokenNames = Object.keys(TOKENS_DATA);
  const tokens = tokenNames.map((n) => { const p = new Path2D(); for (const d of TOKENS_DATA[n]) p.addPath(new Path2D(d)); return p; });
  const NT = tokens.length;
  const CW = [[0.017, 1.0, 0.24], [0.011, -0.55, 1.0], [0.026, 0.62, -0.71]];
  function clusterField(x, y) { let v = 0; for (const [f, ax, ay] of CW) v += Math.sin(x * f * ax + y * f * ay + f * 91.7); return v / CW.length; }

  // ---- solutions → tactics (serialized as the umbrella) ----------------------
  const SOLS = ["BRANDING", "CROSS-BORDER", "CONTENT", "DIGITAL", "CAMPAIGN", "EVENTS", "OPERATIONS"];
  const GROUPS = [
    ["Brand positioning", "Visual identity", "Messaging framework", "Naming", "Brand OS foundation"],
    ["Market entry", "Localization", "Bilingual system", "Go-to-market", "Cultural adaptation"],
    ["Content strategy", "Editorial framework", "Film & video", "Thought leadership", "Social programming"],
    ["Website & IA", "UX/UI design", "Webflow build", "Conversion", "Analytics"],
    ["Campaign strategy", "Creative concept", "Media planning", "Cross-channel", "Measurement"],
    ["Event strategy", "Spatial design", "Production", "XR experience", "Post-event residue"],
    ["Governance", "Brand OS docs", "Playbooks", "SOPs", "Change management"],
  ];
  const NS = SOLS.length, TURNS = 2.6, SPIN = 0.00058;
  const beads = []; const solCenterU = []; let gi = 0;
  for (let s = 0; s < NS; s++) {
    const g = GROUPS[s], c = g.length; solCenterU[s] = (s + 0.5) / NS;
    for (let j = 0; j < c; j++) {
      const u = (s + (j + 0.5) / c) / NS;
      beads.push({ i: gi, s, j, u, strand: gi % 2, name: g[j], sx: 0, sy: 0, bz: 0.72 + 0.56 * hash01(gi + 1, gi * 2 + 3), pop: hash01(gi + 5, gi + 9), period: 950 + 1500 * hash01(gi + 11, gi + 4) });
      gi++;
    }
  }
  const NB = beads.length;

  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0, lastW = -1, lastH = -1, cx = 0;
  let midY = 0, amp = 0, spineLen = 0, focal = 0, D0 = 0, S = 1;
  const TARGET_CELL = 11; let mcols = 0, mrows = 0, mcell = 0, seed = null;

  const stageEl = document.querySelector(".hero-stage");
  const cueEl = document.getElementById("scroll-cue");
  let alignedClass = null;
  function setAligned(on) { if (alignedClass === on) return; alignedClass = on; if (stageEl) stageEl.classList.toggle("is-aligned", on); }

  function resize() {
    const w = Math.max(1, canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 0);
    const h = Math.max(1, canvas.clientHeight || (canvas.parentElement && canvas.parentElement.clientHeight) || 0);
    if (Math.abs(w - lastW) < 0.5 && Math.abs(h - lastH) < 0.5) return;
    lastW = w; lastH = h;
    W = w; H = h; cx = W * 0.5; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    midY = H * 0.42;
    amp = Math.min(H * 0.22, W * 0.145);
    spineLen = W * 0.84; focal = spineLen; D0 = spineLen * 0.62; S = (focal + D0) / focal;
    mcols = Math.max(1, Math.round(W / TARGET_CELL)); mrows = Math.max(1, Math.round(H / TARGET_CELL)); mcell = W / mcols;
    seed = new Int32Array(mcols * mrows);
    for (let ry = 0; ry < mrows; ry++) for (let rx = 0; rx < mcols; rx++) { const v = (clusterField(rx, ry) + 1) / 2; let idx = Math.floor(v * NT); if (idx >= NT) idx = NT - 1; if (idx < 0) idx = 0; seed[ry * mcols + rx] = idx; }
    beads.forEach((b, idx) => { b.sx = W * 0.08 + W * 0.84 * rand(idx * 1.3 + 1); b.sy = H * 0.05 + H * 0.66 * rand(idx * 2.7 + 3); });
  }
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(resize)); ro.observe(canvas.parentElement || canvas); }

  // ---- 3D camera: yaw/pitch + radial OFFSET (fly inside, off the spine) ------
  let cosY = 1, sinY = 0, cosP = 1, sinP = 0, travel = 0, cosR = 1, sinR = 0;
  let offY = 0, offZ = 0;                 // camera radial offset from the spine
  function setCamera(yaw, pitch, roll) {
    cosY = Math.cos(yaw); sinY = Math.sin(yaw); cosP = Math.cos(pitch); sinP = Math.sin(pitch);
    cosR = Math.cos(roll); sinR = Math.sin(roll);
  }
  function proj(Xw, Yw, Zw) {
    const X = Xw - travel, Y = Yw - offY, Z = Zw - offZ;
    const x1 = X * cosY + Z * sinY;
    const z1 = -X * sinY + Z * cosY;
    const y2 = Y * cosP - z1 * sinP;
    const z2 = Y * sinP + z1 * cosP;
    const pf = focal / (focal + D0 + z2);
    const sx = x1 * pf * S, sy = y2 * pf * S;
    return { X: cx + sx * cosR - sy * sinR, Y: midY + sx * sinR + sy * cosR, pf, z2 };
  }
  let ampE = 0;   // effective helix radius (condenses toward the logo at the end)
  function helixW(u, strand, spin) { const Xw = (u - 0.5) * spineLen, ph = u * TURNS * TAU + strand * Math.PI + spin; return [Xw, ampE * Math.sin(ph), ampE * Math.cos(ph)]; }

  // ---- scroll driver (smoothed) ---------------------------------------------
  const track = document.getElementById("hero");
  let scrollTarget = 0;
  function readScroll() {
    const rangeTop = track.offsetTop, range = track.offsetHeight - window.innerHeight;
    if (range <= 0) { scrollTarget = 0; return; }
    const p = (window.scrollY - rangeTop) / range;
    scrollTarget = clamp01(p);
    if (cueEl) cueEl.style.opacity = clamp01(1 - p * 12).toFixed(2);
  }
  window.addEventListener("scroll", readScroll, { passive: true });

  function drawTok(px, py, size, style, idx) { ctx.save(); const sc = size / 1000; ctx.translate(px, py); ctx.scale(sc, sc); ctx.translate(-500, -500); ctx.fillStyle = style; ctx.fill(tokens[idx % NT], "evenodd"); ctx.restore(); }

  // ---- the real logo Y & F, stroked to the exact brand geometry --------------
  // (normalized from "Logo Extra Thin.svg": unit = letter HEIGHT, origin = its
  //  visual centre; y+ is down. Same stroke weight as the spine.)
  function drawY(x, y, s, lw, col) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y + 0.50 * s); ctx.lineTo(x, y);                       // stem up to junction
    ctx.lineTo(x - 0.365 * s, y - 0.50 * s);                            // left arm
    ctx.moveTo(x, y); ctx.lineTo(x + 0.365 * s, y - 0.50 * s);          // right arm
    ctx.stroke();
  }
  function drawF(x, y, s, lw, col) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 0.296 * s, y - 0.50 * s); ctx.lineTo(x - 0.296 * s, y + 0.50 * s); // stem
    ctx.moveTo(x - 0.296 * s, y - 0.50 * s); ctx.lineTo(x + 0.303 * s, y - 0.50 * s); // top arm
    ctx.moveTo(x - 0.296 * s, y - 0.06 * s); ctx.lineTo(x + 0.144 * s, y - 0.06 * s); // mid arm
    ctx.stroke();
  }

  let prog = 0, last = performance.now();
  const render = new Array(NB);

  function frame(now) {
    const dt = Math.min(now - last, 50); last = now;
    prog += (scrollTarget - prog) * Math.min(1, dt * 0.010);
    const p = prog < 0.0005 ? 0 : prog;
    const spin = now * SPIN;

    // ---- master timeline (v2: one continuous flight) ----
    const grow = smooth(seg(p, 0.05, 0.22));                 // the 45° spine grows in
    const assemble = smooth(seg(p, 0.08, 0.46));             // helix builds AS we fly in
    const aligned = smooth(seg(p, 0.28, 0.46));              // fog / rotation regime
    // ---- logo-assembly ending ----
    const logoForm = smooth(seg(p, 0.80, 0.92));
    const logoShrink = smooth(seg(p, 0.92, 1.0));
    const strandDim = smooth(seg(p, 0.74, 0.92));
    const spineInk = smooth(seg(p, 0.82, 0.96));
    const letterA = logoForm;
    const sysScale = 1 - 0.35 * logoShrink;
    const tacticsA = 1 - 0.12 * logoShrink;
    ampE = amp * sysScale;
    let drawnHalf = 0.03 + 0.97 * grow;
    drawnHalf = drawnHalf * (1 - logoForm) + 0.22 * logoForm;

    // ---- CAMERA PATH: interior fly-in → comet fly-out → resolve -------------
    const flyIn = smooth(seg(p, 0.14, 0.36));    // enter & go inside
    const flyOut = smooth(seg(p, 0.52, 0.72));   // pull out to the exterior comet
    const resolve = smooth(seg(p, 0.74, 0.90));  // settle to the front logo view
    const wIn = flyIn * (1 - flyOut);            // interior weight
    const wOut = flyOut * (1 - resolve);         // comet weight
    const roll = -45 * D2R;                      // everything on the 45°
    const yaw = 1.30 * wIn + 0.34 * wOut;        // inside: look down spine; comet: 3/4; resolve: front(0)
    const pitch = -0.12 * wIn;                   // slight up-the-spine tilt inside
    const camPhi = spin * 0.55 + p * 3.0;        // the offset slowly orbits → we bank through the gap
    const offR = amp * 0.62 * wIn;               // inside, between spine and the helix wall
    offY = offR * Math.sin(camPhi); offZ = offR * Math.cos(camPhi);
    travel = smooth(seg(p, 0.16, 0.66)) * (1 - resolve) * spineLen * 0.46; // move along the spine, return for logo

    setAligned(p > 0.36 && p < 0.86);
    setCamera(yaw, pitch, roll);
    const uiS = Math.max(0.62, Math.min(1.2, W / 1000));
    ctx.clearRect(0, 0, W, H);

    // ---- token-chrome display — ALWAYS ON (the stage) -----------------------
    {
      const tb = now * TIME_SPEED, calm = 1 - 0.44 * aligned; // sits back a touch when the helix leads (keep it light)
      for (let ry = 0; ry < mrows; ry++) {
        for (let rx = 0; rx < mcols; rx++) {
          const luma = surfaceLuma(rx, ry, tb), rawTone = (1 - luma) * GAIN, tone = Math.min(rawTone, TMAX);
          const size = tone * mcell;
          if (size > 0.4) {
            let color = mixColor(REST_LIGHT, REST_DARK, tone);
            const peakT = clamp01((rawTone - PEAK_THRESH) / (PEAK_MAX - PEAK_THRESH));
            if (peakT > 0) { const sparkle = hash01(rx * 1.7 + 0.5, ry * 2.3 + 1.1); const keep = sparkle > SPARKLE_CUT ? 1 : 0.08; color = mixColor(color, YELLOW, Math.pow(peakT, 1.6) * PEAK_MIX * keep); }
            ctx.globalAlpha = 0.42 * calm;
            drawTok((rx + 0.5) * mcell, (ry + 0.5) * mcell, size, rgb(color), seed[ry * mcols + rx]);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // ---- the spine (grows; yellow → ink slash at the very end) --------------
    const uLo = 0.5 - 0.5 * drawnHalf, uHi = 0.5 + 0.5 * drawnHalf;
    const spineCol = mixColor(YELLOW, INK, spineInk);
    if (grow > 0.01 || logoForm > 0) {
      const segs = 64;
      ctx.strokeStyle = rgba(spineCol, ((0.5 + 0.4 * grow) * (1 - 0.92 * logoForm)).toFixed(3)); ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) { const u = uLo + (uHi - uLo) * (i / segs); const q = proj((u - 0.5) * spineLen, 0, 0); if (i === 0) ctx.moveTo(q.X, q.Y); else ctx.lineTo(q.X, q.Y); }
      ctx.stroke();
    }

    // ---- double helix strands + rungs (fade out into fog at the end) --------
    if (assemble > 0.02 && ampE > 1) {
      // helix LINES dim toward the end (tactics keep rotating), so keep it light
      const STEPS = 150, ae = smooth(assemble) * (1 - 0.86 * strandDim);
      const fden = 4 * ampE;
      for (let i = 0; i <= STEPS; i += 5) {
        const u = clamp01(i / STEPS);
        const A = proj(...helixW(u, 0, spin)), B = proj(...helixW(u, 1, spin));
        const dd = clamp01(0.5 - (A.z2 + B.z2) / fden);
        ctx.strokeStyle = yel((0.04 + 0.12 * dd) * ae); ctx.lineWidth = 0.6 + 0.7 * dd;
        ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke();
      }
      for (let st = 0; st < 2; st++) {
        let prev = proj(...helixW(0, st, spin));
        for (let i = 1; i <= STEPS; i++) {
          const u = i / STEPS, cur = proj(...helixW(u, st, spin));
          const dd = clamp01(0.5 - (prev.z2 + cur.z2) / fden);
          ctx.strokeStyle = GRY + ((0.07 + 0.28 * dd) * ae).toFixed(3) + ")"; ctx.lineWidth = 0.6 + 1.4 * dd;
          ctx.beginPath(); ctx.moveTo(prev.X, prev.Y); ctx.lineTo(cur.X, cur.Y); ctx.stroke(); prev = cur;
        }
      }
    }

    // ---- beads: pop/emerge → helix; DEPTH-FOG shrink+fade back/front ---------
    const scatterW = (1 - smooth(assemble));
    for (let k = 0; k < NB; k++) {
      const b = beads[k];
      const aeRaw = clamp01((assemble - b.u * 0.12) / 0.88);
      const ae = assemble >= 0.999 ? 1 : outBack(aeRaw);
      const hp = proj(...helixW(b.u, b.strand, spin));
      const drift = 1 - clamp01(ae);
      const dx = Math.cos(now * 0.0004 + b.i * 1.3) * W * 0.013 * drift;
      const dy = Math.sin(now * 0.0005 + b.i * 1.7) * H * 0.028 * drift;
      const bx = b.sx + dx, by = b.sy + dy;
      const x = bx + (hp.X - bx) * ae, y = by + (hp.Y - by) * ae;
      const d = clamp01(0.5 - hp.z2 / (2 * ampE));
      // chaos: pop IN (fresh, overshoot) → hold → pop OUT (shrink + fade), staggered
      let popS = 1, popA = 1;
      if (scatterW > 0.02) {
        const t = ((now + b.pop * 5000) % b.period) / b.period;
        let s2, al;
        if (t < 0.14) { const x = t / 0.14; s2 = 0.15 + 0.85 * outBack(x); al = x; }
        else if (t < 0.66) { s2 = 1; al = 1; }
        else { const x = (t - 0.66) / 0.34; s2 = 1 - 0.85 * x; al = 1 - 0.92 * x; }
        popS = 1 + (s2 - 1) * scatterW;
        popA = 1 - (1 - al) * scatterW;
      }
      render[k] = { b, x, y, z2: hp.z2, pf: hp.pf, d, ae: clamp01(ae), popS, popA };
    }
    render.sort((p1, q1) => q1.z2 - p1.z2);   // far → near

    // logo painter — drawn AT SPINE DEPTH (z2≈0): near tactics pass IN FRONT,
    // far tactics stay BEHIND. Y first, then F. Ink. Restrained.
    let logoDrawn = false;
    function paintLogo() {
      if (letterA <= 0.02) return;
      const L = H * 0.062;                          // small logo slash half-length (~50% smaller)
      const slashG = clamp01(letterA / 0.5);        // slash draws OUT from center first
      const Ya = clamp01((letterA - 0.46) / 0.30);  // then Y
      const Fa = clamp01((letterA - 0.64) / 0.36);  // then F completes it
      const lw = 1.7;
      const h = L * slashG * 0.7071;                // slash grows from center along the 45°
      ctx.strokeStyle = rgba(INK, 0.98); ctx.lineWidth = lw; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx - h, midY + h); ctx.lineTo(cx + h, midY - h); ctx.stroke();
      const sz = L * 0.46, off = L * 0.60 * 0.7071; // Y & F at brand positions
      if (Ya > 0.02) drawY(cx - off, midY - off, sz, lw, rgba(INK, (0.98 * Ya).toFixed(3)));
      if (Fa > 0.02) drawF(cx + off, midY + off, sz, lw, rgba(INK, (0.98 * Fa).toFixed(3)));
    }

    ctx.textBaseline = "middle";
    const nameFont = "500 " + Math.max(8, 9.5 * uiS).toFixed(1) + "px 'SF Mono', ui-monospace, Menlo, monospace";
    const recede = 1 - 0.42 * logoShrink;  // the whole build dims behind the winning logo
    for (let k = 0; k < render.length; k++) {
      const r = render[k], b = r.b;
      if (tacticsA <= 0.01) break;
      if (!logoDrawn && r.z2 < 0) { paintLogo(); logoDrawn = true; }  // cross the spine plane
      const depthA = r.ae < 0.02 ? 0.62 : r.d;
      // DEPTH FOG: front bigger/opaque, back smaller/fainter (kept present, not gone)
      const fog = 1 - aligned * (1 - (0.16 + 0.84 * smooth(depthA)));
      const perspK = r.ae < 0.02 ? 1 : (0.6 + 1.0 * (r.pf - 0.5));
      const rr = Math.max(1.5, 3.1 * uiS) * b.bz * (0.42 + 0.82 * depthA) * perspK * r.popS;
      const fillA = clamp01((r.ae - 0.1) / 0.5);
      const A = tacticsA * fog * r.popA * recede;
      ctx.lineWidth = 1.2 * (0.7 + 0.6 * depthA);
      ctx.strokeStyle = r.ae > 0.5 ? yel(((0.42 + 0.48 * depthA) * A).toFixed(3)) : GRY + (0.5 * (0.55 + 0.45 * depthA) * A).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(0.8, rr), 0, TAU); ctx.stroke();
      if (fillA > 0.01) { ctx.fillStyle = yel((0.9 * fillA * (0.5 + 0.5 * depthA) * A).toFixed(3)); ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(0.5, rr - 0.7), 0, TAU); ctx.fill(); }
      // names: scattered → all; aligned → front hemisphere (more tactics readable)
      const nameScatter = clamp01(1 - r.ae * 2.0) * 0.5;
      const nameAligned = r.ae > 0.5 ? clamp01((r.d - 0.3) / 0.45) * 0.5 : 0;
      const nameA = Math.max(nameScatter, nameAligned) * A * (1 - logoShrink); // fade text for a clean logo
      if (nameA > 0.04) {
        ctx.font = nameFont; ctx.fillStyle = GRY + nameA.toFixed(3) + ")";
        const nW = ctx.measureText(b.name).width, gap = rr + 5;
        if (r.x + gap + nW > W - 3) { ctx.textAlign = "right"; ctx.fillText(b.name, r.x - gap, r.y); }
        else { ctx.textAlign = "left"; ctx.fillText(b.name, r.x + gap, r.y); }
      }
    }
    if (!logoDrawn) paintLogo();   // (all tactics behind the logo)

    // ---- solution labels anchored to clusters, orbiting (fog-aware) ----------
    if (assemble > 0.25 && tacticsA > 0.02) {
      ctx.font = "700 " + Math.max(10, 13 * uiS).toFixed(1) + 'px "Helvetica Neue", Arial, sans-serif';
      ctx.textBaseline = "middle"; ctx.textAlign = "center";
      for (let s = 0; s < NS; s++) {
        const uC = solCenterU[s], ph = uC * TURNS * TAU + spin;
        const lp = proj((uC - 0.5) * spineLen, ampE * 1.24 * Math.sin(ph), ampE * 1.24 * Math.cos(ph));
        const d = clamp01(0.5 - lp.z2 / (2 * ampE));
        const la = clamp01((d - 0.4) / 0.4) * smooth(seg(assemble, 0.25, 0.6)) * tacticsA * (1 - logoShrink);
        if (la <= 0.02) continue;
        ctx.fillStyle = yel((0.8 * la).toFixed(3));
        ctx.fillText(SOLS[s], lp.X, lp.Y);
      }
    }

    requestAnimationFrame(frame);
  }

  resize();
  readScroll();
  requestAnimationFrame(frame);
})();
