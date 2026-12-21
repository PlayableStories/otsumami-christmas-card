/*
  THE REGULAR — a Christmas card for Otsumami Japan
  =================================================
  An interactive comic: make one regular katsudon, carefully, on a cold winter evening.
  Seven panels appear one after another down a vertical strip:

    1  Cold street, the order    tap Chicken or Aubergine
    2  Into the oil              hold to lower the cutlet, tap to lift it out when golden
    3  Chop                      swipe (or tap) to cut it into strips
    4  The pan                   drag the katsu in, then hold to drizzle the egg
    5  Lid on, wait              put the lid on, then just wait: the message appears in the steam
    6  Onto the rice             tip the pan onto the rice, tap to add toppings
    7  The handover              tap the bowl to take it

  Nothing can fail. Every step finishes on its own a few seconds after the player starts it.
  "Warmth" (cold blue → amber, more steam) is the only progress you see.

  ART: every drawing comes from one function in the ART object below. Each returns SVG
  markup drawn around its own origin (0,0). To swap in rendered art later, replace a
  function's body with an <image href="assets/…"> of the same size and position;
  the game logic only finds things by their class names, never by how they are drawn.
*/

function startGame(stage, cardComplete) {
  "use strict";

  /* ---------- setup ---------- */
  const CARD = window.CARD || {};
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The recipient's name, read the same way shell.js reads it. Always used as text, never HTML.
  const toName = ((new URLSearchParams(location.search).get("to") || "").trim().slice(0, 40)) ||
                 ((CARD.defaults && CARD.defaults.to) || "friend");
  const lidMessage = CARD.lidMessage ||
    "The best things take a little time. Thank you for being one of our regulars this year.";

  const state = { kind: "chicken", warmth: 0, finished: false };
  let alive = true;

  // Timers and animation frames we can stop when the card ends.
  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms);
    timers.add(t);
    return t;
  };
  const cancel = t => { clearTimeout(t); timers.delete(t); };

  // One animation loop. The current panel can put a tick(dt) function here.
  let tickFn = null, raf = 0, last = 0;
  function loop(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (tickFn) tickFn(dt);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = t => Math.max(0, Math.min(1, t));
  function mixHex(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = s => [(s >> 16) & 255, (s >> 8) & 255, s & 255];
    const [r1, g1, b1] = ch(pa), [r2, g2, b2] = ch(pb);
    const h = v => Math.round(v).toString(16).padStart(2, "0");
    return "#" + h(lerp(r1, r2, t)) + h(lerp(g1, g2, t)) + h(lerp(b1, b2, t));
  }

  /* ---------- styles (all class names start with ot-) ---------- */
  const style = document.createElement("style");
  style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Yuji+Syuku&display=swap');
    .ot-strip { --ink:#1b1a1a; --paper:#faf6ee; --sun-red:#c8281e; --indigo:#1f3a6b;
      --katsu:#d9973a; --egg:#f2c94c; --onion:#6aa84f; --ginger:#e8697d; --cold:#9fb8d6; --warm:#f3b35c;
      --w:0;
      position:absolute; inset:0; overflow-y:auto; overflow-x:hidden; -webkit-overflow-scrolling:touch;
      padding:14px 12px 40px; box-sizing:border-box;
      background: color-mix(in srgb, var(--cold) calc((1 - var(--w)) * 55%), color-mix(in srgb, var(--warm) calc(var(--w) * 60%), var(--paper)));
      transition: background 1.6s ease; font: 16px/1.4 Nunito, system-ui, sans-serif; color: var(--ink); }
    .ot-strip.ot-rm { scroll-behavior:auto; }
    .ot-defs { position:absolute; width:0; height:0; overflow:hidden; }
    .ot-panel { position:relative; margin:0 auto 14px; max-width:480px; border:4px solid var(--ink);
      border-radius:3px 6px 4px 5px; overflow:hidden; background:var(--paper);
      box-shadow: 3px 4px 0 rgba(27,26,26,.25);
      opacity:0; transform: translateY(18px); transition: opacity .7s ease, transform .7s ease; }
    .ot-panel.ot-in { opacity:1; transform:none; }
    .ot-panel:nth-child(even) { border-radius:5px 3px 6px 4px; }
    .ot-panel svg { display:block; width:100%; height:auto; touch-action:auto; user-select:none; -webkit-user-select:none; }
    .ot-panel.ot-live svg { touch-action:none; cursor:pointer; }
    .ot-tint { position:absolute; inset:0; pointer-events:none; mix-blend-mode:multiply; transition: background 1.4s ease;
      background: color-mix(in srgb, var(--cold) calc((1 - var(--pw, 0)) * 45%), color-mix(in srgb, var(--warm) calc(var(--pw, 0) * 38%), transparent)); }
    .ot-grain { position:absolute; inset:0; pointer-events:none; opacity:.22; mix-blend-mode:multiply;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .38 0 0 0 0 .3 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E"); }
    .ot-cap { position:absolute; left:8px; top:8px; max-width:68%; background:var(--paper); border:2.5px solid var(--ink);
      padding:4px 9px 5px; font: 15px/1.25 'Yuji Syuku', Caveat, Georgia, serif; z-index:3;
      box-shadow: 2px 2px 0 rgba(27,26,26,.2); }
    .ot-bubble { position:absolute; right:8px; top:12px; max-width:42%; background:#fff; border:3px solid var(--ink);
      border-radius: 22px 22px 22px 6px; padding:8px 11px 9px; font: 15px/1.3 'Yuji Syuku', Caveat, Georgia, serif; z-index:3;
      opacity:0; transform: scale(.8); transform-origin: 0 100%; transition: opacity .5s ease .3s, transform .5s ease .3s; }
    .ot-in .ot-bubble { opacity:1; transform:none; }
    .ot-choices { display:flex; gap:10px; justify-content:center; padding:10px 10px 14px; background:var(--paper);
      border-top:3px solid var(--ink); position:relative; z-index:3; }
    .ot-choice { min-height:48px; padding:8px 16px; border:3px solid var(--ink); border-radius:6px; background:#fff;
      font: 700 16px/1.1 Nunito, system-ui, sans-serif; color:var(--ink); cursor:pointer; box-shadow: 2px 3px 0 var(--ink); }
    .ot-choice:focus-visible { outline:3px solid var(--sun-red); outline-offset:2px; }
    .ot-choice[aria-pressed=true] { background:var(--sun-red); color:#fff; }
    .ot-choice:disabled { cursor:default; }
    .ot-hint { position:absolute; z-index:4; pointer-events:none; transform:translate(-50%,-50%);
      display:flex; flex-direction:column; align-items:center; gap:2px; transition: opacity .4s ease; }
    .ot-hint i { width:34px; height:34px; border-radius:50%; border:3px solid var(--sun-red); background: rgba(250,246,238,.55);
      animation: ot-pulse 1.4s ease-in-out infinite; }
    .ot-hint b { font: 700 13px/1 Nunito, system-ui, sans-serif; background:var(--ink); color:#fff; padding:3px 7px; border-radius:99px;
      opacity:.0; transition: opacity .4s ease; }
    .ot-hint.ot-strong b { opacity:1; }
    .ot-hint.ot-strong i { border-width:4px; }
    .ot-hint.ot-gone { opacity:0; }
    @keyframes ot-pulse { 0%,100% { transform:scale(.85); opacity:.75 } 50% { transform:scale(1.15); opacity:1 } }
    .ot-fog { position:absolute; z-index:2; pointer-events:none; left:17%; width:66%; top:50.5%;
      display:block; text-align:center; text-wrap:balance;
      font: 15px/1.28 'Yuji Syuku', Caveat, Georgia, serif; color: rgba(255,255,255,.97);
      text-shadow: 0 0 6px rgba(120,140,160,.9), 0 0 2px rgba(60,70,90,.8); }
    .ot-fog span { opacity:0; transition: opacity 1.1s ease; }
    .ot-fog span.ot-on { opacity:1; }
    .ot-wisp { opacity:0; transform-box: fill-box; transform-origin: 50% 100%; animation: ot-rise 3.2s ease-in-out infinite; }
    .ot-wisp path { fill:none; stroke-linecap:round; }
    .ot-wa { stroke: rgba(70,76,96,.32); stroke-width:9; } .ot-wb { stroke:#fff; stroke-width:4.5; }
    .ot-wisp:nth-child(2) { animation-delay: 1.1s } .ot-wisp:nth-child(3) { animation-delay: 2.1s }
    @keyframes ot-rise { 0% { transform: translateY(14px) scaleY(.6); opacity:0 } 35% { opacity: var(--so, .5) }
      100% { transform: translateY(-22px) scaleY(1.1); opacity:0 } }
    .ot-sfx { font-family:'Yuji Syuku', 'Hiragino Mincho ProN', serif; font-weight:700; fill:#fff; stroke:var(--ink);
      stroke-width:5; paint-order: stroke; letter-spacing:2px; }
    .ot-pop { animation: ot-pop .9s ease-out forwards; transform-box: fill-box; transform-origin:center; }
    @keyframes ot-pop { 0% { opacity:0; transform:scale(.4) rotate(-8deg) } 25% { opacity:1; transform:scale(1.15) rotate(-4deg) }
      100% { opacity:0; transform:scale(1) translateY(-14px) rotate(-4deg) } }
    .ot-bub { transform-box: fill-box; transform-origin:center; animation: ot-bub 1.1s ease-in infinite; }
    @keyframes ot-bub { 0% { transform: translateY(6px) scale(.3); opacity:0 } 40% { opacity:1 } 100% { transform: translateY(-16px) scale(1); opacity:0 } }
    .ot-snow { animation: ot-snow linear infinite; }
    @keyframes ot-snow { from { transform: translateY(-20px) } to { transform: translateY(320px) } }
    .ot-move { transition: transform .9s cubic-bezier(.3,.7,.3,1); }
    .ot-fade { transition: opacity .9s ease; }
    .ot-end { text-align:center; padding:6px 0 0; font: 15px/1.3 'Yuji Syuku', Caveat, Georgia, serif; opacity:.8; }
    @media (prefers-reduced-motion: reduce) {
      .ot-panel { transition: opacity .2s ease; transform:none; }
      .ot-hint i, .ot-wisp, .ot-bub, .ot-snow { animation:none; }
      .ot-wisp { opacity: var(--so, .5); }
      .ot-move { transition:none; }
    }
  `;

  /* ---------- the strip ---------- */
  const strip = document.createElement("div");
  strip.className = "ot-strip" + (reduceMotion ? " ot-rm" : "");
  strip.setAttribute("role", "region");
  strip.setAttribute("aria-label", "Comic: The Regular");
  stage.append(style, strip);

  const NS = "http://www.w3.org/2000/svg";

  /* =====================================================================
     ART — one function per drawable thing. Swap any of these for rendered
     art later (an <image href="assets/…"> at the same origin and size).
     ===================================================================== */
  const INK = "#1b1a1a";
  const RED = "#d32f27", INDIGO = "#24427c", NAVY = "#1d2232", CREAM = "#fbf7ef",
        SKIN = "#f3c49d", SKIN2 = "#e0a079", GREY = "#d9d5cd", GREY2 = "#a8a39a";

  // A wobbly closed shape around (0,0), used for hand-drawn outlines (cutlets, faces, blobs).
  function blob(rx, ry, o) {
    o = Object.assign({ n: 90, a2: 0.05, a3: 0.035, bump: 0.016, bumps: 23, seed: 1 }, o || {});
    let d = "";
    for (let i = 0; i <= o.n; i++) {
      const t = i / o.n * Math.PI * 2;
      const k = 1 + o.a2 * Math.sin(2 * t + o.seed) + o.a3 * Math.sin(3 * t + o.seed * 2) +
                o.bump * Math.sin(o.bumps * t + o.seed * 3);
      d += (i ? "L" : "M") + (Math.cos(t) * rx * k).toFixed(1) + "," + (Math.sin(t) * ry * k).toFixed(1);
    }
    return d + "Z";
  }
  // Ink line with a brushy, slightly uneven edge.
  const ink = (d, w, extra) =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w || 5}" stroke-linecap="round" stroke-linejoin="round" filter="url(#ot-rough)" ${extra || ""}/>`;
  // Filled shape with an ink outline.
  const shape = (d, fill, w, extra) =>
    `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w || 5}" stroke-linejoin="round" filter="url(#ot-rough)" ${extra || ""}/>`;

  const CUTLET = {
    chicken: blob(80, 36, { a2: 0.07, a3: 0.06, bump: 0.022, seed: 2 }),
    aubergine: blob(84, 27, { a2: 0.02, a3: 0.02, bump: 0.02, seed: 5 })
  };

  const ART = {
    // Shared filters, patterns and clip paths (put in the page once).
    defs() {
      const strips = [[-120, -49], [-49, -16], [-16, 17], [17, 50], [50, 120]];
      const scale = (cx, cy) => `<g transform="translate(${cx} ${cy})">
          <circle r="16" fill="${INDIGO}" stroke="${CREAM}" stroke-width="1.6"/>
          <circle r="11.5" fill="none" stroke="${CREAM}" stroke-width="1.4"/>
          <circle r="7" fill="none" stroke="${CREAM}" stroke-width="1.3"/>
          <circle r="2.8" fill="${CREAM}"/></g>`;
      return `
        <filter id="ot-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3"/>
          <feDisplacementMap in="SourceGraphic" scale="3"/>
        </filter>
        <filter id="ot-brush" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045 0.09" numOctaves="4" seed="9"/>
          <feDisplacementMap in="SourceGraphic" scale="26"/>
        </filter>
        <radialGradient id="ot-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
        <linearGradient id="ot-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7ebef"/><stop offset="1" stop-color="#9aa3ad"/></linearGradient>
        <linearGradient id="ot-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4b55"/><stop offset="1" stop-color="#1f2027"/></linearGradient>
        <pattern id="ot-wave" width="32" height="16" patternUnits="userSpaceOnUse">
          <rect width="32" height="16" fill="${INDIGO}"/>
          ${scale(0, 8)}${scale(32, 8)}${scale(16, 16)}${scale(0, 24)}${scale(32, 24)}
        </pattern>
        <pattern id="ot-crest" width="44" height="30" patternUnits="userSpaceOnUse">
          <rect width="44" height="30" fill="${INDIGO}"/>
          <g fill="none" stroke="${CREAM}" stroke-width="1.8" stroke-linecap="round" opacity=".9">
            <path d="M3 24 q8 -14 20 -8 q-8 -1 -8 6"/><path d="M8 25 q6 -8 14 -5"/>
            <path d="M25 10 q7 -10 16 -5 q-6 0 -6 5"/><path d="M29 11 q4 -5 10 -3"/>
          </g>
        </pattern>
        <pattern id="ot-panko" width="34" height="34" patternUnits="userSpaceOnUse"><polygon points="9.8,3.5 7.1,4.7 7.2,2.3" fill="#a8641f" opacity="0.28"/><polygon points="1.5,19.7 -0.9,18.7 1.4,17.6" fill="#8f5216" opacity="0.32"/><polygon points="17.7,10.4 17.5,8.6 19.6,9.3" fill="#8f5216" opacity="0.33"/><polygon points="29.9,1.1 32.9,-0.7 33.4,2.2" fill="#7a4210" opacity="0.49"/><polygon points="5.2,9.3 8.7,10.2 5.8,12.1" fill="#c27a2c" opacity="0.54"/><polygon points="29.6,10.8 30.6,14.1 26.3,13.1" fill="#7a4210" opacity="0.45"/><polygon points="19.0,5.6 16.7,7.5 15.8,5.0" fill="#8f5216" opacity="0.53"/><polygon points="29.7,33.3 25.4,32.7 28.3,30.1" fill="#8f5216" opacity="0.52"/><polygon points="19.1,32.0 17.4,28.8 21.9,29.3" fill="#fff6dc" opacity="0.31"/><polygon points="12.7,10.4 14.6,8.4 15.9,10.6" fill="#a8641f" opacity="0.34"/><polygon points="26.7,1.0 28.6,1.1 27.6,2.3" fill="#c27a2c" opacity="0.55"/><polygon points="17.7,20.3 19.6,22.9 15.6,22.9" fill="#a8641f" opacity="0.55"/><polygon points="7.8,13.5 6.7,15.1 5.4,13.5" fill="#c27a2c" opacity="0.38"/><polygon points="8.2,15.5 4.5,15.7 6.1,13.2" fill="#c27a2c" opacity="0.42"/><polygon points="30.9,4.3 29.7,3.1 31.7,2.9" fill="#a8641f" opacity="0.33"/><polygon points="18.8,29.9 19.6,28.4 21.0,29.6" fill="#a8641f" opacity="0.34"/><polygon points="-0.3,11.9 1.7,11.5 1.1,13.0" fill="#7a4210" opacity="0.47"/><polygon points="32.2,-0.5 34.2,0.9 31.5,1.5" fill="#a8641f" opacity="0.48"/><polygon points="15.4,30.8 14.6,33.7 11.8,31.7" fill="#8f5216" opacity="0.34"/><polygon points="7.8,15.2 5.7,15.9 6.1,14.2" fill="#fff0c6" opacity="0.43"/><polygon points="6.1,20.7 3.7,19.3 6.4,18.4" fill="#fff0c6" opacity="0.30"/><polygon points="25.8,13.3 25.9,11.3 28.2,12.4" fill="#8f5216" opacity="0.38"/><polygon points="5.8,31.2 7.7,30.3 7.6,32.0" fill="#8f5216" opacity="0.27"/><polygon points="5.0,22.2 7.0,23.0 5.1,23.9" fill="#8f5216" opacity="0.41"/><polygon points="20.3,10.2 20.4,11.6 18.7,11.0" fill="#fff6dc" opacity="0.34"/><polygon points="35.3,22.0 33.4,23.2 33.1,21.3" fill="#a8641f" opacity="0.32"/></pattern>
        <pattern id="ot-brick" width="44" height="22" patternUnits="userSpaceOnUse">
          <rect width="44" height="22" fill="#222c47"/>
          <path d="M0 11 H44 M22 0 V11 M0 11 V22 M44 11 V22" stroke="#182036" stroke-width="2.5"/>
        </pattern>
        <clipPath id="ot-shape-chicken"><path d="${CUTLET.chicken}"/></clipPath>
        <clipPath id="ot-shape-aubergine"><path d="${CUTLET.aubergine}"/></clipPath>
        ${strips.map((s, i) => `<clipPath id="ot-clip${i}"><rect x="${s[0]}" y="-60" width="${s[1] - s[0]}" height="120"/></clipPath>`).join("")}
      `;
    },

    cutletPath(kind) { return kind === "aubergine" ? CUTLET.aubergine : CUTLET.chicken; },

    // Cream paper with an indigo wave counter-edge along the bottom (panels 2–6).
    backdrop(h) {
      return `<rect width="400" height="${h}" fill="#f6eee0"/>
        <rect y="${h - 34}" width="400" height="34" fill="url(#ot-wave)"/>
        ${ink(`M-5 ${h - 34} H405`, 5)}`;
    },

    // The breaded cutlet, as 5 strips that can be pulled apart.
    // Colour comes from the CSS variable --kc on any parent (pale → golden).
    katsu(kind) {
      const k = kind === "aubergine" ? "aubergine" : "chicken";
      const inside = k === "aubergine" ? "#e3dca6" : "#fbf3e4";
      const edges = [-49, -16, 17, 50];
      let out = `<g class="ot-katsu">`;
      for (let i = 0; i < 5; i++) {
        out += `<g class="ot-piece ot-move" data-i="${i}"><g clip-path="url(#ot-clip${i})"><g clip-path="url(#ot-shape-${k})">
          <rect x="-95" y="-45" width="190" height="90" style="fill:var(--kc,#efe0b8)"/>
          <ellipse cx="6" cy="16" rx="80" ry="22" fill="#7a3f0c" opacity=".18"/>
          <rect x="-95" y="-45" width="190" height="90" fill="url(#ot-panko)"/>
          <path d="M-60 -18 q30 -10 70 -6" stroke="#fff4d2" stroke-width="5" fill="none" stroke-linecap="round" opacity=".45"/>
          ${i > 0 ? `<g class="ot-xsec ot-fade" opacity="0"><rect x="${edges[i - 1]}" y="-45" width="7" height="90" fill="${inside}"/><rect x="${edges[i - 1] + 6}" y="-45" width="2" height="90" fill="#9a5a1a" opacity=".5"/></g>` : ""}
          ${i < 4 ? `<g class="ot-xsec ot-fade" opacity="0"><rect x="${edges[i] - 7}" y="-45" width="7" height="90" fill="${inside}"/><rect x="${edges[i] - 8}" y="-45" width="2" height="90" fill="#9a5a1a" opacity=".5"/></g>` : ""}
          </g><path d="${CUTLET[k]}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
        </g></g>`;
      }
      if (k === "aubergine") out += `<path d="M-78,-12 C-52,-28 44,-30 80,-12" fill="none" stroke="#4e1f5e" stroke-width="6" stroke-linecap="round" class="ot-katsu-line ot-fade" filter="url(#ot-rough)"/>`;
      return out + `</g>`;
    },

    // Red rising-sun circle, painted with a dry brush.
    sun(r) {
      let streaks = "";
      for (let i = 0; i < 9; i++) {
        const a = -2.4 + i * 0.32, rr = r * (1.02 + (i % 3) * 0.03);
        streaks += `<path d="M${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} l${(Math.cos(a + 1.6) * 26).toFixed(1)} ${(Math.sin(a + 1.6) * 26).toFixed(1)}"
          stroke="${RED}" stroke-width="${3 + (i % 3)}" stroke-linecap="round" opacity=".8"/>`;
      }
      return `<g filter="url(#ot-brush)"><circle r="${r}" fill="${RED}"/>${streaks}</g>
        <circle r="${r * 0.9}" fill="#e24a3b" opacity=".25"/>`;
    },

    steam(scale) {
      const s = scale || 1;
      const w = d => `<g class="ot-wisp"><path class="ot-wa" d="${d}"/><path class="ot-wb" d="${d}"/></g>`;
      return `<g class="ot-steam" transform="scale(${s})">
        ${w("M-18 0 c-10 -14 10 -24 0 -40 c-8 -12 6 -20 2 -30")}
        ${w("M2 0 c-10 -14 10 -24 0 -40 c-8 -12 6 -20 2 -30")}
        ${w("M22 0 c-10 -14 10 -24 0 -40 c-8 -12 6 -20 2 -30")}
      </g>`;
    },

    // Panel 1: the railway-arch stall at night, with a red noren curtain and a lantern.
    street() {
      let snow = "";
      for (let i = 0; i < 26; i++) {
        const x = (i * 53) % 400, d = 5 + (i % 5) * 1.7, dl = -(i * 0.77) % d;
        snow += `<circle class="ot-snow" cx="${x}" cy="${(i * 37) % 60}" r="${1.5 + (i % 3)}" fill="#fff" opacity=".85"
          style="animation-duration:${d}s;animation-delay:${dl}s"/>`;
      }
      const noren = [0, 1, 2].map(i => {
        const x = 96 + i * 70;
        return shape(`M${x} 112 H${x + 66} V160 Q${x + 50} 166 ${x + 33} 160 Q${x + 16} 166 ${x} 160 Z`, RED, 4);
      }).join("");
      return `
        <rect width="400" height="300" fill="url(#ot-brick)"/>
        <rect width="400" height="300" fill="#0c1222" opacity=".35"/>
        ${shape("M44 300 V160 Q44 44 200 44 Q356 44 356 160 V300 Z", "#2a1d16", 6)}
        <ellipse cx="200" cy="200" rx="150" ry="120" fill="url(#ot-glow)" opacity=".65"/>
        <path d="M70 130 H330" stroke="#5a3a22" stroke-width="10"/>
        ${noren}
        <text x="200" y="146" text-anchor="middle" font-family="'Yuji Syuku', 'Hiragino Mincho ProN', serif" font-size="26" fill="${CREAM}" letter-spacing="10">おつまみ</text>
        ${shape("M70 206 H330 V300 H70 Z", "#7a5233", 5)}
        <path d="M86 230 H316 M86 262 H316" stroke="#5e3e25" stroke-width="2.5"/>
        ${shape("M60 194 H340 V210 H60 Z", "#a87a4e", 4)}
        <g transform="translate(66 108)">
          <circle r="46" cy="18" fill="url(#ot-glow)"/>
          ${shape("M-16 -6 Q-22 18 -16 42 H16 Q22 18 16 -6 Z", RED, 4)}
          <path d="M-19 6 H19 M-20 18 H20 M-19 30 H19" stroke="${INK}" stroke-width="2" opacity=".7"/>
          <rect x="-9" y="-12" width="18" height="7" fill="${INK}"/><rect x="-9" y="41" width="18" height="7" fill="${INK}"/>
          <text x="0" y="25" text-anchor="middle" font-family="'Yuji Syuku', serif" font-size="15" fill="${CREAM}">和</text>
        </g>
        ${snow}
        <g transform="translate(286 238) rotate(4)">
          ${shape("M-56 -50 H56 V54 H-56 Z", "#fffdf6", 4)}
          <circle cx="0" cy="-44" r="5" fill="${RED}" stroke="${INK}" stroke-width="2"/>
          <text x="0" y="-20" text-anchor="middle" font-family="'Yuji Syuku', Georgia, serif" font-size="15" fill="${INK}">THE REGULAR</text>
          <path d="M-42 -10 H42" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 3"/>
          <text x="0" y="12" text-anchor="middle" font-family="Caveat, cursive" font-size="19" fill="${INK}">for</text>
          <text class="ot-name" x="0" y="38" text-anchor="middle" font-family="Caveat, cursive" font-size="24" fill="${RED}"></text>
        </g>`;
    },

    pot() {
      return `
        ${shape("M-112 -8 L-98 72 Q-92 90 -70 90 H70 Q92 90 98 72 L112 -8 Z", "url(#ot-iron)", 5)}
        ${shape("M-114 0 a114 22 0 1 0 228 0 a114 22 0 1 0 -228 0", "#3b3c45", 5)}
        <ellipse class="ot-oil" rx="101" ry="15" cy="2" fill="#d39a37"/>
        <path d="M-70 -2 q30 -8 60 -2 M20 6 q24 -6 44 0" stroke="#f6d488" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>
        <path d="M-90 30 q-4 24 2 40" stroke="#6b6d78" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
        ${ink("M-114 4 h-26 M114 4 h26", 11)}`;
    },

    chopsticks() {
      return `${shape("M-6 -150 L2 -150 L5 0 L0 0 Z", "#d7b27a", 3, 'transform="rotate(-8)"')}
        ${shape("M6 -150 L14 -150 L12 0 L7 0 Z", "#d7b27a", 3, 'transform="rotate(6)"')}`;
    },

    board() {
      return `${shape("M-142 -50 H142 V62 H-142 Z", "#b98a55", 5)}
        ${shape("M-142 -58 H142 V50 H-142 Z", "#dfb882", 5)}
        <path d="M-120 -30 q40 -6 90 0 M-70 12 q60 -6 150 2 M-118 34 q30 -4 60 0 M40 -36 q30 -4 80 0" stroke="#b88d5a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    },

    knife() {
      return `<g>${shape("M-9 -120 L11 -120 L13 8 Q4 20 -9 24 Z", "url(#ot-steel)", 4)}
        <path d="M-3 -112 L-3 10" stroke="#fff" stroke-width="3" opacity=".8" stroke-linecap="round"/>
        ${shape("M-11 -178 H15 V-118 H-11 Z", "#3c2516", 4)}
        <circle cx="2" cy="-162" r="3" fill="#c9cfd6"/><circle cx="2" cy="-136" r="3" fill="#c9cfd6"/></g>`;
    },

    pan() {
      return `${ink("M120 -4 L198 -18", 20)}
        <path d="M120 -4 L198 -18" stroke="#6b4a2e" stroke-width="11" stroke-linecap="round"/>
        ${shape("M-130 0 a130 54 0 1 0 260 0 a130 54 0 1 0 -260 0", "url(#ot-iron)", 5)}
        <ellipse rx="113" ry="43" cy="2" fill="#83461a"/>
        <ellipse rx="100" ry="34" cy="6" fill="#9a5622" opacity=".5"/>
        <path d="M-96 -26 q40 -14 84 -12" stroke="#5c5e69" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g stroke="#f4ebd0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".92">
          <path d="M-82 -6 q14 -12 28 0"/><path d="M40 22 q14 -12 28 0"/><path d="M-30 28 q14 -12 28 0"/>
          <path d="M60 -16 q14 -12 28 0"/><path d="M-72 20 q10 -10 22 0"/><path d="M6 -22 q12 -10 24 0"/>
        </g>
        <path d="M-40 -8 q10 -3 18 0 M30 10 q8 -3 14 0" stroke="#d27c3a" stroke-width="3" opacity=".7" fill="none"/>`;
    },

    // Beaten egg, simmered over the katsu. Scaled from 0 to 1 by the game.
    egg() {
      return `<g class="ot-egg">
        ${shape("M-94 -6 C-84 -30 -44 -24 -20 -34 C10 -42 42 -24 72 -30 C98 -26 102 0 90 14 C72 34 30 24 0 32 C-30 38 -72 30 -92 16 Z", "#f6c33c", 3)}
        <path d="M-62 -10 C-42 -24 -12 -6 10 -18 C30 -26 52 -6 64 -14" fill="none" stroke="#fffaf0" stroke-width="10" stroke-linecap="round" opacity=".95"/>
        <path d="M-52 16 C-30 4 -10 20 18 10 C34 4 50 16 62 8" fill="none" stroke="#fffaf0" stroke-width="7" stroke-linecap="round" opacity=".85"/>
        <path d="M-80 4 q10 -6 18 0 M24 -2 q8 -5 16 0" stroke="#e79c1e" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
        <circle cx="-30" cy="-4" r="3" fill="#fff" opacity=".9"/><circle cx="40" cy="6" r="2.5" fill="#fff" opacity=".9"/>
      </g>`;
    },

    eggBowl() {
      return `${shape("M-42 -10 Q-40 32 0 34 Q40 32 42 -10 Z", "#fffdf6", 4)}
        <path d="M-38 6 Q0 16 38 6" stroke="${INDIGO}" stroke-width="5" fill="none"/>
        ${shape("M-42 -10 a42 10 0 1 0 84 0 a42 10 0 1 0 -84 0", "#f6c33c", 4)}
        <path d="M-20 -12 q12 -4 24 0" stroke="#fffaf0" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    },

    lid() {
      return `${shape("M-134 0 Q-130 -80 0 -84 Q130 -80 134 0 Z", "url(#ot-steel)", 5)}
        <path d="M-96 -38 q30 -32 80 -36" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>
        <path d="M60 -50 q20 10 34 26" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>
        ${shape("M-134 0 a134 12 0 1 0 268 0 a134 12 0 1 0 -268 0", "#a7b0ba", 5)}
        ${shape("M-22 -104 H22 V-82 H-22 Z", "#5a3720", 4, 'rx="8"')}
        <path class="ot-lidfog" d="M-128 -4 Q-124 -76 0 -80 Q124 -76 128 -4 Z" fill="#ffffff" opacity="0"/>`;
    },

    // Bowl like the logo's: white rim band, indigo body with seigaiha waves.
    riceBowl() {
      return `${shape("M-120 0 Q-114 94 0 98 Q114 94 120 0 Z", "url(#ot-wave)", 5)}
        <path d="M-118 4 Q-112 30 -100 40 Q0 58 100 40 Q112 30 118 4 Z" fill="#fffdf6"/>
        <path d="M-104 40 Q0 58 104 40" stroke="${INDIGO}" stroke-width="4" fill="none"/>
        ${ink("M-120 0 Q-114 94 0 98 Q114 94 120 0", 5)}
        ${shape("M-42 94 Q0 102 42 94 L38 112 H-38 Z", INDIGO, 4)}
        ${shape("M-120 0 a120 20 0 1 0 240 0 a120 20 0 1 0 -240 0", "#fbf8f1", 5)}
        <path d="M-106 -2 Q-82 -42 0 -44 Q82 -42 106 -2 Z" fill="#fffefa" stroke="#e2dccd" stroke-width="2"/>
        <g fill="#fffefa" stroke="#d6cfbd" stroke-width="1.3">${[[-62, -18], [-32, -30], [0, -24], [32, -32], [62, -16], [-12, -38], [46, -8], [-52, -6], [18, -12], [-84, -8], [84, -6]]
          .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3" transform="rotate(${(x * 7) % 40} ${x} ${y})"/>`).join("")}</g>`;
    },

    onionRing() {
      return `<circle r="5.5" fill="#bfe58f" stroke="#2f6b1f" stroke-width="2.6"/><circle r="2" fill="#f2fbe3"/>`;
    },
    ginger() {
      return `<path d="M-10 0 q6 -4 10 0 q5 3 10 0" stroke="#a83a4c" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <path d="M-10 0 q6 -4 10 0 q5 3 10 0" stroke="#ee7f91" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    },

    // The chef, holding a bowl out towards you. Echoes the Otsumami Japan logo:
    // indigo wave bandana, wavy grey hair, round black glasses, grey beard, big smile, navy jacket, tan apron.
    chef() {
      const stubble = [];
      for (let i = 0; i < 40; i++) {
        const a = Math.PI * (0.15 + 0.7 * (i / 40)), r = 40 + (i % 3) * 6;
        const x = Math.cos(a) * r * 0.86, y = 40 + Math.sin(a) * r * 0.8;
        stubble.push(`M${x.toFixed(1)} ${y.toFixed(1)} l${(i % 2 ? 2 : -2)} 4`);
      }
      return `
        ${shape("M-160 270 Q-156 168 -100 146 Q-60 126 -30 120 L30 120 Q60 126 100 146 Q156 168 160 270 Z", NAVY, 6)}
        <path d="M-120 170 q20 40 16 96 M118 176 q-16 40 -12 90" stroke="#39425e" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M-150 220 q10 -40 46 -72 M150 220 q-10 -40 -46 -72" stroke="#e8e6f0" stroke-width="2.5" fill="none" opacity=".55"/>
        ${shape("M-62 132 L-44 270 L-28 270 L-46 128 Z", "#c69561", 3.5)}
        ${shape("M62 132 L44 270 L28 270 L46 128 Z", "#c69561", 3.5)}
        ${shape("M-34 118 L0 150 L34 118 L26 104 L-26 104 Z", "#2a3046", 4)}
        <circle cx="-88" cy="190" r="5" fill="#bfc3cf" stroke="${INK}" stroke-width="2"/><circle cx="-92" cy="220" r="5" fill="#bfc3cf" stroke="${INK}" stroke-width="2"/>
        ${shape("M-22 96 L22 96 L26 122 Q0 132 -26 122 Z", SKIN2, 3.5)}
        <path d="M-60 -6 q-14 18 -6 35 q8 14 -8 32 M-62 -2 q-16 18 -9 30 q8 14 -10 27 M-58 -4 q-18 18 -12 38 q8 14 -12 34 M-63 2 q-20 18 -15 23 q8 14 -14 21 M-56 -8 q-22 18 -18 28 q8 14 -16 25 M60 -6 q14 18 6 35 q-8 14 8 32 M62 -2 q16 18 9 30 q-8 14 10 27 M58 -4 q18 18 12 38 q-8 14 12 34 M63 2 q20 18 15 23 q-8 14 14 21 M56 -8 q22 18 18 28 q-8 14 16 25" stroke="#1b1a1a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-60 -6 q-14 18 -6 35 q8 14 -8 32 M-62 -2 q-16 18 -9 30 q8 14 -10 27 M-58 -4 q-18 18 -12 38 q8 14 -12 34 M-63 2 q-20 18 -15 23 q8 14 -14 21 M-56 -8 q-22 18 -18 28 q8 14 -16 25 M60 -6 q14 18 6 35 q-8 14 8 32 M62 -2 q16 18 9 30 q-8 14 10 27 M58 -4 q18 18 12 38 q-8 14 12 34 M63 2 q20 18 15 23 q-8 14 14 21 M56 -8 q22 18 18 28 q-8 14 16 25" stroke="${GREY}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-60 -6 q-14 18 -6 35 q8 14 -8 32 M-58 -4 q-18 18 -12 38 q8 14 -12 34 M-56 -8 q-22 18 -18 28 q8 14 -16 25 M62 -2 q16 18 9 30 q-8 14 10 27 M63 2 q20 18 15 23 q-8 14 14 21" stroke="${GREY2}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="-57" cy="26" rx="9" ry="14" fill="${SKIN}" stroke="${INK}" stroke-width="3.5"/><ellipse cx="57" cy="26" rx="9" ry="14" fill="${SKIN}" stroke="${INK}" stroke-width="3.5"/>
        ${shape(blob(56, 66, { a2: 0.03, a3: 0.02, bump: 0.004, seed: 4 }), SKIN, 5, 'transform="translate(0 22)"')}
        <path d="M-50 40 q4 30 20 46 M50 40 q-4 30 -20 46" stroke="${SKIN2}" stroke-width="8" fill="none" opacity=".6" stroke-linecap="round"/>
        ${shape("M-54 34 Q-58 96 0 102 Q58 96 54 34 Q44 56 28 60 Q0 50 -28 60 Q-44 56 -54 34 Z", GREY, 3)}
        <path d="${stubble.join(" ")}" stroke="${GREY2}" stroke-width="2" stroke-linecap="round"/>
        ${shape("M-30 52 Q-14 42 0 48 Q14 42 30 52 Q14 54 0 54 Q-14 54 -30 52 Z", GREY2, 2.5)}
        ${shape("M-28 58 Q0 90 28 58 Q0 64 -28 58 Z", "#6a2420", 3.5)}
        <path d="M-24 59.5 Q0 66 24 59.5 L22 65 Q0 71 -22 65 Z" fill="#fffdf8"/>
        <path d="M-12 80 q12 6 24 0" stroke="${SKIN2}" stroke-width="3" fill="none" opacity=".7"/>
        ${ink("M-3 20 Q-11 38 -3 44 Q4 47 9 42", 3.5)}
        <path d="M-44 -2 q14 -10 30 -3 M14 -5 q16 -7 30 3" stroke="${GREY2}" stroke-width="6" fill="none" stroke-linecap="round"/>
        ${ink("M-36 20 q10 -9 20 0 M16 20 q10 -9 20 0", 3.5)}
        ${ink("M-48 22 l-6 -3 M-48 27 l-7 1 M48 22 l6 -3 M48 27 l7 1", 2)}
        <g fill="rgba(255,255,255,.14)" stroke="${INK}" stroke-width="7" stroke-linejoin="round">
          <rect x="-48" y="2" width="38" height="32" rx="14"/><rect x="10" y="2" width="38" height="32" rx="14"/></g>
        <path d="M-40 8 l8 -3 M18 8 l8 -3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
        ${ink("M-10 13 q10 -7 20 0 M-48 12 L-58 16 M48 12 L58 16", 5)}
        ${shape("M-64 6 C-74 -44 -40 -86 0 -86 C40 -86 74 -44 64 6 C44 -10 22 -14 0 -14 C-22 -14 -44 -10 -64 6 Z", "url(#ot-crest)", 5)}
        <path d="M-40 -56 q30 -18 70 -4" stroke="#4a6aa8" stroke-width="6" fill="none" opacity=".6" stroke-linecap="round"/>
        ${shape("M-60 -4 q-22 6 -30 30 q16 -6 30 -12 Z", INDIGO, 4)}
        ${shape("M-60 2 q-12 18 -4 40 q8 -14 10 -30 Z", INDIGO, 4)}
        ${ink("M-64 0 q-8 10 -10 22 M-62 6 q2 10 -2 18 M64 0 q8 10 10 22 M62 6 q-2 10 2 18", 3)}
      `;
    },

    // Hands cupping the bowl from below, fingers over the front (drawn in front of the bowl).
    hands() {
      const hand = m => `<g transform="scale(${m} 1)">
          ${shape("M-170 150 Q-160 96 -124 72 L-96 96 Q-120 116 -126 150 Z", NAVY, 5)}
          <path d="M-150 120 q10 -24 30 -40" stroke="#e8e6f0" stroke-width="2.5" fill="none" opacity=".5"/>
          ${shape("M-128 78 Q-132 40 -112 22 Q-96 12 -86 30 Q-80 60 -70 84 Q-90 104 -112 98 Z", SKIN, 4)}
          ${shape("M-98 66 Q-80 56 -60 60 Q-54 66 -62 72 Q-80 74 -96 80 Z", SKIN, 3.5)}
          ${shape("M-100 50 Q-80 38 -58 42 Q-52 49 -60 55 Q-80 58 -98 66 Z", SKIN, 3.5)}
          ${shape("M-102 34 Q-84 22 -64 25 Q-58 32 -66 38 Q-84 42 -100 50 Z", SKIN, 3.5)}
          ${shape("M-112 22 Q-112 2 -100 -6 Q-90 -10 -88 0 Q-90 14 -98 26 Z", SKIN, 3.5)}
        </g>`;
      return hand(1) + hand(-1);
    }
  };

  // Shared defs, once.
  const defsSvg = document.createElementNS(NS, "svg");
  defsSvg.setAttribute("class", "ot-defs");
  defsSvg.setAttribute("aria-hidden", "true");
  defsSvg.innerHTML = `<defs>${ART.defs()}</defs>`;
  strip.append(defsSvg);

  /* ---------- panel helpers ---------- */
  const panels = [];

  // Make a panel: a framed box with an SVG scene and a caption.
  function makePanel({ h = 300, caption = "", label = "" }) {
    const el = document.createElement("section");
    el.className = "ot-panel";
    el.style.setProperty("--pw", state.warmth.toFixed(2));
    el.setAttribute("aria-label", label || caption);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 400 ${h}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label || caption);
    el.append(svg);
    const tint = document.createElement("div");
    tint.className = "ot-tint";
    el.append(tint);
    const grain = document.createElement("div");
    grain.className = "ot-grain";
    el.append(grain);
    if (caption) {
      const cap = document.createElement("div");
      cap.className = "ot-cap";
      cap.textContent = caption;
      el.append(cap);
    }
    strip.append(el);
    panels.push(el);
    // Fade in, then scroll to it.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.classList.add("ot-in");
      if (panels.length > 1) {
        const top = el.offsetTop - 10;
        strip.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      }
    }));
    return { el, svg, h };
  }

  // Add SVG markup to a panel; returns the new group.
  function draw(svg, markup, transform) {
    const g = document.createElementNS(NS, "g");
    if (transform) g.setAttribute("transform", transform);
    g.innerHTML = markup;
    svg.append(g);
    return g;
  }

  // Pointer position in the panel's SVG coordinates.
  function pt(svg, e, h) {
    const r = svg.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 400, y: (e.clientY - r.top) / r.height * h };
  }

  // A pulsing "do this here" hint. It gets a label if nothing happens for 6 seconds.
  function hint(panel, xPct, yPct, label) {
    const d = document.createElement("div");
    d.className = "ot-hint";
    d.style.left = xPct + "%";
    d.style.top = yPct + "%";
    d.innerHTML = "<i></i><b></b>";
    d.querySelector("b").textContent = label;
    panel.el.append(d);
    const t = later(() => d.classList.add("ot-strong"), 6000);
    return {
      gone() { cancel(t); d.classList.add("ot-gone"); later(() => d.remove(), 500); },
      move(x, y) { d.style.left = x + "%"; d.style.top = y + "%"; }
    };
  }

  function sfx(svg, text, x, y, size) {
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", x); t.setAttribute("y", y);
    t.setAttribute("class", "ot-sfx ot-pop");
    t.setAttribute("font-size", size || 34);
    t.setAttribute("text-anchor", "middle");
    t.textContent = text;
    svg.append(t);
    later(() => t.remove(), 1000);
  }

  // Raise the warmth. The strip background follows it; each panel keeps the warmth it was made with.
  function warmUp(amount) {
    state.warmth = clamp01(state.warmth + amount);
    strip.style.setProperty("--w", state.warmth.toFixed(2));
  }

  function setSteam(group, strength) {
    group.querySelectorAll(".ot-steam").forEach(s => s.style.setProperty("--so", strength.toFixed(2)));
  }

  // Finish a panel and move on.
  function done(panel, next, warmthGain, delay) {
    panel.el.classList.remove("ot-live");
    tickFn = null;
    warmUp(warmthGain);
    panel.el.style.setProperty("--pw", state.warmth.toFixed(2));
    later(next, delay == null ? 700 : delay);
  }

  const katsuColour = t => mixHex("#efe0b8", "#d9973a", clamp01(t));

  /* =====================================================================
     PANEL 1 — Cold street, the order
     ===================================================================== */
  function panel1() {
    const p = makePanel({ h: 300, caption: "A cold evening. The usual order comes in.",
      label: "A railway-arch food stall at night, snow falling. An order ticket reads: The regular, for " + toName });
    draw(p.svg, ART.street());
    p.svg.querySelector(".ot-name").textContent = toName;

    const row = document.createElement("div");
    row.className = "ot-choices";
    const opts = [["chicken", "Chicken katsu"], ["aubergine", "Aubergine katsu"]];
    const btns = opts.map(([k, text]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ot-choice";
      b.textContent = text;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (p.chosen) return;
        p.chosen = true;
        state.kind = k;
        b.setAttribute("aria-pressed", "true");
        btns.forEach(x => { x.disabled = true; });
        h.gone();
        done(p, panel2, 0.08, 600);
      });
      row.append(b);
      return b;
    });
    p.el.append(row);
    const h = hint(p, 50, 92, "choose one");
  }

  /* =====================================================================
     PANEL 2 — Into the oil: hold to lower, wait for golden, tap to lift
     ===================================================================== */
  function panel2() {
    const p = makePanel({ h: 320, caption: "Slowly. Never rush the oil.",
      label: "A pot of hot oil. Hold to lower the breaded cutlet in, then lift it out when golden." });
    p.el.classList.add("ot-live");
    draw(p.svg, ART.backdrop(320));
    const bubbles = draw(p.svg, "", "translate(200 236)");
    draw(p.svg, ART.pot(), "translate(200 230)");
    const potFront = draw(p.svg, `<path d="M-110 4 L-96 80 Q-90 98 -70 98 H70 Q90 98 96 80 L110 4 Q0 30 -110 4 Z" fill="#2a2a30" stroke="${INK}" stroke-width="5"/>`, "translate(200 226)");
    const cut = draw(p.svg, ART.katsu(state.kind) + `<g transform="translate(0 -26)">${ART.chopsticks()}</g>`, "");
    cut.style.setProperty("--kc", katsuColour(0));
    potFront.parentNode.append(potFront); // pot front in front of the cutlet

    // y = where the cutlet is. 90 = held above; 226 = in the oil.
    let y = 90, holding = false, inOil = false, fry = 0, lifted = false, touched = false, liftAt = 0, autoT = 0;
    const place = () => cut.setAttribute("transform", `translate(200 ${y.toFixed(1)}) scale(.82)`);
    place();
    const h = hint(p, 50, 30, "hold");

    let bubblesOn = false;
    function startBubbles() {
      if (bubblesOn) return; bubblesOn = true;
      let m = "";
      for (let i = 0; i < 14; i++) {
        const x = -84 + (i * 13) % 170, d = (0.7 + (i % 4) * 0.2).toFixed(2), dl = (-(i * 0.31) % 1).toFixed(2);
        m += `<circle class="ot-bub" cx="${x}" cy="${(i % 3) * 3 - 6}" r="${3 + (i % 3)}" fill="#fff6dc" stroke="#9a6a1f" stroke-width="1"
          style="animation-duration:${d}s;animation-delay:${dl}s"/>`;
      }
      bubbles.innerHTML = m;
      sfx(p.svg, "ジュワ…", 300, 120, 36);
    }

    function lift() {
      if (lifted) return;
      lifted = true;
      h.gone();
      if (p.h2) p.h2.gone();
      bubbles.innerHTML = "";
      cut.classList.add("ot-move");
      y = 80; place();
      later(() => done(p, panel3, 0.12), 900);
    }

    p.svg.addEventListener("pointerdown", e => {
      if (lifted) return;
      touched = true;
      if (fry >= 1) { lift(); return; }
      holding = true;
      p.svg.setPointerCapture(e.pointerId);
    });
    const stop = () => { holding = false; };
    p.svg.addEventListener("pointerup", stop);
    p.svg.addEventListener("pointercancel", stop);

    tickFn = dt => {
      if (lifted) return;
      if (touched) autoT += dt;
      if (!inOil) {
        // Lower while held; after 7s of trying, it lowers itself.
        if (holding || autoT > 7) y = Math.min(226, y + dt * 60);
        place();
        if (y >= 226) { inOil = true; startBubbles(); h.gone(); }
      } else if (fry < 1) {
        fry = Math.min(1, fry + dt / 4);
        cut.style.setProperty("--kc", katsuColour(fry));
        if (fry >= 1) {
          sfx(p.svg, "きつね色!", 200, 110, 30);
          liftAt = 0;
          p.h2 = hint(p, 50, 62, "tap to lift");
        }
      } else {
        liftAt += dt;
        if (liftAt > 4) lift(); // lifts itself if the player waits
      }
    };
  }

  /* =====================================================================
     PANEL 3 — Chop: swipe or tap to cut it into 5 strips
     ===================================================================== */
  function panel3() {
    const p = makePanel({ h: 280, caption: "Five even slices.",
      label: "The golden cutlet on a wooden board. Swipe or tap to slice it." });
    p.el.classList.add("ot-live");
    draw(p.svg, ART.backdrop(280));
    draw(p.svg, ART.board(), "translate(200 160)");
    const cut = draw(p.svg, ART.katsu(state.kind), "translate(200 160) scale(1.05)");
    cut.style.setProperty("--kc", katsuColour(1));
    const knife = draw(p.svg, ART.knife(), "translate(330 150)");
    knife.classList.add("ot-move");
    const edgesX = [-49, -16, 17, 50];
    let cuts = 0, down = null, idle = 0, started = false;
    const h = hint(p, 38, 56, "swipe down");

    function doCut() {
      if (cuts >= 4) return;
      const ex = edgesX[cuts];
      knife.setAttribute("transform", `translate(${200 + ex * 1.05} 165)`);
      cuts++;
      // Pull the pieces to the right of this cut a little further apart, and show the inside.
      cut.querySelectorAll(".ot-piece").forEach(pc => {
        const i = +pc.dataset.i;
        const gap = Math.min(i, cuts) * 7;
        pc.setAttribute("transform", `translate(${gap} 0)`);
      });
      cut.querySelectorAll(".ot-xsec").forEach(r => {
        const x = +r.getAttribute("x");
        if (edgesX.slice(0, cuts).some(ex2 => Math.abs(x - ex2) <= 4)) r.setAttribute("opacity", "1");
      });
      cut.querySelectorAll(".ot-katsu-line").forEach(l => l.setAttribute("opacity", "0"));
      sfx(p.svg, "ザク", 200 + ex + 30, 90, 34);
      idle = 0;
      if (cuts >= 4) {
        later(() => { knife.setAttribute("transform", "translate(360 120)"); }, 450);
        h.gone();
        done(p, panel4, 0.12, 1100);
      }
    }

    p.svg.addEventListener("pointerdown", e => {
      started = true;
      h.gone();
      down = pt(p.svg, e, p.h);
      p.svg.setPointerCapture(e.pointerId);
    });
    p.svg.addEventListener("pointerup", e => {
      if (!down) return;
      const u = pt(p.svg, e, p.h);
      down = null;
      void u;
      doCut(); // a swipe or a tap both make one cut
    });
    p.svg.addEventListener("pointercancel", () => { down = null; });
    tickFn = dt => {
      if (!started || cuts >= 4) return;
      idle += dt;
      if (idle > 3.5) doCut(); // finishes itself, one slice at a time
    };
  }

  /* =====================================================================
     PANEL 4 — The pan: drag the katsu in, then hold to drizzle the egg
     ===================================================================== */
  function panel4() {
    const p = makePanel({ h: 330, caption: "Into the tare, with onion. Then the egg, slowly.",
      label: "A small pan of sweet tare sauce and onion. Drag the katsu in, then hold to drizzle beaten egg over it." });
    p.el.classList.add("ot-live");
    draw(p.svg, ART.backdrop(330));
    const panG = draw(p.svg, ART.pan(), "translate(180 220)");
    const steamG = draw(p.svg, ART.steam(1.1), "translate(180 170)");
    setSteam(steamG, 0.35);
    const inPan = draw(p.svg, "", "translate(180 222)");
    const kat = draw(p.svg, ART.katsu(state.kind), "translate(200 82) scale(.7)");
    kat.style.setProperty("--kc", katsuColour(1));
    kat.querySelectorAll(".ot-piece").forEach(pc => pc.setAttribute("transform", `translate(${(+pc.dataset.i) * 7} 0)`));
    kat.querySelectorAll(".ot-xsec").forEach(r => r.setAttribute("opacity", "1"));
    kat.querySelectorAll(".ot-katsu-line").forEach(l => l.setAttribute("opacity", "0"));
    void panG;

    let stage4 = "drag", dragging = false, off = { x: 0, y: 0 }, kpos = { x: 200, y: 82 };
    let egg = 0, holding = false, idle = 0, started = false, eggG = null, bowl = null, stream = null;
    const h = hint(p, 50, 25, "drag into the pan");

    function katsuIn() {
      stage4 = "egg";
      h.gone();
      kat.classList.add("ot-move");
      kat.setAttribute("transform", "translate(184 218) scale(.62)");
      later(() => {
        inPan.innerHTML = "";
        eggG = draw(p.svg, ART.egg(), "translate(180 216) scale(0.01)");
        bowl = draw(p.svg, ART.eggBowl(), "translate(330 70) rotate(0)");
        stream = draw(p.svg, `<path d="M0 0 Q-18 60 -40 110" stroke="#f2c94c" stroke-width="7" fill="none" stroke-linecap="round"/>`, "translate(300 80)");
        stream.style.opacity = "0";
        p.h2 = hint(p, 80, 22, "hold to pour");
        idle = 0;
      }, 950);
    }

    p.svg.addEventListener("pointerdown", e => {
      started = true;
      p.svg.setPointerCapture(e.pointerId);
      const q = pt(p.svg, e, p.h);
      if (stage4 === "drag") {
        dragging = true;
        off = { x: q.x - kpos.x, y: q.y - kpos.y };
      } else if (stage4 === "egg") {
        holding = true;
        if (p.h2) p.h2.gone();
      }
    });
    p.svg.addEventListener("pointermove", e => {
      if (!dragging) return;
      const q = pt(p.svg, e, p.h);
      kpos = { x: q.x - off.x, y: Math.max(40, Math.min(300, q.y - off.y)) };
      kat.setAttribute("transform", `translate(${kpos.x} ${kpos.y}) scale(.7)`);
      if (kpos.y > 170) { dragging = false; katsuIn(); }
    });
    const up = () => {
      if (dragging) {
        dragging = false;
        // A tap (or a short drag) also slides it in.
        katsuIn();
      }
      holding = false;
    };
    p.svg.addEventListener("pointerup", up);
    p.svg.addEventListener("pointercancel", up);

    tickFn = dt => {
      if (stage4 === "drag") {
        if (started) { idle += dt; if (idle > 5) katsuIn(); }
        return;
      }
      if (stage4 !== "egg" || !eggG) return;
      idle += dt;
      const pouring = holding || idle > 6; // pours itself if the player waits
      if (pouring) egg = Math.min(1, egg + dt / 3);
      bowl.setAttribute("transform", `translate(330 70) rotate(${pouring ? -55 : -10})`);
      stream.style.opacity = pouring ? "1" : "0";
      eggG.setAttribute("transform", `translate(180 216) scale(${Math.max(0.01, egg).toFixed(3)})`);
      setSteam(steamG, 0.35 + egg * 0.3);
      if (egg >= 1) {
        stage4 = "done";
        stream.style.opacity = "0";
        bowl.classList.add("ot-fade");
        bowl.style.opacity = "0";
        sfx(p.svg, "ふわっ", 290, 160, 32);
        done(p, panel5, 0.14, 1000);
      }
    };
  }

  /* =====================================================================
     PANEL 5 — Lid on, then wait. The message appears in the steam.
     ===================================================================== */
  function panel5() {
    const p = makePanel({ h: 330, caption: "Lid on. Now, we wait.",
      label: "A lid on the pan. Steam fogs the lid and a message appears: " + lidMessage });
    p.el.classList.add("ot-live");
    draw(p.svg, ART.backdrop(330));
    draw(p.svg, `<g transform="translate(200 150)">${ART.sun(118)}</g>`).style.opacity = ".9";
    draw(p.svg, ART.pan(), "translate(200 262)");
    const kat = draw(p.svg, ART.katsu(state.kind) + `<g transform="scale(1)">${ART.egg()}</g>`, "translate(200 258) scale(.62)");
    kat.style.setProperty("--kc", katsuColour(1));
    kat.querySelectorAll(".ot-piece").forEach(pc => pc.setAttribute("transform", `translate(${(+pc.dataset.i) * 7} 0)`));
    const lid = draw(p.svg, ART.lid(), "translate(200 90) scale(.9)");
    lid.classList.add("ot-move");
    const steamG = draw(p.svg, ART.steam(1.4), "translate(200 230)");
    setSteam(steamG, 0.5);
    const fogDiv = document.createElement("div");
    fogDiv.className = "ot-fog";
    fogDiv.setAttribute("aria-live", "polite");
    const words = lidMessage.split(/\s+/);
    words.forEach((w, i) => {
      const s = document.createElement("span");
      s.textContent = w + (i < words.length - 1 ? " " : "");
      fogDiv.append(s);
    });
    p.el.append(fogDiv);
    let phase = "lid", t = 0, idle = 0, started = false;
    const h = hint(p, 50, 26, "put the lid on");
    const fog = lid.querySelector(".ot-lidfog");

    function lidOn() {
      if (phase !== "lid") return;
      phase = "wait"; t = 0;
      h.gone();
      lid.setAttribute("transform", "translate(200 252) scale(1.14)");
      sfx(p.svg, "コトッ", 320, 200, 28);
      p.el.classList.remove("ot-live");
    }

    p.svg.addEventListener("pointerdown", () => { started = true; lidOn(); });

    const spans = [...fogDiv.children];
    tickFn = dt => {
      if (phase === "lid") {
        if (started) { idle += dt; if (idle > 3) lidOn(); }
        return;
      }
      if (phase === "wait") {
        t += dt;
        // Fog builds over the lid, then the words appear one by one (about 7 seconds).
        if (fog) fog.setAttribute("opacity", Math.min(0.55, t / 2).toFixed(2));
        setSteam(steamG, Math.min(0.9, 0.5 + t / 8));
        const showUpTo = Math.floor(((t - 1.2) / 6.5) * spans.length);
        spans.forEach((s, i) => { if (i <= showUpTo) s.classList.add("ot-on"); });
        if (t > 10.5) {
          phase = "lift";
          lid.setAttribute("transform", "translate(200 40) scale(.9)");
          lid.style.transition = "transform 1.1s ease, opacity 1.1s ease";
          lid.style.opacity = "0";
          fogDiv.style.transition = "opacity 1s ease";
          fogDiv.style.opacity = "0";
          sfx(p.svg, "ほかほか", 200, 170, 36);
          done(p, panel6, 0.22, 1400);
        }
      }
    };
  }

  /* =====================================================================
     PANEL 6 — Onto the rice, then the toppings
     ===================================================================== */
  function panel6() {
    const p = makePanel({ h: 330, caption: "Slide it onto the rice. A little green, a little ginger.",
      label: "A bowl of white rice. Tip the pan so the katsu and egg slide on top, then tap to add spring onion and pickled ginger." });
    p.el.classList.add("ot-live");
    draw(p.svg, ART.backdrop(330));
    draw(p.svg, ART.riceBowl(), "translate(200 214)");
    const panG = draw(p.svg, ART.pan(), "translate(150 92) scale(.6) rotate(0)");
    panG.classList.add("ot-move");
    const kat = draw(p.svg, `<g opacity=".9">${ART.egg()}</g>` + ART.katsu(state.kind), "translate(150 90) scale(.42)");
    kat.classList.add("ot-move");
    kat.style.setProperty("--kc", katsuColour(1));
    kat.querySelectorAll(".ot-piece").forEach(pc => pc.setAttribute("transform", `translate(${(+pc.dataset.i) * 7} 0)`));
    const tops = draw(p.svg, "", "translate(200 196)");
    const steamG = draw(p.svg, ART.steam(1.3), "translate(200 160)");
    setSteam(steamG, 0.75);
    let phase = "tip", taps = 0, idle = 0, started = false;
    const h = hint(p, 37, 28, "tip the pan");

    function tip() {
      if (phase !== "tip") return;
      phase = "slide";
      h.gone();
      panG.setAttribute("transform", "translate(230 92) scale(.6) rotate(28)");
      kat.setAttribute("transform", "translate(200 194) scale(.66)");
      sfx(p.svg, "するっ", 320, 150, 30);
      later(() => {
        phase = "top"; idle = 0;
        panG.style.transition = "opacity .8s ease, transform .9s ease";
        panG.style.opacity = "0";
        p.h2 = hint(p, 50, 58, "tap to add toppings");
      }, 1000);
    }

    function topping() {
      if (phase !== "top") return;
      taps++;
      idle = 0;
      if (p.h2) p.h2.gone();
      let m = "";
      for (let i = 0; i < 4; i++) {
        const x = -60 + ((taps * 37 + i * 41) % 120), y = -14 + ((taps * 13 + i * 9) % 22);
        m += `<g transform="translate(${x} ${y}) rotate(${(i * 47 + taps * 31) % 180})">${i % 2 ? ART.ginger() : ART.onionRing()}</g>`;
      }
      tops.insertAdjacentHTML("beforeend", `<g class="ot-pop" style="animation:none">${m}</g>`);
      if (taps >= 3) { phase = "done"; done(p, panel7, 0.16, 900); }
    }

    p.svg.addEventListener("pointerdown", () => {
      started = true;
      if (phase === "tip") tip(); else topping();
    });
    tickFn = dt => {
      if (!started) return;
      idle += dt;
      if (phase === "tip" && idle > 3) tip();
      if (phase === "top" && idle > 3) topping();
    };
  }

  /* =====================================================================
     PANEL 7 — The handover
     ===================================================================== */
  function panel7() {
    const p = makePanel({ h: 400, caption: "",
      label: "The chef holds out a steaming bowl and says: One regular, for " + toName + ". Merry Christmas." });
    p.el.classList.add("ot-live");
    draw(p.svg, `<rect width="400" height="400" fill="#fbf4e6"/>`);
    draw(p.svg, ART.sun(140), "translate(160 146)");
    draw(p.svg, ART.chef(), "translate(166 136)");
    const bowlG = draw(p.svg,
      `<g transform="translate(0 0) scale(.86)">${ART.riceBowl()}</g>
       <g transform="translate(0 -20) scale(.58)" style="--kc:${katsuColour(1)}"><g opacity=".9">${ART.egg()}</g>${ART.katsu(state.kind)}</g>
       <g transform="translate(0 -22)">${[[-30, -6], [8, -12], [30, 2], [-6, 4]].map(([x, y], i) =>
         `<g transform="translate(${x} ${y})">${i % 2 ? ART.ginger() : ART.onionRing()}</g>`).join("")}</g>
       ${ART.hands()}
       <g transform="translate(0 -40)">${ART.steam(1.2)}</g>`,
      "translate(166 300)");
    bowlG.classList.add("ot-move");
    bowlG.style.cursor = "pointer";
    bowlG.style.transformBox = "fill-box";
    setSteam(bowlG, 0.9);
    p.svg.querySelectorAll(".ot-piece").forEach(pc => pc.setAttribute("transform", `translate(${(+pc.dataset.i) * 7} 0)`));

    const bubble = document.createElement("div");
    bubble.className = "ot-bubble";
    bubble.textContent = "One regular, for " + toName + ". Merry Christmas.";
    p.el.append(bubble);
    const h = hint(p, 48, 80, "take the bowl");
    let taken = false;

    function take() {
      if (taken) return;
      taken = true;
      h.gone();
      bowlG.setAttribute("transform", "translate(180 320) scale(1.22)");
      warmUp(0.2);
      p.el.style.setProperty("--pw", "1");
      const end = document.createElement("p");
      end.className = "ot-end";
      end.textContent = "Same time next week?";
      strip.append(end);
      later(() => strip.scrollTo({ top: strip.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" }), 200);
      later(() => {
        if (state.finished) return;
        state.finished = true;
        cardComplete();
      }, 2200);
    }
    p.svg.addEventListener("pointerdown", take);
  }

  panel1();

  return function stopGame() {
    alive = false;
    cancelAnimationFrame(raf);
    timers.forEach(t => clearTimeout(t));
    timers.clear();
    tickFn = null;
  };
}
