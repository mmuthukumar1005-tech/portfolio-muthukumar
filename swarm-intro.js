(() => {
  "use strict";

  const curtain = document.getElementById("introCurtain");
  const canvas = document.getElementById("swarmCanvas");
  if (!curtain || !canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const els = {
    pct: document.getElementById("swarmPct"),
    liveBar: document.getElementById("swarmLiveBar"),
    agentCount: document.getElementById("swarmAgentCount"),
    layers: document.getElementById("swarmLayers"),
    roster: document.getElementById("swarmRoster"),
    task: document.getElementById("swarmTask"),
    taskDot: document.getElementById("swarmTaskDot"),
    count: document.getElementById("swarmCount"),
    bar: document.getElementById("swarmBar"),
    skip: document.getElementById("introSkipBtn")
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;
  const FONT_DISPLAY = '"Bahnschrift Condensed", "Arial Narrow", "Impact", sans-serif';
  const FONT_SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';
  const FONT_MONO = '"Cascadia Mono", Consolas, "Courier New", monospace';

  const AGENTS = [
    { name: "Bex", role: "Architect", color: "#60A5FA" },
    { name: "Dot", role: "Copy", color: "#FACC15" },
    { name: "Fox", role: "Stylist", color: "#FB923C" },
    { name: "Max", role: "Type", color: "#C084FC" },
    { name: "Ari", role: "Scout", color: "#2DD4BF" },
    { name: "Lyn", role: "Data", color: "#F472B6" },
    { name: "Hex", role: "UI", color: "#34D399" },
    { name: "Neo", role: "SEO", color: "#38BDF8" },
    { name: "Kit", role: "Motion", color: "#A78BFA" },
    { name: "Ivo", role: "Cloud", color: "#22D3EE" },
    { name: "Eon", role: "Layout", color: "#A3E635" },
    { name: "Cal", role: "QA", color: "#FB7185" },
    { name: "Gem", role: "Polish", color: "#FBBF24" },
    { name: "Rio", role: "Ship", color: "#818CF8" }
  ];

  const PHASES = [
    { id: "scan", start: 0.0, end: 0.95, lead: "Ari", task: "Ari is scanning the page…" },
    { id: "frame", start: 0.95, end: 2.15, lead: "Bex", task: "Bex is framing the hero…" },
    { id: "capsules", start: 2.15, end: 3.25, lead: "Fox", task: "Fox is sculpting 7 capsules…" },
    { id: "headline", start: 3.25, end: 4.7, lead: "Dot", task: "Dot is typing the headline…" },
    { id: "bottom", start: 4.7, end: 5.7, lead: "Lyn", task: "Lyn is filling CTAs & stats…" },
    { id: "polish", start: 5.7, end: 6.55, lead: "Cal", task: "Cal is checking every layer…" },
    { id: "reveal", start: 6.55, end: 7.45, lead: "Rio", task: "Rio is shipping the live preview…" }
  ];
  const TOTAL = PHASES[PHASES.length - 1].end;
  const P1 = PHASES[1].start, P2 = PHASES[2].start, P3 = PHASES[3].start;
  const P4 = PHASES[4].start, P5 = PHASES[5].start, P6 = PHASES[6].start;
  const SCAN_END = PHASES[0].end;

  const CAP_GRADIENTS = [
    ["#ffe071", "#ffb81c", "#e88a00", "#382000"],
    ["#ffd15c", "#ff8a00", "#e65c00", "#351800"],
    ["#fff4df", "#f8dfb9", "#d9b27f", "#3a2915"],
    ["#ff9a7a", "#ff5a2f", "#e43c1d", "#3b1309"],
    ["#ffd08a", "#ff9a48", "#e26a1d", "#3c220c"],
    ["#ffe27a", "#ffc233", "#d99500", "#3a2804"],
    ["#ffefc7", "#ffd47a", "#dba33c", "#3a270d"]
  ];
  const CAP_LABELS = ["SEO", "GA4", "DATA", "SQL", "BI", "ADS", "WEB"];
  const CAP_LABEL_DARK = [false, false, true, false, false, false, true];
  const STATS = [
    { value: 3, suffix: " MOS", decimals: 0, final: "3 MOS", label: "Ongoing Digital Marketing & SEO Internship" },
    { value: 76.6, suffix: "%", decimals: 1, final: "76.6%", label: "B.Sc. (IT) • Bharathiar University (2026)" },
    { value: 4, suffix: " CERTS", decimals: 0, final: "4 CERTS", label: "SQL, Python, DBMS & Oracle Cloud" },
    { value: 1, suffix: "ST PLACE", decimals: 0, final: "1ST PLACE", label: "Technical Connection (2024)" }
  ];
  const LEAD_COPY = "I'm Muthukumar M, a Digital Marketing Executive Intern and B.Sc. (IT) graduate from Coimbatore shaping search visibility, BI dashboards, and full-stack web tools so brands don't just publish, they rank and convert.";

  const state = {
    running: false,
    simTime: 0,
    wallTime: 0,
    lastNow: 0,
    raf: 0,
    finishTimer: 0,
    finishCallback: null,
    finishNotified: false,
    layerTotal: 547,
    width: 1,
    height: 1,
    dpr: 1,
    mobile: false,
    geom: null,
    stage: { x: 0, y: 0, w: 0, h: 0, scale: 1 },
    anchors: null,
    activeAgents: null,
    trails: [],
    attract: { active: false, x: 0, y: 0, mix: 0, clientX: 0, clientY: 0 },
    hud: { pct: -1, built: -1, task: "", color: "", agents: -1 }
  };

  // ---------- Small math + canvas helpers ----------
  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => clamp(v, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (p) => 1 - Math.pow(1 - clamp01(p), 3);
  const easeOutQuint = (p) => 1 - Math.pow(1 - clamp01(p), 5);
  const easeInOut = (p) => {
    const x = clamp01(p);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeIn = (p) => Math.pow(clamp01(p), 3);
  const easeOutBack = (p, s = 1.25) => {
    const x = clamp01(p) - 1;
    return 1 + (s + 1) * x * x * x + s * x * x;
  };

  function setFont(c, weight, size, family, spacing = "0px") {
    c.font = `${weight} ${size}px ${family}`;
    if ("letterSpacing" in c) c.letterSpacing = spacing;
  }
  function measureText(text, weight, size, family, spacing = "0px") {
    ctx.save();
    setFont(ctx, weight, size, family, spacing);
    const w = ctx.measureText(text).width;
    ctx.restore();
    return w;
  }
  function wrapLines(text, weight, size, family, maxW, spacing = "0px") {
    ctx.save();
    setFont(ctx, weight, size, family, spacing);
    const words = text.split(/\s+/);
    const out = [];
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(test).width > maxW) {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
    ctx.restore();
    return out;
  }
  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }
  function fillRoundRect(c, x, y, w, h, r, fill) {
    roundRectPath(c, x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
  }
  function strokeRoundRect(c, x, y, w, h, r, stroke, lw = 1) {
    roundRectPath(c, x, y, w, h, r);
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
  function drawSpacedText(c, text, x, y, weight, size, family, color, spacing = "0px", align = "left") {
    setFont(c, weight, size, family, spacing);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "alphabetic";
    c.fillText(text, x, y);
  }

  // ---------- Responsive virtual-stage geometry ----------
  function buildGeometry(mobile) {
    const VW = mobile ? 430 : 1160;
    const VH = 760;
    const PAD = mobile ? 22 : 54;
    const left = PAD;
    const right = VW - PAD;
    const cx = VW / 2;
    const chromeH = mobile ? 34 : 38;
    const g = { mobile, vw: VW, vh: VH, pad: PAD, left, right, cx, chromeH };

    // Mini navigation
    const navY = mobile ? 46 : 58;
    const navH = mobile ? 26 : 30;
    const logoSize = mobile ? 26 : 30;
    const brandSize = mobile ? 8.2 : 10;
    const contactW = mobile ? 70 : 88;
    const contactH = mobile ? 25 : 28;
    const contact = { x: right - contactW, y: navY, w: contactW, h: contactH };
    let links = [];
    if (!mobile) {
      const labels = ["INTRO", "DISCIPLINES", "PROJECTS", "SKILLS", "FAQ"];
      const gap = 23;
      const widths = labels.map((l) => measureText(l, 600, 9.2, FONT_MONO, "0.7px"));
      const total = widths.reduce((a, b) => a + b, 0) + gap * (labels.length - 1);
      let x = cx - total / 2;
      labels.forEach((label, i) => {
        links.push({ label, x, width: widths[i], active: i === 0 });
        x += widths[i] + gap;
      });
    }
    g.nav = {
      y: navY, h: navH, logoX: left, logoY: navY, logoSize, brandSize,
      brandX: left + logoSize + 10, brandY: navY + (mobile ? 18 : 20),
      links, linksY: navY + 20, contact
    };

    // Meta row
    const metaKicker = mobile
      ? ["[ DIGITAL MARKETING • DATA ANALYTICS", "• FULL-STACK WEB ]"]
      : ["[ DIGITAL MARKETING • DATA ANALYTICS • FULL-STACK WEB ]"];
    const statusText = "OPEN TO WORK • COIMBATORE";
    const statusW = mobile ? 184 : 198;
    g.meta = {
      kicker: metaKicker,
      kickerX: left,
      kickerY: mobile ? 93 : 111,
      kickerLH: mobile ? 13 : 0,
      kickerSize: mobile ? 8 : 9.4,
      status: { x: mobile ? left : right - statusW, y: mobile ? 114 : 100, w: statusW, h: 21, text: statusText, size: mobile ? 7.6 : 8.4 }
    };

    // Seven glossy capsule bars
    const capGap = mobile ? 6 : 18;
    const capW = (right - left - capGap * 6) / 7;
    const capHeights = mobile ? [100, 114, 126, 108, 118, 100, 92] : [176, 198, 220, 188, 206, 174, 156];
    const capBottom = mobile ? 286 : 344;
    g.caps = {
      x: left, y: capBottom - Math.max(...capHeights), w: capW, gap: capGap,
      step: capW + capGap, heights: capHeights, bottom: capBottom,
      centers: capHeights.map((_, k) => left + k * (capW + capGap) + capW / 2)
    };

    // Readout
    g.readout = {
      x: cx,
      y: mobile ? 306 : 367,
      size: mobile ? 7.7 : 8.8,
      text: mobile
        ? "[ MOVE CURSOR OR TAP A CAPSULE TO MODULATE ]"
        : "[ MOVE CURSOR OR TAP A CAPSULE TO MODULATE THE 3D SPECTRUM ]"
    };

    // Display headline with typed sub-badge between the two lines
    const line1 = "TURNING SEARCH";
    const line2 = "INTO GROWTH WORLDS";
    const hMaxW = right - left - (mobile ? 2 : 16);
    let hSize = mobile ? 48 : 82;
    let hSpacingPx = -hSize * 0.012;
    let w1 = measureText(line1, 900, hSize, FONT_DISPLAY, `${hSpacingPx}px`);
    let w2 = measureText(line2, 900, hSize, FONT_DISPLAY, `${hSpacingPx}px`);
    const widest = Math.max(w1, w2);
    if (widest > hMaxW) {
      hSize *= hMaxW / widest;
      hSpacingPx = -hSize * 0.012;
      w1 = measureText(line1, 900, hSize, FONT_DISPLAY, `${hSpacingPx}px`);
      w2 = measureText(line2, 900, hSize, FONT_DISPLAY, `${hSpacingPx}px`);
    }
    const top1 = mobile ? 326 : 386;
    const top2 = mobile ? 390 : 484;
    const badgeText = "FOR SEO, ANALYTICS & FULL-STACK WEB";
    const badgeSize = mobile ? 8.3 : 10.2;
    const badgeW = measureText(badgeText, 900, badgeSize, FONT_MONO, "1.15px") + (mobile ? 20 : 28);
    const badgeH = mobile ? 22 : 24;
    g.headline = {
      size: hSize, spacing: `${hSpacingPx}px`,
      line1: { text: line1, x: cx, y: top1 + hSize * 0.8, width: w1, top: top1 },
      line2: { text: line2, x: cx, y: top2 + hSize * 0.8, width: w2, top: top2 },
      badge: {
        text: badgeText, x: cx - badgeW / 2, y: mobile ? 366 : 458, w: badgeW, h: badgeH,
        cx, cy: (mobile ? 366 : 458) + badgeH / 2, size: badgeSize
      }
    };

    // Lead copy, wrapped for the current stage width
    const leadSize = mobile ? 12.8 : 15;
    const leadMaxW = mobile ? right - left - 10 : 840;
    const leadLineH = mobile ? 19 : 22;
    const leadStart = mobile ? 449 : 579;
    const wrappedLead = wrapLines(LEAD_COPY, 400, leadSize, FONT_SANS, leadMaxW);
    const leadLines = wrappedLead.map((text, i) => ({
      text,
      width: measureText(text, 400, leadSize, FONT_SANS),
      x: cx,
      y: leadStart + i * leadLineH
    }));
    g.lead = { size: leadSize, lines: leadLines, maxW: leadMaxW, lineH: leadLineH, startY: leadStart, maxX: Math.max(...leadLines.map((l) => l.width)) };

    // CTA buttons
    const btnY = mobile ? 530 : 622;
    const btnH = mobile ? 36 : 38;
    const pW = mobile ? 194 : 236;
    const gW = mobile ? 180 : 196;
    const btnGap = mobile ? 8 : 12;
    const btnX = cx - (pW + gW + btnGap) / 2;
    const btnSize = mobile ? 9.2 : 10.4;
    g.buttons = {
      y: btnY, h: btnH, gap: btnGap, size: btnSize,
      primary: { x: btnX, y: btnY, w: pW, h: btnH, text: "EXPLORE WORK & 3D DEMO" },
      ghost: { x: btnX + pW + btnGap, y: btnY, w: gW, h: btnH, text: "ENHANCED RESUME VIEW" }
    };

    // Four highlight stats
    const stats = [];
    if (mobile) {
      const cw = (right - left - 8) / 2;
      const ch = 60;
      for (let i = 0; i < 4; i++) {
        stats.push({ x: left + (i % 2) * (cw + 8), y: 586 + Math.floor(i / 2) * (ch + 8), w: cw, h: ch, ...STATS[i] });
      }
    } else {
      const gap = 12;
      const cw = (right - left - gap * 3) / 4;
      for (let i = 0; i < 4; i++) {
        stats.push({ x: left + i * (cw + gap), y: 678, w: cw, h: 60, ...STATS[i] });
      }
    }
    g.stats = { cards: stats, valueSize: mobile ? 18 : 22, labelSize: mobile ? 8.5 : 9.8 };
    g.scan = { x: cx, y: VH / 2 - 8 };

    return g;
  }

  function buildAnchors(g, n) {
    const m = g.mobile;
    const capTop = (k) => ({ x: g.caps.centers[k], y: g.caps.bottom - g.caps.heights[k] - 16 });
    const capMid = (k) => ({ x: g.caps.centers[k], y: g.caps.bottom - g.caps.heights[k] * 0.5 });
    const stat = (k) => ({ x: g.stats.cards[k].x + g.stats.cards[k].w * 0.56, y: g.stats.cards[k].y + 17 });
    const btnP = { x: g.buttons.primary.x + g.buttons.primary.w - 28, y: g.buttons.primary.y + 10 };
    const btnG = { x: g.buttons.ghost.x + g.buttons.ghost.w - 26, y: g.buttons.ghost.y + 11 };
    const line1Left = { x: g.headline.line1.x - g.headline.line1.width / 2 + 44, y: g.headline.line1.y - 22 };
    const line1Right = { x: g.headline.line1.x + g.headline.line1.width / 2 - 8, y: g.headline.line1.y - 20 };
    const line2Right = { x: g.headline.line2.x + g.headline.line2.width / 2 - 8, y: g.headline.line2.y - 20 };
    const lead = g.lead.lines;
    const leadY = (i) => lead[Math.min(i, lead.length - 1)].y - 8;
    const leadLeft = { x: lead[0].x - lead[0].width / 2 + 34, y: leadY(0) };
    const leadRight = { x: lead[0].x + lead[0].width / 2 - 26, y: leadY(0) };
    const leadMid = { x: lead[0].x + 20, y: leadY(0) };
    const leadLastR = { x: lead[lead.length - 1].x + lead[lead.length - 1].width / 2 - 26, y: leadY(lead.length - 1) };
    const leadLastL = { x: lead[lead.length - 1].x - lead[lead.length - 1].width / 2 + 34, y: leadY(lead.length - 1) };
    const badge = { x: g.headline.badge.x + g.headline.badge.w - 16, y: g.headline.badge.cy - 6 };
    const readout = { x: g.cx + 70, y: g.readout.y - 7 };
    const metaL = { x: g.left + 86, y: g.meta.kickerY - 5 };
    const metaR = { x: g.meta.status.x + g.meta.status.w - 26, y: g.meta.status.y + 7 };
    const url = { x: g.cx + 40, y: g.chromeH / 2 + 4 };
    const statsMid = { x: g.cx, y: g.stats.cards[0].y + 20 };
    const capsMid = capMid(3);

    const frameList = [
      { x: m ? g.left + 8 : g.left + 4, y: m ? g.chromeH + 14 : g.chromeH + 10 },
      { x: m ? Math.min(url.x, g.vw - 64) : url.x, y: url.y },
      { x: g.cx, y: g.caps.y + 18 },
      line2Right,
      metaR,
      stat(0),
      btnP,
      metaL,
      { x: lead[0].x - lead[0].width / 2 + 34, y: leadY(0) },
      stat(3),
      { x: m ? g.left + 8 : g.left + 4, y: m ? g.vh - 40 : g.vh - 22 },
      { x: m ? g.right - 40 : g.right - 4, y: m ? g.vh - 40 : g.vh - 22 },
      badge,
      { x: m ? g.right - 40 : g.right - 2, y: m ? g.chromeH + 18 : g.chromeH + 12 }
    ];
    const capsList = [
      capTop(3),
      capMid(1),
      capMid(3),
      capTop(5),
      capTop(1),
      capMid(2),
      capMid(4),
      capTop(6),
      capTop(0),
      capMid(6),
      capTop(2),
      capMid(5),
      { x: g.caps.centers[1] - g.caps.w * 0.32, y: capTop(1).y + 16 },
      { x: g.caps.centers[4] + g.caps.w * 0.32, y: capTop(4).y + 18 }
    ];
    const headList = [
      line1Left,
      line1Right,
      capMid(5),
      line2Right,
      capMid(1),
      capTop(4),
      btnP,
      metaR,
      readout,
      stat(3),
      leadLeft,
      leadLastR,
      badge,
      btnG
    ];
    const bottomList = [
      btnP,
      leadRight,
      stat(1),
      badge,
      metaL,
      stat(0),
      btnG,
      metaR,
      readout,
      stat(2),
      leadLastL,
      leadLastR,
      stat(3),
      { x: btnG.x + 18, y: btnG.y + 16 }
    ];
    const polishList = [
      { x: g.left + 8, y: g.chromeH },
      { x: g.cx - (m ? 96 : 130), y: g.headline.badge.cy },
      capTop(2),
      { x: g.cx, y: g.chromeH - 2 },
      { x: g.right + 2, y: g.chromeH },
      { x: g.right + 2, y: g.vh / 2 },
      { x: g.right + 2, y: g.vh - 4 },
      { x: g.cx, y: g.vh - 4 },
      { x: g.left - 2, y: g.vh - 4 },
      { x: g.left - 2, y: g.vh / 2 },
      capTop(5),
      readout,
      statsMid,
      url
    ];

    const out = { 1: frameList, 2: capsList, 3: headList, 4: bottomList, 5: polishList, 6: [] };
    const rx = m ? 142 : 228;
    const ry = m ? 155 : 160;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i / n) * TAU + (i % 2 ? 0.12 : -0.05);
      const ring = i % 3 === 0 ? 0.86 : 1;
      out[6].push({ x: g.cx + Math.cos(ang) * rx * ring, y: g.vh / 2 + Math.sin(ang) * ry * ring });
    }
    for (const key of [1, 2, 3, 4, 5]) {
      out[key] = out[key].slice(0, n);
    }
    return out;
  }

  // ---------- Typing timeline (shared by drawing and agent follow logic) ----------
  const HEAD1_START = P3 + 0.08, HEAD1_DUR = 0.72;
  const BADGE_START = P3 + 0.68, BADGE_DUR = 0.28;
  const HEAD2_START = P3 + 0.88, HEAD2_DUR = 0.52;
  function typingProgress(t) {
    return {
      line1: clamp01((t - HEAD1_START) / HEAD1_DUR),
      badge: clamp01((t - BADGE_START) / BADGE_DUR),
      line2: clamp01((t - HEAD2_START) / HEAD2_DUR)
    };
  }

  // ---------- Stage chrome + annotation overlay ----------
  function drawStageChrome(c, g, alpha) {
    if (alpha <= 0) return;
    const h = g.chromeH;
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = "rgba(255,255,255,0.028)";
    c.fillRect(0, 0, g.vw, h);
    c.strokeStyle = "rgba(255,255,255,0.07)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, h + 0.5);
    c.lineTo(g.vw, h + 0.5);
    c.stroke();

    const dotR = g.mobile ? 3.6 : 4.3;
    const dotY = h / 2;
    const dotX = g.mobile ? [15, 29, 43] : [23, 41, 59];
    ["#ff6257", "#ffbd2e", "#28c840"].forEach((col, i) => {
      c.beginPath();
      c.arc(dotX[i], dotY, dotR, 0, TAU);
      c.fillStyle = col;
      c.globalAlpha = alpha * 0.85;
      c.fill();
      c.globalAlpha = alpha;
    });

    const pillW = g.mobile ? 208 : 292;
    const pillH = 21;
    const pillX = g.cx - pillW / 2;
    const pillY = dotY - pillH / 2;
    fillRoundRect(c, pillX, pillY, pillW, pillH, 10.5, "rgba(255,255,255,0.055)");
    strokeRoundRect(c, pillX, pillY, pillW, pillH, 10.5, "rgba(255,255,255,0.07)", 1);
    c.beginPath();
    c.arc(pillX + 13, dotY, 2.3, 0, TAU);
    c.fillStyle = "#34d399";
    c.fill();
    drawSpacedText(c, "muthusportfolio.vercel.app", pillX + 21, dotY + 2.9, 500, g.mobile ? 8.1 : 8.7, FONT_MONO, "rgba(255,255,255,0.62)", "0px", "left");

    if (!g.mobile) {
      c.beginPath();
      c.arc(g.vw - 99, dotY, 2.2, 0, TAU);
      c.fillStyle = "#ffb800";
      c.fill();
      drawSpacedText(c, "LIVE PREVIEW", g.vw - 22, dotY + 2.7, 700, 7.6, FONT_MONO, "rgba(255,255,255,0.38)", "0.9px", "right");
    }
    c.restore();
  }

  function drawGuides(c, g, alpha) {
    if (alpha <= 0.004) return;
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = "rgba(255,184,0,0.25)";
    c.lineWidth = 1;
    c.setLineDash([3, 5]);
    c.beginPath();
    for (const x of [g.left, g.cx, g.right]) {
      c.moveTo(x + 0.5, g.chromeH + 7);
      c.lineTo(x + 0.5, g.vh - 9);
    }
    const ys = g.mobile
      ? [g.chromeH + 7, 82, g.meta.status.y + 30, g.caps.bottom + 7, g.readout.y + 11, g.buttons.y - 5, g.stats.cards[0].y - 7]
      : [g.chromeH + 7, 92, g.meta.status.y + 31, g.caps.bottom + 8, g.readout.y + 11, g.headline.top - 6, g.lead.startY - 22, g.buttons.y - 6, g.stats.cards[0].y - 7];
    for (const y of ys) {
      c.moveTo(g.left - 13, y + 0.5);
      c.lineTo(g.right + 13, y + 0.5);
    }
    c.stroke();
    c.setLineDash([]);

    // Tiny measuring ticks along the left and top rails
    c.strokeStyle = "rgba(255,184,0,0.18)";
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const y = 46 + i * ((g.vh - 70) / 24);
      c.moveTo(8, y + 0.5);
      c.lineTo(i % 4 === 0 ? 18 : 13, y + 0.5);
    }
    c.stroke();
    c.restore();
  }

  function drawFrameDecorations(c, g, guideA, selA) {
    if (guideA > 0.004) {
      const tag = g.mobile ? "HERO · MOBILE · 390" : "HERO · DESKTOP · 1440";
      const tw = measureText(tag, 800, 8.6, FONT_MONO, "0.6px") + 18;
      c.save();
      c.globalAlpha = guideA;
      fillRoundRect(c, 14, -28, tw, 20, 5, "#ffb800");
      c.beginPath();
      c.moveTo(24, -8.5);
      c.lineTo(31, -0.5);
      c.lineTo(38, -8.5);
      c.closePath();
      c.fillStyle = "#ffb800";
      c.fill();
      drawSpacedText(c, tag, 23, -14.2, 800, 8.6, FONT_MONO, "#170e00", "0.6px");
      if (!g.mobile) {
        const rt = "14 AGENTS · LIVE BUILD";
        const rw = measureText(rt, 700, 8.2, FONT_MONO, "0.5px") + 20;
        const rx = g.vw - 14 - rw;
        fillRoundRect(c, rx, -28, rw, 20, 5, "rgba(17,15,11,0.94)");
        strokeRoundRect(c, rx, -28, rw, 20, 5, "rgba(255,184,0,0.36)", 1);
        drawSpacedText(c, rt, rx + 10, -14.4, 700, 8.2, FONT_MONO, "rgba(255,227,168,0.92)", "0.5px");
      }
      c.restore();
    }
    if (selA > 0.004) {
      c.save();
      c.globalAlpha = selA;
      const pts = [[0, 0], [g.vw, 0], [0, g.vh], [g.vw, g.vh]];
      for (const [x, y] of pts) {
        fillRoundRect(c, x - 4, y - 4, 8, 8, 2, "#ffb800");
        strokeRoundRect(c, x - 4, y - 4, 8, 8, 2, "rgba(10,8,4,0.85)", 1);
      }
      c.restore();
    }
  }

  // ---------- Stage content pieces ----------
  function drawStageNav(c, g, p) {
    if (p <= 0) return;
    const nav = g.nav;
    c.save();
    c.globalAlpha *= p;
    c.translate(0, -6 * (1 - p));

    fillRoundRect(c, nav.logoX, nav.logoY, nav.logoSize, nav.logoSize, 8, "#ffb800");
    c.fillStyle = "#0c0802";
    setFont(c, 900, nav.logoSize * 0.64, FONT_DISPLAY, "0px");
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("M", nav.logoX + nav.logoSize / 2, nav.logoY + nav.logoSize / 2 + 1);

    drawSpacedText(c, "MUTHUKUMAR M", nav.brandX, nav.brandY, 800, nav.brandSize, FONT_MONO, "#ffffff", g.mobile ? "0.5px" : "1px");

    for (const link of nav.links) {
      drawSpacedText(c, link.label, link.x, nav.linksY, link.active ? 800 : 600, 9.2, FONT_MONO, link.active ? "#ffffff" : "rgba(255,255,255,0.52)", "0.7px");
      if (link.active) {
        c.fillStyle = "#ffb800";
        c.fillRect(link.x, nav.linksY + 6, link.width, 1.6);
      }
    }

    const b = nav.contact;
    fillRoundRect(c, b.x, b.y, b.w, b.h, 7, "rgba(255,184,0,0.08)");
    strokeRoundRect(c, b.x, b.y, b.w, b.h, 7, "rgba(255,184,0,0.46)", 1);
    c.beginPath();
    c.arc(b.x + (g.mobile ? 9 : 12), b.y + b.h / 2, 2.2, 0, TAU);
    c.fillStyle = "#ffb800";
    c.fill();
    drawSpacedText(c, "CONTACT", b.x + (g.mobile ? 16 : 21), b.y + b.h / 2 + 3, 700, g.mobile ? 7 : 8.4, FONT_MONO, "#ffe1a8", "0.6px");
    c.restore();
  }

  function drawStageMeta(c, g, p) {
    if (p <= 0) return;
    const m = g.meta;
    c.save();
    c.globalAlpha *= p;
    c.translate(0, 7 * (1 - p));
    m.kicker.forEach((line, i) => {
      drawSpacedText(c, line, m.kickerX, m.kickerY + i * m.kickerLH, 700, m.kickerSize, FONT_MONO, "#ffb800", m.mobile ? "0.45px" : "0.7px");
    });
    const s = m.status;
    fillRoundRect(c, s.x, s.y, s.w, s.h, s.h / 2, "rgba(255,184,0,0.08)");
    strokeRoundRect(c, s.x, s.y, s.w, s.h, s.h / 2, "rgba(255,184,0,0.35)", 1);
    c.beginPath();
    c.arc(s.x + 12, s.y + s.h / 2, 2.5, 0, TAU);
    c.fillStyle = "#ffb800";
    c.fill();
    drawSpacedText(c, s.text, s.x + 21, s.y + s.h / 2 + 2.8, 700, s.size, FONT_MONO, "#ffe1a8", "0.45px");
    c.restore();
  }

  function drawCapsules(c, g, raw, baseAlpha) {
    if (raw <= 0) return;
    const stagger = 0.075;
    const local = raw * (1 + 6 * stagger);
    for (let k = 0; k < 7; k++) {
      const cp = clamp01(local - k * stagger);
      if (cp <= 0) continue;
      const grow = easeOut(cp);
      const w = g.caps.w;
      const x = g.caps.centers[k] - w / 2;
      const bottom = g.caps.bottom;
      const ch = Math.max(2, g.caps.heights[k] * grow);
      const y = bottom - ch;
      const r = Math.min(w / 2, ch / 2);
      const grad = CAP_GRADIENTS[k];
      const fadeIn = clamp01(cp * 4) * baseAlpha;

      c.save();
      c.globalAlpha = fadeIn;
      c.shadowColor = "rgba(255,150,20,0.32)";
      c.shadowBlur = g.mobile ? 16 : 24;
      c.shadowOffsetY = 6;
      const fill = c.createLinearGradient(x, y, x, bottom);
      fill.addColorStop(0, grad[0]);
      fill.addColorStop(0.42, grad[1]);
      fill.addColorStop(0.82, grad[2]);
      fill.addColorStop(1, grad[3]);
      roundRectPath(c, x, y, w, ch, r);
      c.fillStyle = fill;
      c.fill();
      c.shadowColor = "transparent";
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;

      c.save();
      roundRectPath(c, x, y, w, ch, r);
      c.clip();
      const gx = x + w / 2;
      const gy = y + Math.min(ch * 0.34, w * 0.56);
      const gloss = c.createRadialGradient(gx, gy, 1, gx, gy, w * 0.38);
      gloss.addColorStop(0, "rgba(255,255,255,0.56)");
      gloss.addColorStop(0.55, "rgba(255,255,255,0.14)");
      gloss.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = gloss;
      c.fillRect(x, y, w, ch * 0.62);
      const low = c.createLinearGradient(0, bottom - ch * 0.34, 0, bottom);
      low.addColorStop(0, "rgba(0,0,0,0)");
      low.addColorStop(1, "rgba(40,15,0,0.28)");
      c.fillStyle = low;
      c.fillRect(x, bottom - ch * 0.34, w, ch * 0.34);
      c.restore();

      strokeRoundRect(c, x, y, w, ch, r, "rgba(255,255,255,0.24)", 1.1);

      if (cp > 0.66) {
        c.save();
        c.globalAlpha = clamp01((cp - 0.66) / 0.22) * baseAlpha;
        setFont(c, 900, g.mobile ? 7.5 : 11.5, FONT_MONO, "0.5px");
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = CAP_LABEL_DARK[k] ? "rgba(55,35,9,0.92)" : "rgba(37,17,0,0.92)";
        c.fillText(CAP_LABELS[k], x + w / 2, y + ch * 0.61);
        c.restore();
      }
      c.restore();
    }
  }

  function drawReadout(c, g, p) {
    if (p <= 0) return;
    c.save();
    c.globalAlpha *= p;
    c.translate(0, 5 * (1 - p));
    drawSpacedText(c, g.readout.text, g.readout.x, g.readout.y + 5, 600, g.readout.size, FONT_MONO, "rgba(255,255,255,0.48)", "0.55px", "center");
    c.restore();
  }

  function drawTypedLine(c, line, progress, size, spacing, t, g) {
    if (progress <= 0) return null;
    const count = Math.ceil(progress * line.text.length);
    const txt = line.text.slice(0, count);
    const x = line.x - line.width / 2;
    c.save();
    setFont(c, 900, size, FONT_DISPLAY, spacing);
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.shadowColor = "rgba(255,255,255,0.12)";
    c.shadowBlur = 12;
    c.fillStyle = "#ffffff";
    c.fillText(txt, x, line.y);
    const tw = c.measureText(txt).width;
    c.restore();
    return { x, y: line.y, width: tw, count };
  }

  function drawHeadline(c, g, t) {
    if (t < P3) return;
    const tp = typingProgress(t);
    const h = g.headline;
    const l1 = drawTypedLine(c, h.line1, tp.line1, h.size, h.spacing, t, g);
    const l2 = drawTypedLine(c, h.line2, tp.line2, h.size, h.spacing, t, g);

    // Sub-badge pops in between the two lines
    if (tp.badge > 0) {
      const b = h.badge;
      const sc = 0.7 + 0.3 * easeOutBack(tp.badge, 1.35);
      c.save();
      c.globalAlpha = clamp01(tp.badge * 1.8);
      c.translate(b.cx, b.cy);
      c.scale(sc, sc);
      c.shadowColor = "rgba(255,120,0,0.35)";
      c.shadowBlur = 20;
      c.shadowOffsetY = 6;
      fillRoundRect(c, -b.w / 2, -b.h / 2, b.w, b.h, 4, "#ffb800");
      c.shadowColor = "transparent";
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.fillStyle = "rgba(255,255,255,0.2)";
      c.fillRect(-b.w / 2 + 4, -b.h / 2 + 2, b.w - 8, 1);
      drawSpacedText(c, b.text, 0, 3.2, 900, b.size, FONT_MONO, "#160d00", "1.15px", "center");
      c.restore();
    }

    // Blinking typing caret
    let caret = null;
    if (tp.line1 > 0 && tp.line1 < 1 && l1) {
      caret = { x: l1.x + l1.width + 4, y: h.line1.top + h.size * 0.16, h: h.size * 0.7 };
    } else if (tp.line1 >= 1 && tp.line2 <= 0) {
      caret = { x: h.line1.x + h.line1.width / 2 + 4, y: h.line1.top + h.size * 0.16, h: h.size * 0.7 };
    } else if (tp.line2 > 0 && tp.line2 < 1 && l2) {
      caret = { x: l2.x + l2.width + 4, y: h.line2.top + h.size * 0.16, h: h.size * 0.7 };
    }
    if (caret) {
      c.save();
      c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 20);
      c.fillStyle = "#ffb800";
      c.shadowColor = "rgba(255,184,0,0.8)";
      c.shadowBlur = 10;
      c.fillRect(caret.x, caret.y, 2.3, caret.h);
      c.restore();
    }

    // Editor selection box around the finished second line
    const selIn = easeOut(clamp01((t - (HEAD2_START + HEAD2_DUR - 0.05)) / 0.22));
    const selOut = 1 - easeOut(clamp01((t - P5 - 0.12) / 0.32));
    const selA = selIn * selOut;
    if (selA > 0.004) {
      const bx = h.line2.x - h.line2.width / 2 - 11;
      const by = h.line2.top + 3;
      const bw = h.line2.width + 22;
      const bh = h.size * 0.84;
      c.save();
      c.globalAlpha = selA;
      strokeRoundRect(c, bx, by, bw, bh, 4, "rgba(255,184,0,0.82)", 1.2);
      for (const [x, y] of [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]]) {
        fillRoundRect(c, x - 3, y - 3, 6, 6, 1.5, "#ffb800");
      }
      const label = `HEADLINE · ${Math.round(h.line2.width)} × ${Math.round(bh)}`;
      const lw = measureText(label, 800, 7.3, FONT_MONO, "0.4px") + 12;
      const lx = bx + bw - lw;
      const ly = by + bh + 5;
      fillRoundRect(c, lx, ly, lw, 16, 4, "rgba(255,184,0,0.94)");
      drawSpacedText(c, label, lx + 6, ly + 11, 800, 7.3, FONT_MONO, "#170e00", "0.4px");
      c.restore();
    }
  }

  function drawLead(c, g, raw) {
    if (raw <= 0) return;
    const lines = g.lead.lines;
    const n = lines.length;
    const step = n > 1 ? Math.min(0.12, 0.34 / (n - 1)) : 0;
    for (let i = 0; i < n; i++) {
      const lp = clamp01((raw - i * step) / (1 - step * (n - 1)));
      if (lp <= 0) continue;
      const line = lines[i];
      const x0 = line.x - line.width / 2;
      c.save();
      c.beginPath();
      c.rect(x0 - 2, line.y - g.lead.size * 1.15, (line.width + 4) * easeOut(lp), g.lead.size * 1.7);
      c.clip();
      setFont(c, 400, g.lead.size, FONT_SANS, "0px");
      c.textAlign = "left";
      c.textBaseline = "alphabetic";
      c.fillStyle = "rgba(255,255,255,0.62)";
      c.fillText(line.text, x0, line.y);
      c.restore();
    }
  }

  function drawCTAButton(c, b, progress, primary, size, t) {
    if (progress <= 0) return;
    const e = easeOutBack(Math.min(1, progress), 1.25);
    c.save();
    c.globalAlpha *= clamp01(progress * 1.15);
    c.translate(b.x + b.w / 2, b.y + b.h / 2);
    c.scale(0.94 + 0.06 * e, 0.86 + 0.14 * e);
    if (primary) {
      c.shadowColor = "rgba(255,150,0,0.3)";
      c.shadowBlur = 18;
      c.shadowOffsetY = 7;
      fillRoundRect(c, -b.w / 2, -b.h / 2, b.w, b.h, 8, "#ffb800");
      c.shadowColor = "transparent";
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.fillStyle = "rgba(255,255,255,0.25)";
      c.fillRect(-b.w / 2 + 5, -b.h / 2 + 2, b.w - 10, 1.2);
      drawSpacedText(c, b.text, 0, 3.5, 800, size, FONT_MONO, "#160d00", "0.8px", "center");
      // one light sheen pass during polish
      const sheen = clamp01((t - P5 - 0.05) / 0.55);
      if (sheen > 0 && sheen < 1) {
        c.save();
        roundRectPath(c, -b.w / 2, -b.h / 2, b.w, b.h, 8);
        c.clip();
        const sx = lerp(-b.w * 0.65, b.w * 0.7, easeInOut(sheen));
        const gs = c.createLinearGradient(sx - 25, 0, sx + 25, 0);
        gs.addColorStop(0, "rgba(255,255,255,0)");
        gs.addColorStop(0.5, "rgba(255,255,255,0.55)");
        gs.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = gs;
        c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        c.restore();
      }
    } else {
      fillRoundRect(c, -b.w / 2, -b.h / 2, b.w, b.h, 8, "rgba(255,255,255,0.035)");
      strokeRoundRect(c, -b.w / 2, -b.h / 2, b.w, b.h, 8, "rgba(255,255,255,0.2)", 1);
      drawSpacedText(c, b.text, 0, 3.5, 700, size, FONT_MONO, "rgba(255,255,255,0.9)", "0.8px", "center");
    }
    c.restore();
  }

  function drawStats(c, g, raw) {
    if (raw <= 0) return;
    for (let i = 0; i < 4; i++) {
      const sp = easeOut(clamp01((raw - i * 0.07) / 0.68));
      if (sp <= 0) continue;
      const card = g.stats.cards[i];
      c.save();
      c.globalAlpha *= clamp01(sp * 1.8);
      c.translate(0, 12 * (1 - sp));
      fillRoundRect(c, card.x, card.y, card.w, card.h, 10, "rgba(255,255,255,0.035)");
      strokeRoundRect(c, card.x, card.y, card.w, card.h, 10, "rgba(255,255,255,0.09)", 1);

      let valueText;
      if (i === 3) {
        valueText = sp > 0.22 ? card.final : "";
      } else {
        const val = card.value * sp;
        valueText = `${card.decimals ? val.toFixed(card.decimals) : Math.round(val)}${card.suffix}`;
      }
      const padX = g.mobile ? 12 : 14;
      setFont(c, 800, g.stats.valueSize, FONT_DISPLAY, "0.4px");
      c.textAlign = "left";
      c.textBaseline = "alphabetic";
      c.fillStyle = "#ffffff";
      c.fillText(valueText, card.x + padX, card.y + (g.mobile ? 25 : 26));

      c.save();
      setFont(c, 400, g.stats.labelSize, FONT_SANS, "0px");
      const maxW = card.w - padX * 2;
      const tw = c.measureText(card.label).width;
      const scaled = tw > maxW ? g.stats.labelSize * (maxW / tw) : g.stats.labelSize;
      if (scaled < g.stats.labelSize) setFont(c, 400, scaled, FONT_SANS, "0px");
      c.fillStyle = "rgba(255,255,255,0.5)";
      c.fillText(card.label, card.x + padX, card.y + (g.mobile ? 45 : 47));
      c.restore();
      c.restore();
    }
  }

  function drawPolishSweep(c, g, polishRaw, revealRaw) {
    if (polishRaw <= 0 || polishRaw >= 1) return;
    const p = polishRaw;
    const x = lerp(g.left - 50, g.right + 55, easeInOut(p));
    const a = Math.sin(Math.PI * p);
    const grad = c.createLinearGradient(x - 130, 0, x + 34, 0);
    grad.addColorStop(0, "rgba(255,184,0,0)");
    grad.addColorStop(0.72, `rgba(255,184,0,${0.15 * a})`);
    grad.addColorStop(1, `rgba(255,226,140,${0.44 * a})`);
    c.save();
    c.globalCompositeOperation = "screen";
    c.fillStyle = grad;
    c.fillRect(x - 130, g.chromeH, 164, g.vh - g.chromeH);
    c.fillStyle = `rgba(255,226,140,${0.55 * a})`;
    c.fillRect(x, g.chromeH, 1.5, g.vh - g.chromeH);
    c.restore();

    if (revealRaw > 0) {
      const ra = Math.sin(Math.PI * clamp01(revealRaw));
      const gl = c.createRadialGradient(g.cx, g.vh * 0.42, 20, g.cx, g.vh * 0.42, g.vw * 0.55);
      gl.addColorStop(0, `rgba(255,190,70,${0.13 * ra})`);
      gl.addColorStop(0.5, `rgba(255,110,20,${0.06 * ra})`);
      gl.addColorStop(1, "rgba(0,0,0,0)");
      c.save();
      c.globalCompositeOperation = "screen";
      c.fillStyle = gl;
      c.fillRect(0, 0, g.vw, g.vh);
      c.restore();
    }
  }

  // ---------- Main browser-window preview assembled live ----------
  function drawStage(c, g, t) {
    const shellP = easeOut(clamp01((t - (SCAN_END - 0.14)) / 0.56));
    if (shellP <= 0.002) return;
    const chromeP = easeOut(clamp01((t - (SCAN_END + 0.02)) / 0.42));
    const frameProg = easeInOut(clamp01((t - P1) / (PHASES[1].end - P1 - 0.03)));
    const guideIn = easeOut(clamp01((t - P1 - 0.06) / 0.42));
    const guideOut = 1 - easeOut(clamp01((t - P5 - 0.10) / 0.48));
    const guideA = guideIn * guideOut;
    const selOut = 1 - easeOut(clamp01((t - P5 - 0.42) / 0.32));
    const selA = guideIn * selOut;
    const navP = easeOut(clamp01((t - P2 - 0.02) / 0.46));
    const metaP = easeOut(clamp01((t - P2 - 0.12) / 0.48));
    const capsRaw = clamp01((t - P2 - 0.20) / 0.82);
    const readoutP = easeOut(clamp01((t - (P2 + 0.72)) / 0.36));
    const leadRaw = clamp01((t - P4 - 0.02) / 0.50);
    const btnP = easeOut(clamp01((t - P4 - 0.24) / 0.28));
    const btnG = easeOut(clamp01((t - P4 - 0.32) / 0.28));
    const statsRaw = clamp01((t - P4 - 0.42) / 0.52);
    const polishRaw = clamp01((t - P5) / (PHASES[5].end - P5));
    const revealRaw = clamp01((t - P6) / (PHASES[6].end - P6));
    const zoom = 0.964 + 0.036 * shellP + 0.012 * easeOut(revealRaw);
    const borderAlpha = clamp01(shellP * 1.15);

    c.save();
    c.globalAlpha = borderAlpha;
    c.translate(g.cx, g.vh / 2);
    c.scale(zoom, zoom);
    c.translate(-g.cx, -g.vh / 2);

    // Rounded window shadow shell
    c.save();
    c.shadowColor = "rgba(0,0,0,0.65)";
    c.shadowBlur = 52;
    c.shadowOffsetY = 26;
    fillRoundRect(c, 0, 0, g.vw, g.vh, 20, "#090806");
    c.restore();

    c.save();
    roundRectPath(c, 0, 0, g.vw, g.vh, 20);
    c.clip();

    const bg = c.createLinearGradient(0, 0, g.vw, g.vh);
    bg.addColorStop(0, "#110f0b");
    bg.addColorStop(0.44, "#090806");
    bg.addColorStop(1, "#070604");
    c.fillStyle = bg;
    c.fillRect(0, 0, g.vw, g.vh);

    const topGlow = c.createRadialGradient(g.cx, g.vh * 0.08, 8, g.cx, g.vh * 0.2, g.vw * 0.54);
    topGlow.addColorStop(0, "rgba(255,176,0,0.18)");
    topGlow.addColorStop(0.45, "rgba(255,110,0,0.06)");
    topGlow.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = topGlow;
    c.fillRect(0, 0, g.vw, g.vh);

    const cornerGlow = c.createRadialGradient(g.vw * 0.87, g.vh * 0.8, 8, g.vw * 0.87, g.vh * 0.8, g.vw * 0.36);
    cornerGlow.addColorStop(0, "rgba(255,76,36,0.08)");
    cornerGlow.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = cornerGlow;
    c.fillRect(0, 0, g.vw, g.vh);

    drawStageChrome(c, g, chromeP);
    drawGuides(c, g, guideA);
    drawStageNav(c, g, navP);
    drawStageMeta(c, g, metaP);
    drawCapsules(c, g, capsRaw, 1);
    drawReadout(c, g, readoutP);
    drawHeadline(c, g, t);
    if (t >= P4) {
      drawLead(c, g, leadRaw);
      drawCTAButton(c, g.buttons.primary, btnP, true, g.buttons.size, t);
      drawCTAButton(c, g.buttons.ghost, btnG, false, g.buttons.size, t);
      drawStats(c, g, statsRaw);
    }
    drawPolishSweep(c, g, polishRaw, revealRaw);
    c.restore();

    // Fine inner rim
    strokeRoundRect(c, 0.75, 0.75, g.vw - 1.5, g.vh - 1.5, 19.5, "rgba(255,255,255,0.08)", 1.2);

    // Amber selection border, drawn progressively while Bex frames the hero
    if (frameProg > 0.002) {
      const perim = 2 * (g.vw + g.vh) - 8 * 20 + TAU * 20;
      c.save();
      c.globalAlpha = borderAlpha * (0.55 + 0.45 * frameProg) * (1 - 0.45 * easeOut(revealRaw));
      c.strokeStyle = "#ffb800";
      c.lineWidth = 1.9;
      c.setLineDash([perim * frameProg, perim]);
      roundRectPath(c, 1.2, 1.2, g.vw - 2.4, g.vh - 2.4, 19);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    drawFrameDecorations(c, g, guideA, selA);
    c.restore();
  }

  // ---------- Scan state: lone badge with the swarm circling it ----------
  function pointerPath(c) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 17);
    c.lineTo(4.5, 13.1);
    c.lineTo(7.5, 20);
    c.lineTo(10.5, 18.7);
    c.lineTo(7.5, 12);
    c.lineTo(13.4, 12);
    c.closePath();
  }

  function drawScanScene(c, g, t) {
    const scanIn = easeOut(clamp01(t / 0.22));
    const scanOut = 1 - easeInOut(clamp01((t - SCAN_END) / 0.32));
    const a = scanIn * scanOut;
    if (a <= 0.003) return;
    const s = g.scan;
    const scanP = clamp01(t / SCAN_END);
    const breathe = 1 + 0.03 * Math.sin(t * 4.2);
    const arcR = g.mobile ? 49 : 54;

    c.save();
    c.globalAlpha = a;

    const halo = c.createRadialGradient(s.x, s.y, 6, s.x, s.y, g.mobile ? 118 : 150);
    halo.addColorStop(0, "rgba(255,184,0,0.18)");
    halo.addColorStop(0.48, "rgba(255,120,0,0.06)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = halo;
    c.fillRect(s.x - 190, s.y - 190, 380, 380);

    // Progress ring
    const arcSpan = TAU * 0.78;
    c.beginPath();
    c.arc(s.x, s.y, arcR, -Math.PI / 2, -Math.PI / 2 + arcSpan);
    c.strokeStyle = "rgba(255,255,255,0.08)";
    c.lineWidth = 1.6;
    c.stroke();
    c.save();
    c.beginPath();
    c.arc(s.x, s.y, arcR, -Math.PI / 2, -Math.PI / 2 + arcSpan * easeInOut(scanP));
    c.strokeStyle = "#ffb800";
    c.lineWidth = 2.2;
    c.lineCap = "round";
    c.shadowColor = "rgba(255,184,0,0.75)";
    c.shadowBlur = 10;
    c.stroke();
    c.restore();

    // Central scout badge
    c.save();
    c.translate(s.x, s.y);
    c.scale(breathe, breathe);
    c.shadowColor = "rgba(0,0,0,0.6)";
    c.shadowBlur = 22;
    c.shadowOffsetY = 10;
    fillRoundRect(c, -32, -32, 64, 64, 16, "#13110d");
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    strokeRoundRect(c, -32, -32, 64, 64, 16, "rgba(255,255,255,0.13)", 1);
    c.save();
    c.rotate(Math.sin(t * 1.3) * 0.06);
    c.setLineDash([3, 3]);
    strokeRoundRect(c, -19, -19, 38, 38, 7, "rgba(255,184,0,0.7)", 1.3);
    c.restore();
    c.save();
    c.translate(-6.5, -10.5);
    c.scale(1.02, 1.02);
    pointerPath(c);
    c.fillStyle = "#ffb800";
    c.fill();
    c.strokeStyle = "#fff3d0";
    c.lineWidth = 1.2;
    c.lineJoin = "round";
    c.stroke();
    c.restore();
    c.restore();

    drawSpacedText(c, `SWARM ONLINE · ${state.activeAgents.length} AGENTS`, s.x, s.y + (g.mobile ? 96 : 92), 800, g.mobile ? 8.6 : 9.4, FONT_MONO, "#ffb800", "1.25px", "center");
    drawSpacedText(c, "Scanning portfolio…", s.x, s.y + (g.mobile ? 116 : 111), 400, g.mobile ? 11.6 : 12.2, FONT_SANS, "rgba(255,255,255,0.58)", "0px", "center");
    c.restore();
  }

  // ---------- Swarm movement ----------
  function scanOrbitPos(i, t, g, n) {
    const ang = -Math.PI / 2 + (i / n) * TAU + t * 1.62 + Math.sin(t * 1.1 + i) * 0.06;
    const rx = g.mobile ? 148 : 190;
    const ry = g.mobile ? 138 : 122;
    const depth = 0.86 + 0.14 * Math.sin(ang + 0.6);
    const breath = 0.94 + 0.06 * Math.cos(t * 2.2 + i * 0.4);
    return {
      x: g.scan.x + Math.cos(ang) * rx * depth * breath,
      y: g.scan.y + Math.sin(ang) * ry * (0.92 + 0.08 * Math.sin(ang * 0.5 + 1))
    };
  }

  function cursorOrbitPos(i, g) {
    const att = state.attract;
    const n = state.activeAgents.length;
    const ang = -Math.PI / 2 + (i / n) * TAU + state.wallTime * 1.65;
    const outer = i % 2 === 0;
    const rx = g.mobile ? (outer ? 58 : 38) : (outer ? 132 : 86);
    const ry = g.mobile ? (outer ? 46 : 30) : (outer ? 84 : 54);
    return { x: att.x + Math.cos(ang) * rx, y: att.y + Math.sin(ang) * ry };
  }

  function buildPosition(i, t, g) {
    const n = state.activeAgents.length;
    if (t < P1) return scanOrbitPos(i, t, g, n);
    let p = 1;
    for (let k = PHASES.length - 1; k >= 1; k--) {
      if (t >= PHASES[k].start) {
        p = k;
        break;
      }
    }
    const phase = PHASES[p];
    const local = t - phase.start;
    const moveDur = 0.60;
    const m = easeInOut(clamp01(local / moveDur));
    const prev = p === 1 ? scanOrbitPos(i, P1, g, n) : state.anchors[p - 1][i];
    const cur = state.anchors[p][i];
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const swirlAmp = Math.min(g.mobile ? 34 : 112, len * 0.22);
    const swirl = Math.sin(Math.PI * m) * swirlAmp * (i % 2 ? 1 : -1);
    const settle = easeOut(clamp01((local - moveDur + 0.16) / 0.36));
    const orbitR = (g.mobile ? 6.4 : 11) * (0.3 + 0.7 * settle);
    const speed = 1.45 + (i % 5) * 0.24;
    const ang = t * speed + i * 1.93;

    let x = lerp(prev.x, cur.x, m) + (-dy / len) * swirl + Math.cos(ang) * orbitR + Math.sin(t * 2.1 + i) * 2.4 * settle;
    let y = lerp(prev.y, cur.y, m) + (dx / len) * swirl + Math.sin(ang * 1.23) * orbitR * 0.82 + Math.cos(t * 1.68 + i * 1.7) * 2.2 * settle;

    // Dot and Max shadow the live typing caret
    if (p === 3 && settle > 0) {
      const tp = typingProgress(t);
      if (i === 1) {
        const cx1 = g.headline.line1.x - g.headline.line1.width / 2 + g.headline.line1.width * tp.line1 + 9;
        const blend = 0.82 * settle;
        x = lerp(x, cx1 + Math.cos(ang) * 4, blend);
        y = lerp(y, g.headline.line1.y - 27 + Math.sin(ang * 1.2) * 4, blend);
      } else if (i === 3) {
        const blend = 0.82 * settle;
        if (tp.line2 > 0) {
          const cx2 = g.headline.line2.x - g.headline.line2.width / 2 + g.headline.line2.width * tp.line2 + 9;
          x = lerp(x, cx2 + Math.cos(ang) * 4, blend);
          y = lerp(y, g.headline.line2.y - 28 + Math.sin(ang * 1.2) * 4, blend);
        } else {
          x = lerp(x, g.headline.badge.x + g.headline.badge.w + 12, 0.6 * settle);
          y = lerp(y, g.headline.badge.cy - 4, 0.6 * settle);
        }
      }
    }

    // Reveal: the swarm drifts outward off the finished frame
    if (p === 6) {
      const q = easeInOut(clamp01(local / (phase.end - phase.start)));
      const outAng = Math.atan2(cur.y - g.vh / 2, cur.x - g.cx);
      x += Math.cos(outAng) * (g.mobile ? 14 : 72) * q;
      y += Math.sin(outAng) * (g.mobile ? 16 : 56) * q - (g.mobile ? 8 : 20) * q;
    }
    return { x, y };
  }

  function computeAgentPositions(t, g) {
    const att = state.attract;
    const out = [];
    for (let i = 0; i < state.activeAgents.length; i++) {
      const pos = buildPosition(i, t, g);
      if (att.mix > 0.002) {
        const o = cursorOrbitPos(i, g);
        const a = easeInOut(att.mix);
        pos.x = lerp(pos.x, o.x, a);
        pos.y = lerp(pos.y, o.y, a);
      }
      if (g.mobile) {
        pos.x = clamp(pos.x, 16, g.vw - 54);
        pos.y = clamp(pos.y, 16, g.vh - 10);
      }
      out.push(pos);
    }
    return out;
  }

  function agentLifecycleAlpha(i, t) {
    const entry = clamp01((t - i * 0.012) / 0.22);
    const exit = 1 - clamp01((t - (TOTAL - 0.34)) / 0.34);
    return entry * exit;
  }

  function drawAgentTrails(c, positions, t) {
    const n = state.activeAgents.length;
    for (let i = 0; i < n; i++) {
      const a = state.activeAgents[i];
      const trail = state.trails[i] || (state.trails[i] = []);
      const pos = positions[i];
      trail.unshift({ x: pos.x, y: pos.y });
      if (trail.length > 10) trail.length = 10;
      const life = agentLifecycleAlpha(i, t);
      if (life <= 0.01 || trail.length < 2) continue;
      c.save();
      c.globalAlpha = 0.2 * life;
      c.strokeStyle = a.color;
      c.lineWidth = 1.5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(trail[0].x, trail[0].y);
      for (let k = 1; k < trail.length; k++) c.lineTo(trail[k].x, trail[k].y);
      c.stroke();
      c.globalAlpha = 0.07 * life;
      c.lineWidth = 4.5;
      c.stroke();
      c.restore();
    }
  }

  function drawCursorAgent(c, agent, pos, alpha, scale, t, i) {
    if (alpha <= 0.004) return;
    const s = scale * (0.9 + 0.1 * clamp01(alpha * 2));
    c.save();
    c.globalAlpha = alpha;
    c.translate(pos.x, pos.y);
    c.scale(s, s);
    c.rotate(Math.sin(t * 2.2 + i * 1.7) * 0.04);

    c.shadowColor = "rgba(0,0,0,0.55)";
    c.shadowBlur = 5;
    c.shadowOffsetY = 2;
    pointerPath(c);
    c.fillStyle = agent.color;
    c.fill();
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = "rgba(255,255,255,0.94)";
    c.lineWidth = 1.3;
    c.lineJoin = "round";
    c.stroke();

    setFont(c, 800, 10.5, FONT_SANS, "0px");
    const tw = c.measureText(agent.name).width;
    const pw = tw + 12;
    c.shadowColor = "rgba(0,0,0,0.35)";
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    fillRoundRect(c, 10, 16, pw, 17.5, 8.75, agent.color);
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.fillStyle = "#0b0802";
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(agent.name, 16, 25.1);
    c.restore();
  }

  function drawMotes(c, w, h, t) {
    c.save();
    for (let i = 0; i < 24; i++) {
      const px = ((Math.sin(i * 12.9898 + t * 0.025 * ((i % 3) + 1)) + 1) / 2) * w;
      const py = ((Math.cos(i * 78.233 + t * 0.032 * ((i % 2) + 1)) + 1) / 2) * h;
      const a = 0.07 + 0.15 * ((Math.sin(t * 0.85 + i * 1.7) + 1) / 2);
      c.globalAlpha = a;
      c.fillStyle = i % 4 === 0 ? "#ffe1a8" : "#ffb800";
      c.beginPath();
      c.arc(px, py, 0.8 + (i % 3) * 0.55, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function renderFrame() {
    const g = state.geom;
    if (!g) return;
    const t = state.simTime;
    const w = state.width;
    const h = state.height;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawMotes(ctx, w, h, state.wallTime);

    ctx.save();
    ctx.translate(state.stage.x, state.stage.y);
    ctx.scale(state.stage.scale, state.stage.scale);

    if (t < SCAN_END + 0.34) drawScanScene(ctx, g, t);
    drawStage(ctx, g, t);

    const positions = computeAgentPositions(t, g);
    drawAgentTrails(ctx, positions, t);
    const cursorScale = (g.mobile ? 1.0 : 1.04) / Math.max(0.72, state.stage.scale * 0.86);
    const clampedCursorScale = Math.min(g.mobile ? 1.62 : 1.75, Math.max(0.9, cursorScale));
    for (let i = 0; i < state.activeAgents.length; i++) {
      const agent = state.activeAgents[i];
      const alpha = agentLifecycleAlpha(i, t);
      drawCursorAgent(ctx, agent, positions[i], alpha, clampedCursorScale, t, i);
    }
    ctx.restore();
  }

  // ---------- Sizing, stage placement, controls + lifecycle ----------
  const MOBILE_AGENTS = ["Bex", "Dot", "Fox", "Max", "Ari", "Lyn", "Hex", "Cal", "Gem", "Rio"]
    .map((name) => AGENTS.find((a) => a.name === name))
    .filter(Boolean);

  function applyAgents(mobile) {
    state.activeAgents = mobile ? MOBILE_AGENTS : AGENTS;
    state.trails = state.activeAgents.map(() => []);
    if (els.agentCount) els.agentCount.textContent = `${state.activeAgents.length} agents`;
    if (els.roster) {
      els.roster.innerHTML = state.activeAgents
        .map((a) => `<i style="background:${a.color}">${a.name[0]}</i>`)
        .join("");
    }
  }

  function layout() {
    const w = Math.max(320, Math.round(window.innerWidth || curtain.clientWidth || 1280));
    const h = Math.max(320, Math.round(window.innerHeight || curtain.clientHeight || 720));
    const mobile = w < 760;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const prevMobile = state.mobile;
    state.width = w;
    state.height = h;
    state.dpr = dpr;
    state.mobile = mobile;

    const cw = Math.round(w * dpr);
    const ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

    const g = buildGeometry(mobile);
    state.geom = g;

    const wantMobile = mobile ? MOBILE_AGENTS.length : AGENTS.length;
    if (!state.activeAgents || state.activeAgents.length !== wantMobile || prevMobile !== mobile) {
      applyAgents(mobile);
    } else if (!state.trails.length) {
      state.trails = state.activeAgents.map(() => []);
    }
    state.anchors = buildAnchors(g, state.activeAgents.length);

    const topBar = mobile ? 66 : 76;
    const bottomBar = mobile ? 82 : 96;
    const sidePad = mobile ? 12 : w > 1500 ? 64 : 30;
    const availW = w - sidePad * 2;
    const availH = h - topBar - bottomBar;
    const maxScale = mobile ? 1.12 : 1.24;
    const scale = Math.max(0.2, Math.min(availW / g.vw, availH / g.vh, maxScale));
    state.stage.scale = scale;
    state.stage.x = (w - g.vw * scale) / 2;
    state.stage.y = topBar + (availH - g.vh * scale) / 2;
  }

  function updateHud() {
    const t = state.simTime;
    const prog = clamp01(t / TOTAL);
    const pct = Math.round(prog * 100);
    if (els.pct && state.hud.pct !== pct) {
      els.pct.textContent = `${pct}%`;
      state.hud.pct = pct;
    }
    const sx = prog.toFixed(4);
    if (els.liveBar) els.liveBar.style.transform = `scaleX(${sx})`;
    if (els.bar) els.bar.style.transform = `scaleX(${sx})`;

    const built = Math.floor(prog * state.layerTotal);
    if (els.count && state.hud.built !== built) {
      els.count.textContent = `${built} / ${state.layerTotal} layers`;
      state.hud.built = built;
    }
    if (els.layers && state.hud.layersBuilt !== built) {
      els.layers.textContent = `${built} / ${state.layerTotal} layers`;
      state.hud.layersBuilt = built;
    }

    let task;
    let dotColor = "#ffb800";
    if (state.attract.active) {
      task = "Paused — swarm is circling your cursor";
      dotColor = "#60A5FA";
    } else {
      let phase = PHASES[0];
      for (const p of PHASES) if (t >= p.start) phase = p;
      task = phase.task;
      const lead = AGENTS.find((a) => a.name === phase.lead);
      if (lead) dotColor = lead.color;
    }
    if (els.task && state.hud.task !== task) {
      els.task.textContent = task;
      state.hud.task = task;
    }
    if (els.taskDot && state.hud.color !== dotColor) {
      els.taskDot.style.background = dotColor;
      els.taskDot.style.color = dotColor;
      state.hud.color = dotColor;
    }
  }

  function frame(now) {
    if (!state.running) return;
    if (!state.lastNow) state.lastNow = now;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastNow) / 1000));
    state.lastNow = now;
    state.wallTime += dt;
    if (!state.attract.active) state.simTime += dt;

    const att = state.attract;
    const target = att.active ? 1 : 0;
    att.mix += (target - att.mix) * Math.min(1, dt * (att.active ? 6.5 : 4.2));
    if (att.mix < 0.002) att.mix = 0;
    if (att.mix > 0.998) att.mix = 1;
    if (att.active || att.mix > 0) {
      const g = state.geom;
      const s = state.stage.scale || 1;
      att.x = clamp((att.clientX - state.stage.x) / s, -260, g.vw + 260);
      att.y = clamp((att.clientY - state.stage.y) / s, -200, g.vh + 200);
    }

    renderFrame();
    updateHud();

    if (state.simTime >= TOTAL) {
      finish(false);
      return;
    }
    state.raf = requestAnimationFrame(frame);
  }

  function finish(skipped) {
    if (!state.running) return;
    state.running = false;
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
    state.attract.active = false;
    state.attract.mix = 0;
    curtain.classList.remove("is-resetting");
    curtain.classList.add("is-leaving");
    curtain.classList.toggle("is-skipping", !!skipped);
    document.body.classList.remove("intro-on");
    state.simTime = TOTAL;
    if (!state.finishNotified) {
      state.finishNotified = true;
      const cb = state.finishCallback;
      if (typeof cb === "function") {
        try {
          cb(!!skipped);
        } catch (err) {
          console.error(err);
        }
      }
    }
  }

  function start(opts = {}) {
    const onFinish = typeof opts.onFinish === "function" ? opts.onFinish : null;
    if (state.running && state.raf) cancelAnimationFrame(state.raf);
    state.running = false;
    state.finishCallback = onFinish;
    state.finishNotified = false;
    state.layerTotal = document.querySelectorAll("header *, main *").length || 547;

    if (reducedMotion.matches) {
      curtain.classList.remove("is-running", "is-leaving", "is-skipping", "is-resetting");
      document.body.classList.remove("intro-on");
      if (els.pct) els.pct.textContent = "100%";
      if (els.liveBar) els.liveBar.style.transform = "scaleX(1)";
      if (els.bar) els.bar.style.transform = "scaleX(1)";
      if (els.task) els.task.textContent = "Reduced motion — intro skipped";
      if (!state.finishNotified) {
        state.finishNotified = true;
        if (typeof onFinish === "function") {
          try {
            onFinish(true);
          } catch (err) {
            console.error(err);
          }
        }
      }
      return;
    }

    // Show the curtain instantly (no lingering opacity transition from a previous run)
    curtain.classList.add("is-resetting");
    curtain.classList.remove("is-leaving", "is-skipping");
    curtain.classList.add("is-running");
    document.body.classList.add("intro-on");
    void curtain.offsetWidth;
    curtain.classList.remove("is-resetting");

    state.running = true;
    state.simTime = 0;
    state.wallTime = 0;
    state.lastNow = 0;
    state.attract.active = false;
    state.attract.mix = 0;
    state.attract.x = 0;
    state.attract.y = 0;
    state.attract.clientX = Math.round((window.innerWidth || 1280) / 2);
    state.attract.clientY = Math.round((window.innerHeight || 720) / 2);
    state.hud = { pct: -1, built: -1, layersBuilt: -1, task: "", color: "", agents: -1 };

    layout();
    state.trails = state.activeAgents.map(() => []);
    updateHud();
    renderFrame();
    state.raf = requestAnimationFrame(frame);
  }

  // ---------- Controls ----------
  canvas.addEventListener("pointerdown", (e) => {
    if (!state.running) return;
    e.preventDefault();
    state.attract.clientX = e.clientX;
    state.attract.clientY = e.clientY;
    if (!state.attract.active) {
      const g = state.geom;
      const s = state.stage.scale || 1;
      state.attract.x = clamp((e.clientX - state.stage.x) / s, -260, g.vw + 260);
      state.attract.y = clamp((e.clientY - state.stage.y) / s, -200, g.vh + 200);
    }
    state.attract.active = !state.attract.active;
    updateHud();
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (!state.running || !state.attract.active) return;
      state.attract.clientX = e.clientX;
      state.attract.clientY = e.clientY;
    },
    { passive: true }
  );

  els.skip?.addEventListener("click", (e) => {
    e.stopPropagation();
    finish(true);
  });

  window.addEventListener("keydown", (e) => {
    if (!state.running) return;
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      finish(true);
    }
  });

  window.addEventListener("resize", () => {
    if (!state.running) return;
    layout();
  });

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches && state.running) finish(true);
    });
  }

  window.SwarmIntro = {
    start,
    skip: () => finish(true),
    isRunning: () => state.running,
    debug: () => state
  };
})();
