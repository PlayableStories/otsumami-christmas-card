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
    .ot-cap { position:absolute; left:8px; top:8px; max-width:68%; background:var(--paper); border:2.5px solid var(--ink);
      padding:4px 9px 5px; font: 15px/1.25 'Yuji Syuku', Caveat, Georgia, serif; z-index:3;
      box-shadow: 2px 2px 0 rgba(27,26,26,.2); }
    .ot-bubble { position:absolute; right:10px; top:10px; max-width:58%; background:#fff; border:3px solid var(--ink);
      border-radius: 22px 22px 22px 6px; padding:8px 12px 9px; font: 17px/1.3 'Yuji Syuku', Caveat, Georgia, serif; z-index:3;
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
    .ot-steam path { fill:none; stroke:#fff; stroke-width:6; stroke-linecap:round; opacity:.0;
      transform-box: fill-box; transform-origin: 50% 100%; animation: ot-rise 3.2s ease-in-out infinite; }
    .ot-steam path:nth-child(2) { animation-delay: 1.1s } .ot-steam path:nth-child(3) { animation-delay: 2.1s }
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
      .ot-hint i, .ot-steam path, .ot-bub, .ot-snow { animation:none; }
      .ot-steam path { opacity: var(--so, .5); }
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
  const ART = {
    // Shared filters, patterns and clip paths (put in the page once).
    defs() {
      const strips = [[-120, -49], [-49, -16], [-16, 17], [17, 50], [50, 120]];
      return `
        <filter id="ot-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/>
          <feDisplacementMap in="SourceGraphic" scale="2.6"/>
        </filter>
        <filter id="ot-brush" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="7"/>
          <feDisplacementMap in="SourceGraphic" scale="14"/>
        </filter>
        <pattern id="ot-wave" width="28" height="14" patternUnits="userSpaceOnUse">
          <rect width="28" height="14" fill="#1f3a6b"/>
          <g fill="none" stroke="#faf6ee" stroke-width="1.6">
            <path d="M0 14 a14 14 0 0 1 28 0"/><path d="M5 14 a9 9 0 0 1 18 0"/><path d="M10 14 a4 4 0 0 1 8 0"/>
            <path d="M-14 7 a14 14 0 0 1 28 0"/><path d="M14 7 a14 14 0 0 1 28 0"/>
          </g>
        </pattern>
        <pattern id="ot-panko" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#8a5a1c" opacity=".45"/>
          <circle cx="6.5" cy="5" r="1" fill="#fff3d0" opacity=".55"/>
          <circle cx="3" cy="7.5" r=".9" fill="#8a5a1c" opacity=".35"/>
        </pattern>
        <pattern id="ot-brick" width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="40" height="20" fill="#2b3a55"/>
          <path d="M0 10 H40 M20 0 V10 M0 10 V20 M40 10 V20" stroke="#1d2840" stroke-width="2"/>
        </pattern>
        <clipPath id="ot-shape-chicken"><path d="${ART.cutletPath("chicken")}"/></clipPath>
        <clipPath id="ot-shape-aubergine"><path d="${ART.cutletPath("aubergine")}"/></clipPath>
        ${strips.map((s, i) => `<clipPath id="ot-clip${i}"><rect x="${s[0]}" y="-60" width="${s[1] - s[0]}" height="120"/></clipPath>`).join("")}
      `;
    },

    cutletPath(kind) {
      return kind === "aubergine"
        ? "M-82,0 C-82,-24 -42,-28 0,-27 C44,-28 82,-22 82,0 C82,22 44,28 0,27 C-42,28 -82,24 -82,0Z"
        : "M-78,-8 C-80,-32 -40,-38 -8,-34 C26,-38 72,-36 78,-10 C84,14 62,33 20,32 C-20,37 -72,35 -78,10 Z";
    },

    // The breaded cutlet, as 5 strips that can be pulled apart.
    // Colour comes from the CSS variable --kc on any parent (pale → golden).
    katsu(kind) {
      const k = kind === "aubergine" ? "aubergine" : "chicken";
      const inside = k === "aubergine" ? "#d9d4a2" : "#f4ead8";
      const edges = [-49, -16, 17, 50];
      let out = `<g class="ot-katsu">`;
      for (let i = 0; i < 5; i++) {
        out += `<g class="ot-piece ot-move" data-i="${i}"><g clip-path="url(#ot-clip${i})"><g clip-path="url(#ot-shape-${k})">
          <rect x="-90" y="-45" width="180" height="90" style="fill:var(--kc,#efe0b8)"/>
          <rect x="-90" y="-45" width="180" height="90" fill="url(#ot-panko)"/>
          ${i > 0 ? `<rect class="ot-xsec ot-fade" x="${edges[i - 1]}" y="-45" width="4" height="90" fill="${inside}" opacity="0"/>` : ""}
          ${i < 4 ? `<rect class="ot-xsec ot-fade" x="${edges[i] - 4}" y="-45" width="4" height="90" fill="${inside}" opacity="0"/>` : ""}
        </g></g></g>`;
      }
      out += `<path d="${ART.cutletPath(k)}" fill="none" stroke="${INK}" stroke-width="4" filter="url(#ot-rough)" class="ot-katsu-line ot-fade"/>`;
      if (k === "aubergine") out += `<path d="M-74,-14 C-50,-27 40,-28 74,-14" fill="none" stroke="#5b2a6b" stroke-width="5" stroke-linecap="round" class="ot-katsu-line ot-fade"/>`;
      return out + `</g>`;
    },

    sun(r) {
      return `<circle r="${r}" fill="#c8281e" filter="url(#ot-brush)" opacity=".95"/>`;
    },

    steam(scale) {
      const s = scale || 1;
      return `<g class="ot-steam" transform="scale(${s})">
        <path d="M-18 0 c-10 -14 10 -24 0 -40 c-8 -12 6 -20 2 -30"/>
        <path d="M2 0 c-10 -14 10 -24 0 -40 c-8 -12 6 -20 2 -30"/>
        <path d="M22 0 c-10 -14 10 -24 0 -40 c-8 -12 6 -20 2 -30"/>
      </g>`;
    },

    // Panel 1: the railway arch stall at night.
    street() {
      let snow = "";
      for (let i = 0; i < 26; i++) {
        const x = (i * 53) % 400, d = 5 + (i % 5) * 1.7, dl = -(i * 0.77) % d;
        snow += `<circle class="ot-snow" cx="${x}" cy="${(i * 37) % 60}" r="${1.5 + (i % 3)}" fill="#fff" opacity=".85"
          style="animation-duration:${d}s;animation-delay:${dl}s"/>`;
      }
      return `
        <rect width="400" height="300" fill="#1c2742"/>
        <rect width="400" height="300" fill="url(#ot-brick)"/>
        <path d="M40 300 V150 Q40 40 200 40 Q360 40 360 150 V300 Z" fill="#141b2e" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <rect x="70" y="190" width="260" height="110" fill="#6b4a2e" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <rect x="62" y="180" width="276" height="16" fill="#8a6440" stroke="${INK}" stroke-width="4"/>
        <g transform="translate(104 96)">
          <rect x="-14" y="-6" width="28" height="44" rx="12" fill="#c8281e" stroke="${INK}" stroke-width="4"/>
          <path d="M-14 8 H14 M-14 24 H14" stroke="${INK}" stroke-width="2"/>
          <circle r="34" cy="16" fill="#f3b35c" opacity=".12"/>
        </g>
        <path d="M200 150 h-2" />
        ${snow}
        <g transform="translate(262 118) rotate(3)">
          <rect x="-58" y="-46" width="116" height="104" fill="#fff" stroke="${INK}" stroke-width="4" filter="url(#ot-rough)"/>
          <circle cx="0" cy="-40" r="5" fill="#c8281e" stroke="${INK}" stroke-width="2"/>
          <text x="0" y="-16" text-anchor="middle" font-family="'Yuji Syuku', Georgia, serif" font-size="16" fill="${INK}">THE REGULAR</text>
          <path d="M-44 -6 H44" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 3"/>
          <text x="0" y="18" text-anchor="middle" font-family="Caveat, cursive" font-size="20" fill="${INK}">for</text>
          <text class="ot-name" x="0" y="42" text-anchor="middle" font-family="Caveat, cursive" font-size="24" fill="#c8281e"></text>
        </g>
        <g transform="translate(176 262)" class="ot-breath">
          <ellipse rx="40" ry="10" fill="#fff" opacity=".12"/>
        </g>`;
    },

    pot() {
      return `
        <path d="M-110 -10 L-96 70 Q-90 88 -70 88 H70 Q90 88 96 70 L110 -10 Z" fill="#2a2a30" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <ellipse rx="112" ry="22" fill="#3a3a42" stroke="${INK}" stroke-width="5"/>
        <ellipse class="ot-oil" rx="100" ry="16" cy="2" fill="#c9922f"/>
        <path d="M-112 4 h-26 M112 4 h26" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;
    },

    chopsticks() {
      return `<g stroke="${INK}" stroke-width="2"><rect x="-4" y="-150" width="7" height="150" fill="#c9a26a" transform="rotate(-8)"/>
        <rect x="6" y="-150" width="7" height="150" fill="#c9a26a" transform="rotate(6)"/></g>`;
    },

    board() {
      return `<rect x="-140" y="-56" width="280" height="112" rx="10" fill="#d8b27e" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <path d="M-120 -30 h80 M-60 10 h140 M-110 36 h60" stroke="#b58c58" stroke-width="2"/>`;
    },

    knife() {
      return `<g><path d="M-8 -120 L10 -120 L12 10 L-8 22 Z" fill="#dfe6ea" stroke="${INK}" stroke-width="4"/>
        <rect x="-10" y="-176" width="24" height="58" rx="6" fill="#4a2e1c" stroke="${INK}" stroke-width="4"/></g>`;
    },

    pan() {
      return `<path d="M120 -4 L196 -16" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
        <path d="M120 -4 L196 -16" stroke="#6b4a2e" stroke-width="10" stroke-linecap="round"/>
        <ellipse rx="128" ry="52" fill="#2e2e34" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <ellipse rx="112" ry="42" cy="2" fill="#7d4318"/>
        <g stroke="#f1e6c6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9">
          <path d="M-80 -6 q14 -12 28 0"/><path d="M40 20 q14 -12 28 0"/><path d="M-30 26 q14 -12 28 0"/>
          <path d="M60 -16 q14 -12 28 0"/><path d="M-70 18 q10 -10 22 0"/>
        </g>`;
    },

    // Beaten egg, simmered over the katsu. Scaled from 0 to 1 by the game.
    egg() {
      return `<g class="ot-egg">
        <path d="M-92 -6 C-80 -30 -40 -26 -20 -34 C10 -40 40 -24 70 -30 C96 -26 100 0 88 14 C70 34 30 24 0 32 C-30 38 -70 30 -90 16 Z"
          fill="#f2c94c" opacity=".92" stroke="#c99a1f" stroke-width="2"/>
        <path d="M-60 -10 C-40 -22 -10 -6 10 -16 C30 -24 50 -6 62 -12" fill="none" stroke="#fff6dc" stroke-width="9" stroke-linecap="round" opacity=".9"/>
        <path d="M-50 16 C-30 6 -10 20 16 12" fill="none" stroke="#fff6dc" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      </g>`;
    },

    eggBowl() {
      return `<path d="M-40 -10 Q-38 30 0 32 Q38 30 40 -10 Z" fill="#faf6ee" stroke="${INK}" stroke-width="4"/>
        <ellipse cy="-10" rx="40" ry="10" fill="#f2c94c" stroke="${INK}" stroke-width="4"/>`;
    },

    lid() {
      return `<path d="M-132 0 Q-128 -78 0 -82 Q128 -78 132 0 Z" fill="#c9cfd6" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <ellipse rx="132" ry="12" fill="#aab2bb" stroke="${INK}" stroke-width="5"/>
        <rect x="-20" y="-100" width="40" height="20" rx="8" fill="#4a2e1c" stroke="${INK}" stroke-width="4"/>
        <path class="ot-lidfog" d="M-126 -4 Q-122 -74 0 -78 Q122 -74 126 -4 Z" fill="#ffffff" opacity="0"/>`;
    },

    riceBowl() {
      return `<path d="M-118 0 Q-112 92 0 96 Q112 92 118 0 Z" fill="url(#ot-wave)" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <path d="M-40 92 Q0 100 40 92 L36 110 H-36 Z" fill="#1f3a6b" stroke="${INK}" stroke-width="4"/>
        <ellipse rx="118" ry="20" fill="#f4f1ea" stroke="${INK}" stroke-width="5"/>
        <path d="M-104 -2 Q-80 -40 0 -42 Q80 -40 104 -2 Z" fill="#fbfaf6" stroke="#d8d2c4" stroke-width="2"/>
        <g fill="#e6e0d2">${[[-60, -18], [-30, -28], [0, -22], [30, -30], [60, -16], [-10, -36], [44, -8], [-50, -6]]
          .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6"/>`).join("")}</g>`;
    },

    onionRing() {
      return `<circle r="5" fill="#9fd47a" stroke="#3f7a2a" stroke-width="2.5"/>`;
    },
    ginger() {
      return `<rect x="-9" y="-2.5" width="18" height="5" rx="2" fill="#e8697d" stroke="#a83a4c" stroke-width="1.5"/>`;
    },

    // The chef, holding a bowl out towards you. Echoes the Otsumami Japan logo.
    chef() {
      return `
        <path d="M-150 260 Q-150 150 -60 130 L60 130 Q150 150 150 260 Z" fill="#22232b" stroke="${INK}" stroke-width="5" filter="url(#ot-rough)"/>
        <path d="M-56 132 L-40 260 M56 132 L40 260" stroke="#b5875a" stroke-width="16"/>
        <path d="M-24 128 L0 160 L24 128" fill="#f0c9a0" stroke="${INK}" stroke-width="3"/>
        <path d="M-58 -6 Q-74 -30 -60 -58 M58 -6 Q76 -28 62 -58" stroke="#b9b6b0" stroke-width="10" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="20" rx="58" ry="70" fill="#f0c9a0" stroke="${INK}" stroke-width="5"/>
        <path d="M-56 30 Q-58 100 0 104 Q58 100 56 30 Q40 62 0 60 Q-40 62 -56 30 Z" fill="#cfcbc4" stroke="${INK}" stroke-width="3"/>
        <path d="M-22 66 Q0 84 22 66 Q0 74 -22 66 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <path d="M-62 -6 Q-66 -76 0 -80 Q66 -76 62 -6 Q30 -26 0 -24 Q-30 -26 -62 -6 Z" fill="url(#ot-wave)" stroke="${INK}" stroke-width="5"/>
        <path d="M54 -20 q30 -6 34 18 q-22 -4 -30 6 z" fill="#1f3a6b" stroke="${INK}" stroke-width="4"/>
        <g fill="rgba(255,255,255,.15)" stroke="${INK}" stroke-width="6">
          <circle cx="-24" cy="14" r="17"/><circle cx="24" cy="14" r="17"/></g>
        <path d="M-7 12 h14" stroke="${INK}" stroke-width="5"/>
        <path d="M-31 16 q7 -7 14 0 M17 16 q7 -7 14 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <path d="M-4 30 q4 10 8 0" stroke="${INK}" stroke-width="3" fill="none"/>`;
    },

    hands() {
      return `<ellipse cx="-104" cy="18" rx="26" ry="20" fill="#f0c9a0" stroke="${INK}" stroke-width="4"/>
        <ellipse cx="104" cy="18" rx="26" ry="20" fill="#f0c9a0" stroke="${INK}" stroke-width="4"/>`;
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
    draw(p.svg, `<rect width="400" height="320" fill="#efe6d4"/>`);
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
    draw(p.svg, `<rect width="400" height="280" fill="#ece2cf"/>`);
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
    draw(p.svg, `<rect width="400" height="330" fill="#eadfc9"/>`);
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
    draw(p.svg, `<rect width="400" height="330" fill="#e8dcc4"/>`);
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
    draw(p.svg, `<rect width="400" height="330" fill="#f1e3c4"/>`);
    draw(p.svg, ART.riceBowl(), "translate(200 214)");
    const panG = draw(p.svg, ART.pan(), "translate(150 92) scale(.6) rotate(0)");
    panG.classList.add("ot-move");
    const kat = draw(p.svg, ART.katsu(state.kind) + ART.egg(), "translate(150 90) scale(.42)");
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
    draw(p.svg, `<rect width="400" height="400" fill="#faf0dc"/>`);
    draw(p.svg, ART.sun(140), "translate(170 150)");
    draw(p.svg, ART.chef(), "translate(190 140)");
    const bowlG = draw(p.svg,
      `<g transform="translate(0 0) scale(.78)">${ART.riceBowl()}</g>
       <g transform="translate(0 -18) scale(.52)" style="--kc:${katsuColour(1)}">${ART.katsu(state.kind)}${ART.egg()}</g>
       <g transform="translate(0 -22)">${[[-30, -6], [8, -12], [30, 2], [-6, 4]].map(([x, y], i) =>
         `<g transform="translate(${x} ${y})">${i % 2 ? ART.ginger() : ART.onionRing()}</g>`).join("")}</g>
       ${ART.hands()}
       <g transform="translate(0 -40)">${ART.steam(1.2)}</g>`,
      "translate(190 312)");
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
      bowlG.setAttribute("transform", "translate(200 330) scale(1.25)");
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
