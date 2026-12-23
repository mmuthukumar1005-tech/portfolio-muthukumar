(() => {
  "use strict";

  // ==================== SWARM SECTION BUILDS ====================
  // Scroll-triggered cursor swarm that builds every section of the portfolio
  // (about, disciplines, experience, skills, FAQ, contact) before handing off
  // to the real, fully interactive DOM. No dependencies.

  const sectionEls = Array.from(
    document.querySelectorAll("main > section.reveal-3d, main > footer.contact-footer")
  );
  if (!sectionEls.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;

  const FONT_DISPLAY = '"Bahnschrift Condensed", "Arial Narrow", "Impact", sans-serif';
  const FONT_MONO = '"Cascadia Mono", Consolas, "Courier New", monospace';
  const FONT_SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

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
  const MOBILE_AGENT_NAMES = ["Bex", "Dot", "Fox", "Max", "Ari", "Lyn", "Hex", "Cal", "Gem", "Rio"];

  const SECTION_NAMES = {
    about: "About",
    disciplines: "Core Disciplines",
    experience: "Work & Projects",
    skills: "Skills & Credentials",
    faq: "FAQ",
    contact: "Contact"
  };

  // Agents are pooled by craft so the right cursor shows up for each layer type.
  const KIND_POOLS = {
    shell: ["Bex", "Fox", "Hex", "Eon", "Ari"],
    rule: ["Bex", "Eon", "Fox"],
    showcase: ["Fox", "Kit", "Bex"],
    ring: ["Lyn", "Neo", "Ivo"],
    heading: ["Dot", "Max", "Kit", "Dot"],
    paragraph: ["Dot", "Ari", "Max", "Kit", "Lyn", "Rio", "Eon", "Ivo"],
    small: ["Neo", "Gem", "Cal", "Ivo", "Rio", "Dot"],
    giant: ["Max", "Gem", "Rio"],
    faq: ["Dot", "Cal", "Ari", "Kit"],
    chip: ["Kit", "Gem", "Fox", "Cal"],
    dot: ["Gem", "Fox", "Kit"],
    button: ["Gem", "Kit", "Fox", "Cal", "Hex"],
    field: ["Hex", "Ivo", "Neo"],
    slider: ["Lyn", "Ivo", "Neo", "Cal"]
  };

  const KIND_VERBS = {
    shell: "framing a panel",
    rule: "ruling a divider",
    showcase: "rendering the 3D carousel",
    ring: "calibrating the DAI ring",
    heading: "typing a headline",
    paragraph: "writing the copy",
    small: "setting a label",
    giant: "stamping the brand mark",
    faq: "stacking an FAQ row",
    chip: "tagging a skill",
    dot: "tinting an accent",
    button: "styling a button",
    field: "wiring a form field",
    slider: "tuning a slider"
  };

  // ---------- Math helpers ----------
  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => clamp(v, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (p) => 1 - Math.pow(1 - clamp01(p), 3);
  const easeOutQuint = (p) => 1 - Math.pow(1 - clamp01(p), 5);
  const easeInOut = (p) => {
    const x = clamp01(p);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeOutBack = (p, s = 1.25) => {
    const x = clamp01(p) - 1;
    return 1 + (s + 1) * x * x * x + s * x * x;
  };

  // ---------- Color helpers ----------
  function parseColor(str) {
    if (!str) return { r: 0, g: 0, b: 0, a: 0 };
    let m = String(str).match(/rgba?\(([^)]+)\)/i);
    if (m) {
      const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat);
      return { r: parts[0] || 0, g: parts[1] || 0, b: parts[2] || 0, a: parts.length > 3 ? parts[3] : 1 };
    }
    m = String(str).match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/i);
    if (m) {
      return {
        r: parseFloat(m[1]) * 255,
        g: parseFloat(m[2]) * 255,
        b: parseFloat(m[3]) * 255,
        a: m[4] !== undefined ? parseFloat(m[4]) : 1
      };
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  }
  const colorAlpha = (str) => parseColor(str).a;
  function rgba(r, g, b, a) {
    return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
  }

  // ---------- Canvas path helpers ----------
  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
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
  function roundRectPolyline(x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    const pts = [];
    const push = (px, py) => pts.push([px, py]);
    const arc = (cx, cy, a0, a1) => {
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * (i / n);
        push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
    };
    push(x + rr, y);
    arc(x + w - rr, y + rr, -Math.PI / 2, 0);
    arc(x + w - rr, y + h - rr, 0, Math.PI / 2);
    arc(x + rr, y + h - rr, Math.PI / 2, Math.PI);
    arc(x + rr, y + rr, Math.PI, Math.PI * 1.5);
    push(x + rr, y);
    const cum = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      cum.push(total);
    }
    return { pts, cum, total };
  }
  function traceRoundRect(c, x, y, w, h, r, s) {
    const { pts, cum, total } = roundRectPolyline(x, y, w, h, r);
    const target = total * clamp01(s);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      if (cum[i] <= target) {
        c.lineTo(pts[i][0], pts[i][1]);
      } else {
        const k = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
        c.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k));
        break;
      }
    }
  }
  function pointOnRoundRect(x, y, w, h, r, s) {
    const { pts, cum, total } = roundRectPolyline(x, y, w, h, r);
    const target = total * clamp01(s);
    for (let i = 1; i < pts.length; i++) {
      if (cum[i] >= target) {
        const k = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
        return { x: lerp(pts[i - 1][0], pts[i][0], k), y: lerp(pts[i - 1][1], pts[i][1], k) };
      }
    }
    return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
  }
  function cornerBrackets(c, x, y, w, h, len) {
    c.beginPath();
    c.moveTo(x, y + len); c.lineTo(x, y); c.lineTo(x + len, y);
    c.moveTo(x + w - len, y); c.lineTo(x + w, y); c.lineTo(x + w, y + len);
    c.moveTo(x + w, y + h - len); c.lineTo(x + w, y + h); c.lineTo(x + w - len, y + h);
    c.moveTo(x + len, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h - len);
    c.stroke();
  }

  // ---------- Font + text helpers ----------
  function setFont(c, font, sizeOverride) {
    const size = sizeOverride || font.size || 14;
    c.font = `${font.style || "normal"} ${font.weight || 400} ${size}px ${font.family}`;
    if ("letterSpacing" in c) c.letterSpacing = font.spacing || "0px";
  }
  function wrapText(c, text, font, maxW) {
    setFont(c, font);
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (line && c.measureText(test).width > maxW) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [text];
  }
  function styleText(text, transform) {
    let out = String(text || "").replace(/\s+/g, " ").trim();
    if (!out) return "";
    if (transform === "uppercase") out = out.toUpperCase();
    else if (transform === "lowercase") out = out.toLowerCase();
    else if (transform === "capitalize") out = out.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
    return out;
  }
  function readFont(cs) {
    const size = parseFloat(cs.fontSize) || 14;
    let lineHeight = parseFloat(cs.lineHeight);
    if (!isFinite(lineHeight)) lineHeight = size * 1.2;
    const ls = cs.letterSpacing;
    return {
      family: cs.fontFamily || FONT_SANS,
      size,
      weight: cs.fontWeight || "400",
      style: cs.fontStyle || "normal",
      spacing: !ls || ls === "normal" ? "0px" : ls,
      lineHeight,
      color: cs.color || "#ffffff",
      align: cs.textAlign || "left"
    };
  }
  function alignStartX(content, lineW, align) {
    if (align === "center") return content.x + (content.w - lineW) / 2;
    if (align === "right" || align === "end") return content.x + content.w - lineW;
    return content.x;
  }
  function drawMinorText(c, text, x, y, maxW, font, color, maxLines) {
    const lines = wrapText(c, text, font, maxW);
    setFont(c, font);
    c.fillStyle = color;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    const limit = Math.min(lines.length, maxLines || 99);
    for (let i = 0; i < limit; i++) {
      c.fillText(lines[i], x, y + i * font.lineHeight);
    }
    return limit;
  }

  // ---------- Extract the real section layout into drawable blocks ----------
  const SEL = {
    shells:
      ".pillar-card, .exp-point, .skill-card, .role-brief, .cred-panel, .dai-simulator, .faq-item, .contact-card, .outreach-box, .dai-insight",
    rules: ".about-meta, .exp-spotlight, .orbit-block, .faq-list, .faq-item, .cert-list li, .footer-bar",
    buttons:
      ".role-pill, .filter-btn, .orbit-btn, .copy-btn, .outreach-actions .btn-primary, .outreach-actions .btn-ghost",
    chips: ".role-chips > span, .exp-tags-dark > span, .tech-tags > span",
    dots: ".pillar-pill",
    fields: ".outreach-grid select, .outreach-grid input[type='text']",
    sliders: ".sim-controls input[type='range']",
    headings: "h2, h3, h4",
    paragraphs: "p, .mono-sub, .exp-company, .pillar-list li, .project-highlights li",
    small:
      ".mono-tag, .badge-dark, .sim-badge, .tl-year, .cert-name, .cert-date, .point-num, .contact-val, .about-meta strong, .profile-links a, .sim-controls label > span, .footer-bar > span, .footer-right a, .footer-right .link-btn",
    giant: ".giant-footer-mark",
    faq: ".faq-q"
  };

  function isVisibleInSection(section, el, rel) {
    if (rel.w < 2 || rel.h < 2) return false;
    if (el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const er = el.getBoundingClientRect();
    let p = el.parentElement;
    let guard = 0;
    while (p && p !== section && guard++ < 14) {
      const pcs = getComputedStyle(p);
      if (pcs.display === "none" || pcs.visibility === "hidden") return false;
      if (pcs.overflow !== "visible" || pcs.overflowX !== "visible" || pcs.overflowY !== "visible") {
        const pr = p.getBoundingClientRect();
        if (er.bottom <= pr.top + 0.5 || er.top >= pr.bottom - 0.5 || er.right <= pr.left + 0.5 || er.left >= pr.right - 0.5) {
          return false;
        }
      }
      p = p.parentElement;
    }
    return true;
  }

  function extractBlocks(sc, ctx) {
    const section = sc.el;
    const sr = section.getBoundingClientRect();
    const scaleX = section.offsetWidth ? sr.width / section.offsetWidth : 1;
    const scaleY = section.offsetHeight ? sr.height / section.offsetHeight : 1;
    const relOf = (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: (r.left - sr.left) / scaleX - section.clientLeft,
        y: (r.top - sr.top) / scaleY - section.clientTop,
        w: r.width / scaleX,
        h: r.height / scaleY
      };
    };
    const qsa = (sel) => Array.from(section.querySelectorAll(sel));
    const blocks = [];
    const owned = new Set();
    const claimedText = new Set();
    const graphicRoots = qsa(".orbit-viewport, .ring-3d-stage");
    const insideGraphic = (el) => graphicRoots.some((g) => g !== el && g.contains(el));
    const insideOwned = (el) => {
      let p = el.parentElement;
      let guard = 0;
      while (p && p !== section && guard++ < 14) {
        if (owned.has(p)) return true;
        p = p.parentElement;
      }
      return false;
    };
    const inBounds = (r) => r.y < sc.h && r.y + r.h > 0 && r.x < sc.w && r.x + r.w > 0;

    // --- 1. Special 3D showcase + DAI ring ---
    qsa(".orbit-viewport").forEach((el) => {
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 40 || r.h < 40) return;
      blocks.push({ kind: "showcase", el, ...r, seed: blocks.length * 1.3 + 0.2 });
      owned.add(el);
    });
    qsa(".ring-3d-stage").forEach((el) => {
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 30 || r.h < 30) return;
      const scoreEl = section.querySelector("#daiScore");
      const tierEl = section.querySelector("#daiTier");
      const rawScore = parseFloat(scoreEl ? scoreEl.textContent : "31");
      const score = clamp(isFinite(rawScore) ? rawScore : 31, 0, 100);
      blocks.push({
        kind: "ring",
        el,
        ...r,
        score,
        tier: (tierEl ? tierEl.textContent : "LOW / HEALTHY").trim(),
        seed: blocks.length * 1.3 + 0.5
      });
      owned.add(el);
    });

    // --- 2. Card / panel shells ---
    qsa(SEL.shells).forEach((el) => {
      if (insideOwned(el) || insideGraphic(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 12 || r.h < 12) return;
      const cs = getComputedStyle(el);
      const bg = parseColor(cs.backgroundColor);
      const radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.w / 2, r.h / 2);
      if (bg.a < 0.03 && radius < 1) return; // transparent divider rows (e.g. FAQ items) are rules only
      const bw = parseFloat(cs.borderTopWidth) || 0;
      const bc = parseColor(cs.borderTopColor);
      const stroke =
        bw > 0 && bc.a > 0.03
          ? cs.borderTopColor
          : sc.light
            ? "rgba(0,0,0,0.10)"
            : "rgba(255,255,255,0.12)";
      let fill = null;
      if (bg.a >= 0.03) {
        const lum = bg.r * 0.3 + bg.g * 0.59 + bg.b * 0.11;
        if (!sc.light && bg.a < 0.35 && lum < 60) fill = rgba(bg.r, bg.g, bg.b, Math.max(bg.a, 0.58));
        else fill = cs.backgroundColor;
      } else if (/card|panel|brief|simulator/.test(String(el.className || "")) && !/faq-item/.test(String(el.className || ""))) {
        fill = sc.light ? "#ffffff" : "#101010";
      }
      const shell = {
        kind: "shell",
        el,
        ...r,
        radius: radius || 10,
        fill,
        stroke,
        lw: 1,
        accent: sc.light ? "rgba(140,79,0,0.85)" : "rgba(255,196,60,0.95)",
        shadow: null,
        seed: blocks.length * 1.3 + 0.3
      };
      if (fill && (sc.light || bg.a > 0.6)) {
        shell.shadow = sc.light
          ? { color: "rgba(0,0,0,0.10)", blur: 22, y: 8 }
          : { color: "rgba(0,0,0,0.45)", blur: 20, y: 10 };
      }
      blocks.push(shell);
    });

    // --- 3. Hairline rules / dividers ---
    qsa(SEL.rules).forEach((el) => {
      if (insideOwned(el) || insideGraphic(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r)) return;
      const cs = getComputedStyle(el);
      const sides = [
        ["borderTopWidth", "borderTopStyle", "borderTopColor", r.y],
        ["borderBottomWidth", "borderBottomStyle", "borderBottomColor", r.y + r.h - 1]
      ];
      sides.forEach(([wKey, sKey, cKey, y]) => {
        const bw = parseFloat(cs[wKey]) || 0;
        if (bw >= 0.8 && cs[sKey] !== "none" && cs[sKey] !== "hidden") {
          const col = parseColor(cs[cKey]);
          if (col.a > 0.03) {
            blocks.push({ kind: "rule", el, x: r.x, y, w: r.w, h: 1, color: cs[cKey], seed: blocks.length * 1.1 });
          }
        }
      });
    });

    // --- 4. Controls: buttons, FAQ rows, chips, pills, fields, sliders ---
    qsa(SEL.buttons).forEach((el) => {
      if (insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 4 || r.h < 4) return;
      const cs = getComputedStyle(el);
      const bg = parseColor(cs.backgroundColor);
      const bc = parseColor(cs.borderTopColor);
      const bw = parseFloat(cs.borderTopWidth) || 0;
      const font = readFont(cs);
      font.align = "center";
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const text = styleText(el.textContent || "", cs.textTransform);
      const isActive =
        /(?:^|\s)active(?:\s|$)/.test(String(el.className || "")) || (bg.a > 0.5 && bg.r > 200 && bg.g > 140 && bg.b < 90);
      blocks.push({
        kind: "button",
        el,
        ...r,
        radius: Math.min(parseFloat(cs.borderTopLeftRadius) || 8, r.h / 2),
        font,
        text,
        content: { x: r.x + padL, y: r.y, w: Math.max(4, r.w - padL - padR), h: r.h },
        fill: bg.a >= 0.05 ? cs.backgroundColor : null,
        stroke: bw > 0 && bc.a > 0.03 ? cs.borderTopColor : sc.light ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.14)",
        lw: 1,
        centerText: true,
        shadowColor: isActive ? "rgba(255,184,0,0.30)" : null,
        seed: blocks.length * 1.6 + 0.3
      });
      owned.add(el);
    });

    function insideGraphicsOrOwned(el) {
      return insideGraphic(el) || insideOwned(el);
    }

    qsa(SEL.faq).forEach((el) => {
      if (insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r)) return;
      const cs = getComputedStyle(el);
      const font = readFont(cs);
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const qSpan = el.querySelector("span:not(.faq-icon)") || el;
      const text = styleText(qSpan.textContent || "", cs.textTransform);
      if (!text) return;
      const content = {
        x: r.x + padL,
        y: r.y + padT,
        w: Math.max(20, r.w - padL - padR - 44),
        h: Math.max(4, r.h - padT - padB)
      };
      const lines = wrapText(ctx, text, font, content.w + 1);
      setFont(ctx, font);
      const lineWidths = lines.map((l) => ctx.measureText(l).width);
      const iconEl = el.querySelector(".faq-icon");
      let icon;
      if (iconEl) {
        const ir = relOf(iconEl);
        const ics = getComputedStyle(iconEl);
        icon = { ...ir, font: readFont(ics) };
      } else {
        icon = {
          x: r.x + r.w - padR - 24,
          y: r.y + r.h / 2 - 12,
          w: 24,
          h: 24,
          font: { ...font, size: 20, family: FONT_MONO, color: "#ffb800" }
        };
      }
      blocks.push({
        kind: "faq",
        el,
        ...r,
        font,
        content,
        lines,
        lineWidths,
        totalChars: lines.reduce((a, l) => a + l.length, 0),
        align: "left",
        icon,
        seed: blocks.length * 1.7 + 0.4
      });
      owned.add(el);
    });

    qsa(SEL.dots).forEach((el) => {
      if (insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 4 || r.h < 3) return;
      const cs = getComputedStyle(el);
      const bg = parseColor(cs.backgroundColor);
      const cls = String(el.className || "");
      let fill = bg.a >= 0.05 ? cs.backgroundColor : /orange/.test(cls) ? "#ff8a3c" : /cream/.test(cls) ? "#ffe1a8" : "#ffb800";
      blocks.push({
        kind: "dot",
        el,
        ...r,
        radius: r.h / 2,
        fill,
        stroke: null,
        lw: 0,
        text: "",
        font: { family: FONT_MONO, weight: 800, size: 10, lineHeight: 12, align: "center", color: "#000", spacing: "0px" },
        content: { x: r.x, y: r.y, w: r.w, h: r.h },
        centerText: true,
        seed: blocks.length * 1.6 + 0.3
      });
      owned.add(el);
    });

    qsa(SEL.chips).forEach((el) => {
      if (insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 6 || r.h < 6) return;
      const cs = getComputedStyle(el);
      const bg = parseColor(cs.backgroundColor);
      const bc = parseColor(cs.borderTopColor);
      const bw = parseFloat(cs.borderTopWidth) || 0;
      const font = readFont(cs);
      font.align = "center";
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      blocks.push({
        kind: "chip",
        el,
        ...r,
        radius: Math.min(parseFloat(cs.borderTopLeftRadius) || r.h / 2, r.h / 2),
        font,
        text: styleText(el.textContent || "", cs.textTransform),
        content: { x: r.x + padL, y: r.y, w: Math.max(4, r.w - padL - padR), h: r.h },
        fill: bg.a >= 0.04 ? cs.backgroundColor : null,
        stroke: bw > 0 && bc.a > 0.03 ? cs.borderTopColor : sc.light ? "rgba(0,0,0,0.14)" : "rgba(255,184,0,0.28)",
        lw: 1,
        centerText: true,
        seed: blocks.length * 1.6 + 0.3
      });
      owned.add(el);
    });

    qsa(SEL.fields).forEach((el) => {
      if (insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 10 || r.h < 8) return;
      const cs = getComputedStyle(el);
      const font = readFont(cs);
      font.align = "left";
      const isSelect = el.tagName === "SELECT";
      const value = isSelect ? (el.selectedOptions && el.selectedOptions[0] ? el.selectedOptions[0].textContent : el.value) || "" : el.value || "";
      blocks.push({
        kind: "field",
        el,
        ...r,
        radius: Math.min(parseFloat(cs.borderTopLeftRadius) || 8, r.h / 2),
        font,
        value: styleText(value, cs.textTransform),
        placeholder: el.getAttribute("placeholder") || "",
        isSelect,
        content: { x: r.x + 12, y: r.y, w: Math.max(10, r.w - 34), h: r.h },
        fill: "#080808",
        stroke: sc.light ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.16)",
        seed: blocks.length * 1.6 + 0.3
      });
    });

    qsa(SEL.sliders).forEach((el) => {
      if (insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r) || r.w < 10) return;
      const min = parseFloat(el.min);
      const max = parseFloat(el.max);
      const val = parseFloat(el.value);
      const frac = clamp01(((isFinite(val) ? val : 0) - (isFinite(min) ? min : 0)) / Math.max(1e-6, (isFinite(max) ? max : 100) - (isFinite(min) ? min : 0)));
      blocks.push({ kind: "slider", el, ...r, valueFrac: frac, seed: blocks.length * 1.6 + 0.3 });
    });

    // --- 5. Text layers (real copy, typed on the blueprint then matched by DOM) ---
    const addText = (kind, el, opts = {}) => {
      if (claimedText.has(el) || insideGraphicsOrOwned(el)) return;
      const r = relOf(el);
      if (!inBounds(r) || !isVisibleInSection(section, el, r)) return;
      const cs = getComputedStyle(el);
      const text = styleText(el.textContent || "", cs.textTransform);
      if (!text) return;
      const font = readFont(cs);
      if (opts.center) font.align = "center";
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const content = {
        x: r.x + padL,
        y: r.y + padT,
        w: Math.max(4, r.w - padL - padR),
        h: Math.max(2, r.h - padT - padB)
      };
      const lines = opts.noWrap ? [text] : wrapText(ctx, text, font, content.w + 2);
      setFont(ctx, font);
      const lineWidths = lines.map((l) => ctx.measureText(l).width);
      const block = {
        kind,
        el,
        ...r,
        font,
        content,
        lines,
        lineWidths,
        totalChars: lines.reduce((a, l) => a + l.length, 0),
        align: font.align,
        seed: blocks.length * 1.7 + 0.4
      };
      if (opts.giant) block.alpha = Math.max(0.18, colorAlpha(font.color));
      if (el.tagName === "LI") {
        block.bullet = true;
        block.bulletX = Math.max(r.x - 14, content.x - 12);
      }
      block.startCaret = {
        x: alignStartX(content, lineWidths[0] || 0, font.align),
        y: content.y + (font.lineHeight - font.size) / 2 + font.size * 0.8
      };
      claimedText.add(el);
      blocks.push(block);
    };

    qsa(SEL.giant).forEach((el) => addText("giant", el, { noWrap: true }));
    qsa(SEL.headings).forEach((el) => addText("heading", el));
    qsa(SEL.paragraphs).forEach((el) => addText("paragraph", el));
    qsa(SEL.small).forEach((el) => addText("small", el, { noWrap: true }));

    return blocks;
  }

  // ---------- Schedule blocks + agents (top-to-bottom build, role-based crews) ----------
  function durFor(block) {
    switch (block.kind) {
      case "shell":
        return 0.42 + clamp01((block.w * block.h) / 520000) * 0.1;
      case "showcase":
        return 0.82;
      case "ring":
        return 0.7;
      case "rule":
        return 0.26;
      case "heading":
        return clamp(0.3 + block.totalChars * 0.0105, 0.34, 0.68);
      case "paragraph":
        return clamp(0.3 + block.lines.length * 0.075, 0.34, 0.65);
      case "small":
        return clamp(0.2 + block.totalChars * 0.006, 0.22, 0.44);
      case "faq":
        return clamp(0.26 + block.totalChars * 0.005, 0.28, 0.48);
      case "giant":
        return 0.56;
      case "button":
        return 0.27;
      case "chip":
        return 0.2;
      case "dot":
        return 0.17;
      case "field":
        return 0.3;
      case "slider":
        return 0.34;
      default:
        return 0.3;
    }
  }

  function scheduleScene(sc) {
    const mobile = sc.mobile;
    const WAVE_START = 0.34;
    const WAVE_SPAN = mobile ? 1.42 : 1.62;
    const MAX_BUILD_END = mobile ? 2.66 : 2.84;
    const MIN_WAVE = 0.06;

    const orderRank = { shell: -32, showcase: -24, ring: -24, rule: -20, field: -12, slider: -12 };
    const ordered = sc.blocks
      .map((b, i) => ({ b, i }))
      .sort((a, z) => {
        const ra = a.b.y + (orderRank[a.b.kind] ?? 0);
        const rz = z.b.y + (orderRank[z.b.kind] ?? 0);
        return ra - rz || a.i - z.i;
      })
      .map((o) => o.b);

    const poolIndices = (kind) => {
      const names = KIND_POOLS[kind] || [];
      const ids = names.map((n) => sc.byName[n]).filter((v) => v !== undefined);
      return ids.length ? ids : sc.liveAgents.map((_, i) => i);
    };

    let maxEnd = WAVE_START;
    const n = ordered.length;
    ordered.forEach((b, idx) => {
      const frac = n > 1 ? idx / (n - 1) : 0;
      const waveTarget = WAVE_START + frac * WAVE_SPAN;
      const pool = poolIndices(b.kind);
      let best = pool[0];
      for (const id of pool) {
        const ag = sc.liveAgents[id];
        if (ag.free < sc.liveAgents[best].free - 1e-6) best = id;
      }
      const ag = sc.liveAgents[best];
      const dur = durFor(b);
      const start = Math.max(waveTarget, ag.free);
      const end = start + dur;
      b.agent = best;
      b.start = start;
      b.dur = dur;
      b.end = end;
      ag.free = end + 0.035;
      ag.blocks.push(b);
      if (end > maxEnd) maxEnd = end;
    });

    // Keep every section snappy: compress timeline uniformly if agents ran long.
    if (maxEnd > MAX_BUILD_END) {
      const f = Math.max(0.4, (MAX_BUILD_END - WAVE_START) / (maxEnd - WAVE_START));
      for (const b of ordered) {
        b.start = WAVE_START + (b.start - WAVE_START) * f;
        b.end = WAVE_START + (b.end - WAVE_START) * f;
        b.dur = b.end - b.start;
      }
      maxEnd = MAX_BUILD_END;
    }

    sc.liveAgents.forEach((ag) => ag.blocks.sort((a, b) => a.start - b.start));
    sc.buildEnd = maxEnd;
    sc.polishStart = maxEnd + 0.06;
    sc.polishDur = 0.36;
    sc.revealAt = sc.polishStart + sc.polishDur;
    sc.total = sc.revealAt + 0.64;
  }

  // ---------- Drawing: blueprint backdrop, scan beam, polish sweep ----------
  function drawBackdrop(sc) {
    const c = sc.ctx;
    const w = sc.w;
    const h = sc.h;
    const t = sc.t;
    if (sc.light) {
      c.fillStyle = "#efeeec";
      c.fillRect(0, 0, w, h);
      const g = c.createRadialGradient(w * 0.86, 0, 0, w * 0.86, 0, Math.max(w, h) * 0.62);
      g.addColorStop(0, "rgba(255,184,0,0.13)");
      g.addColorStop(0.55, "rgba(255,184,0,0.04)");
      g.addColorStop(1, "rgba(255,184,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.save();
      c.strokeStyle = "rgba(17,17,17,0.05)";
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 48; x < w; x += 48) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); }
      for (let y = 48; y < h; y += 48) { c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); }
      c.stroke();
      c.restore();
    } else {
      c.fillStyle = "#050505";
      c.fillRect(0, 0, w, h);
      const g = c.createRadialGradient(w * 0.5, h * 0.18, 0, w * 0.5, h * 0.18, Math.max(w, h) * 0.62);
      g.addColorStop(0, "rgba(255,184,0,0.11)");
      g.addColorStop(0.5, "rgba(255,120,0,0.035)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const g2 = c.createRadialGradient(w * 0.9, h * 0.92, 0, w * 0.9, h * 0.92, Math.max(w, h) * 0.42);
      g2.addColorStop(0, "rgba(255,76,36,0.05)");
      g2.addColorStop(1, "rgba(255,76,36,0)");
      c.fillStyle = g2;
      c.fillRect(0, 0, w, h);
      c.save();
      c.strokeStyle = "rgba(255,184,0,0.05)";
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 44; x < w; x += 44) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); }
      for (let y = 44; y < h; y += 44) { c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); }
      c.stroke();
      c.restore();
    }

    // Scan beam sweeps the whole section while agents fly in.
    const scanDur = 0.74;
    const sp = clamp01(t / scanDur);
    const fade = 1 - clamp01((t - scanDur + 0.16) / 0.34);
    if (sp > 0 && fade > 0) {
      const sy = 26 + easeInOut(sp) * (h - 52);
      const band = c.createLinearGradient(0, sy - 130, 0, sy);
      band.addColorStop(0, "rgba(255,184,0,0)");
      band.addColorStop(1, sc.light ? "rgba(255,184,0,0.09)" : "rgba(255,184,0,0.10)");
      c.save();
      c.globalAlpha = fade;
      c.fillStyle = band;
      c.fillRect(0, Math.max(0, sy - 130), w, Math.min(130, sy));
      const lg = c.createLinearGradient(0, 0, w, 0);
      lg.addColorStop(0, "rgba(255,184,0,0)");
      lg.addColorStop(0.5, sc.light ? "rgba(150,88,0,0.72)" : "rgba(255,205,90,0.92)");
      lg.addColorStop(1, "rgba(255,184,0,0)");
      c.strokeStyle = lg;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, sy);
      c.lineTo(w, sy);
      c.stroke();
      c.restore();
    }
  }

  function drawPolish(sc) {
    const c = sc.ctx;
    const pp = clamp01((sc.t - sc.polishStart) / Math.max(0.01, sc.revealAt - sc.polishStart));
    const x = easeInOut(pp) * (sc.w + 240) - 120;
    const band = c.createLinearGradient(x - 170, 0, x + 30, 0);
    band.addColorStop(0, "rgba(255,205,110,0)");
    band.addColorStop(0.82, sc.light ? "rgba(255,184,0,0.12)" : "rgba(255,205,110,0.11)");
    band.addColorStop(1, "rgba(255,231,170,0)");
    c.save();
    c.globalAlpha = Math.sin(Math.PI * clamp01(pp)) * 0.9 + 0.1;
    c.fillStyle = band;
    c.fillRect(x - 170, 0, 200, sc.h);
    const lg = c.createLinearGradient(0, 0, 0, sc.h);
    lg.addColorStop(0, "rgba(255,236,190,0)");
    lg.addColorStop(0.5, sc.light ? "rgba(160,96,0,0.55)" : "rgba(255,240,205,0.55)");
    lg.addColorStop(1, "rgba(255,236,190,0)");
    c.strokeStyle = lg;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, sc.h);
    c.stroke();
    c.restore();
  }

  // ---------- Drawing: shells, rules, text, giant watermark ----------
  function drawShell(sc, b, p) {
    const c = sc.ctx;
    const grow = easeOut(clamp01(p / 0.5));
    const fillP = easeOut(clamp01((p - 0.12) / 0.88));
    if (b.fill && fillP > 0.01) {
      c.save();
      c.globalAlpha = fillP;
      c.fillStyle = b.fill;
      if (b.shadow) {
        c.shadowColor = b.shadow.color;
        c.shadowBlur = b.shadow.blur;
        c.shadowOffsetY = b.shadow.y;
      }
      roundRectPath(c, b.x, b.y, b.w, b.h, b.radius);
      c.fill();
      c.restore();
    }
    if (b.stroke) {
      c.save();
      c.lineJoin = "round";
      if (grow >= 0.999) {
        roundRectPath(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, Math.max(0, b.radius - 0.5));
        c.strokeStyle = b.stroke;
        c.lineWidth = b.lw;
        c.stroke();
      } else {
        traceRoundRect(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, Math.max(0, b.radius - 0.5), grow);
        c.strokeStyle = b.accent;
        c.lineWidth = Math.max(1.3, b.lw);
        c.lineCap = "round";
        c.stroke();
      }
      c.restore();
    }
    // Blueprint corner ticks while the panel is still under construction.
    if (p < 0.9 && b.w > 40 && b.h > 36) {
      const a = (1 - p / 0.9) * 0.7;
      const pad = 6;
      const len = Math.min(15, b.w * 0.12, b.h * 0.2);
      c.save();
      c.globalAlpha = a;
      c.strokeStyle = b.accent;
      c.lineWidth = 1.5;
      cornerBrackets(c, b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, len);
      c.restore();
    }
    const s = clamp01(p / 0.5);
    b._caret = pointOnRoundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, Math.max(0, b.radius - 0.5), s);
  }

  function drawRule(sc, b, p) {
    const c = sc.ctx;
    const e = easeOut(p);
    c.save();
    c.globalAlpha = clamp01(p * 3);
    c.strokeStyle = b.color;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(b.x, b.y + 0.5);
    c.lineTo(b.x + b.w * e, b.y + 0.5);
    c.stroke();
    c.restore();
    b._caret = { x: b.x + b.w * e, y: b.y };
  }

  function drawTyped(sc, b, p, t) {
    const c = sc.ctx;
    const { lines, font, content, align, lineWidths } = b;
    const lineH = font.lineHeight;
    const size = font.size;
    setFont(c, font);
    c.fillStyle = font.color;
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
    const total = b.totalChars || 1;
    let remaining = Math.floor(clamp01(p) * total + 0.0001);
    let caretX = alignStartX(content, lineWidths[0] || 0, align);
    let caretY = content.y + (lineH - size) / 2 + size * 0.8;

    if (b.bullet && p > 0) {
      c.save();
      c.globalAlpha = easeOut(clamp01(p * 4));
      c.fillStyle = b.bulletColor || (sc.light ? "#8c4f00" : "#ffb800");
      c.beginPath();
      c.arc(b.bulletX, content.y + lineH * 0.5, 2.5, 0, TAU);
      c.fill();
      c.restore();
      setFont(c, font);
      c.fillStyle = font.color;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fullW = lineWidths[i] || 0;
      const lx = alignStartX(content, fullW, align);
      const ly = content.y + i * lineH + (lineH - size) / 2 + size * 0.8;
      if (remaining <= 0) break;
      if (remaining >= line.length) {
        c.fillText(line, lx, ly);
        remaining -= line.length;
        caretX = lx + fullW;
        caretY = ly;
      } else {
        const sub = line.slice(0, remaining);
        const sw = c.measureText(sub).width;
        c.fillText(sub, lx, ly);
        caretX = lx + sw;
        caretY = ly;
        remaining = 0;
        break;
      }
    }
    b._caret = { x: caretX, y: caretY };

    // Blinking caret while the agent is typing this layer.
    const typing = p < 1;
    const afterglow = clamp01((b.end + 0.1 - t) / 0.1);
    const ca = clamp01((t - b.start) / 0.08) * (typing ? 0.6 + 0.4 * Math.abs(Math.sin(t * 17 + b.seed)) : 0.45 * afterglow);
    if (ca > 0.02) {
      c.save();
      c.globalAlpha = ca;
      c.fillStyle = b.caretColor || (sc.light ? "#8c4f00" : "#ffb800");
      c.fillRect(caretX + 2, caretY - size * 0.84, Math.max(2, size * 0.11), size * 1.0);
      c.restore();
    }
  }

  function drawGiant(sc, b, p, t) {
    const c = sc.ctx;
    const e = easeOut(p);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    c.save();
    c.globalAlpha = e * (b.alpha || 0.2);
    c.translate(cx, cy);
    c.scale(1.05 - 0.05 * e, 1);
    setFont(c, b.font);
    c.fillStyle = b.font.color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(b.lines[0], 0, 4);
    c.restore();
    b._caret = { x: b.x + b.w * (0.12 + 0.76 * e), y: cy };
  }

  // ---------- Drawing: buttons, chips, dots, FAQ rows, fields, sliders ----------
  function drawControl(sc, b, p, t) {
    const c = sc.ctx;
    const isDot = b.kind === "dot";
    const pop = easeOutBack(clamp01(p / (b.kind === "chip" ? 0.62 : 0.55)), 1.35);
    const alpha = clamp01(p / 0.22);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    c.save();
    c.globalAlpha = alpha;
    c.translate(cx, cy);
    const s = 0.86 + 0.14 * pop;
    c.scale(s, s);
    c.translate(-cx, -cy);
    if (b.shadowColor) {
      c.shadowColor = b.shadowColor;
      c.shadowBlur = 18;
      c.shadowOffsetY = 6;
    }
    if (b.fill) {
      roundRectPath(c, b.x, b.y, b.w, b.h, b.radius);
      c.fillStyle = b.fill;
      c.fill();
    }
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    if (b.stroke) {
      roundRectPath(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, Math.max(0, b.radius - 0.5));
      c.strokeStyle = b.stroke;
      c.lineWidth = b.lw || 1;
      c.stroke();
    }
    if (!isDot) {
      const tp = clamp01((p - 0.14) / 0.82);
      if (tp > 0.01 && b.text) {
        const shown = b.text.slice(0, Math.max(1, Math.ceil(b.text.length * tp)));
        setFont(c, b.font);
        c.fillStyle = b.font.color;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.save();
        roundRectPath(c, b.x + 1, b.y + 1, b.w - 2, b.h - 2, Math.max(0, b.radius - 1));
        c.clip();
        c.fillText(shown, b.content.x + b.content.w / 2, cy + 0.5);
        c.restore();
      }
    }
    c.restore();
    const e = easeInOut(clamp01((p - 0.08) / 0.88));
    b._caret = { x: b.x + 4 + (b.w - 8) * e, y: cy - 3 };
  }

  function drawFaq(sc, b, p, t) {
    const c = sc.ctx;
    drawTyped(sc, b, p, t);
    const plusP = clamp01((p - 0.18) / 0.5);
    if (plusP > 0.001) {
      const pop = easeOutBack(plusP, 1.6);
      const ix = b.icon.x + b.icon.w / 2;
      const iy = b.icon.y + b.icon.h / 2;
      c.save();
      c.globalAlpha = clamp01(plusP * 2);
      c.translate(ix, iy);
      c.rotate((1 - plusP) * -0.9);
      c.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
      setFont(c, b.icon.font || b.font);
      c.fillStyle = (b.icon.font && b.icon.font.color) || "#ffb800";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("+", 0, 1);
      c.restore();
    }
  }

  function drawField(sc, b, p, t) {
    const c = sc.ctx;
    const e = easeOut(clamp01(p / 0.55));
    const a = clamp01(p / 0.24);
    c.save();
    c.globalAlpha = a;
    if (b.fill) {
      roundRectPath(c, b.x, b.y, b.w, b.h, b.radius);
      c.fillStyle = b.fill;
      c.fill();
    }
    traceRoundRect(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, Math.max(0, b.radius - 0.5), e);
    c.strokeStyle = e >= 0.999 ? b.stroke : "rgba(255,196,60,0.9)";
    c.lineWidth = 1;
    c.lineJoin = "round";
    c.stroke();
    if (p > 0.24) {
      const tp = easeOut(clamp01((p - 0.24) / 0.72));
      const raw = b.value || b.placeholder || "";
      const shown = b.isSelect ? raw : raw.slice(0, Math.ceil(raw.length * tp));
      c.save();
      roundRectPath(c, b.x + 2, b.y + 2, b.w - 4, b.h - 4, Math.max(0, b.radius - 2));
      c.clip();
      setFont(c, b.font);
      c.fillStyle = b.value ? b.font.color : "rgba(255,255,255,0.38)";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(shown, b.content.x, b.y + b.h / 2 + 0.5);
      c.restore();
      if (b.isSelect) {
        const cx = b.x + b.w - 17;
        const cy = b.y + b.h / 2;
        c.save();
        c.strokeStyle = "rgba(255,255,255,0.6)";
        c.lineWidth = 1.5;
        c.lineJoin = "round";
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(cx - 4, cy - 2);
        c.lineTo(cx, cy + 2);
        c.lineTo(cx + 4, cy - 2);
        c.stroke();
        c.restore();
      }
    }
    c.restore();
    b._caret = { x: b.x + 6 + (b.w - 12) * e, y: b.y + b.h - 2 };
  }

  function drawSlider(sc, b, p, t) {
    const c = sc.ctx;
    const e = easeOut(p);
    const cy = b.y + b.h / 2;
    const pad = 8;
    const x0 = b.x + pad;
    const trackW = Math.max(10, b.w - pad * 2);
    fillRoundRect(c, x0, cy - 2, trackW, 4, 2, "rgba(255,255,255,0.14)");
    const kx = x0 + trackW * b.valueFrac * e;
    if (b.valueFrac > 0.004 && kx - x0 > 2) {
      c.save();
      c.fillStyle = "#ffb800";
      c.shadowColor = "rgba(255,184,0,0.5)";
      c.shadowBlur = 8;
      roundRectPath(c, x0, cy - 2, Math.max(4, kx - x0), 4, 2);
      c.fill();
      c.restore();
    }
    const kr = 6.5 * (0.6 + 0.4 * easeOutBack(clamp01(p / 0.5), 1.5));
    c.save();
    c.shadowColor = "rgba(0,0,0,0.5)";
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    c.beginPath();
    c.arc(kx, cy, kr, 0, TAU);
    c.fillStyle = "#ffb800";
    c.fill();
    c.restore();
    c.beginPath();
    c.arc(kx, cy, kr * 0.42, 0, TAU);
    c.fillStyle = "#1a1305";
    c.fill();
    b._caret = { x: kx, y: cy - 7 };
  }

  // ---------- Drawing: 3D DAI ring + profile showcase ----------
  function drawRing(sc, b, p, t) {
    const c = sc.ctx;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const e = easeOut(p);
    const R = Math.min(b.w, b.h) * 0.39;
    const ringW = Math.max(7, R * 0.2);
    c.save();

    // Orbiting gyro ellipses
    const gyroA = easeOut(clamp01(p / 0.4));
    c.save();
    c.translate(cx, cy);
    c.globalAlpha = gyroA;
    c.strokeStyle = "rgba(255,184,0,0.24)";
    c.lineWidth = 1;
    c.setLineDash([4, 5]);
    c.rotate(t * 0.7 + 0.35);
    c.beginPath();
    c.ellipse(0, 0, R * 1.26, R * 0.46, 0, 0, TAU);
    c.stroke();
    c.rotate(-t * 1.5 - 0.9);
    c.beginPath();
    c.ellipse(0, 0, R * 1.22, R * 0.4, 0, 0, TAU);
    c.stroke();
    c.restore();

    // Track + gradient progress arc
    c.lineWidth = ringW;
    c.strokeStyle = "rgba(255,255,255,0.09)";
    c.beginPath();
    c.arc(cx, cy, R, 0, TAU);
    c.stroke();
    const frac = clamp01(b.score / 100);
    if (frac > 0.005 && e > 0.01) {
      const grad = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      grad.addColorStop(0, "#ffb800");
      grad.addColorStop(0.6, "#ff8a1e");
      grad.addColorStop(1, "#ff5a2f");
      c.save();
      c.strokeStyle = grad;
      c.lineCap = "round";
      c.lineWidth = ringW;
      c.shadowColor = "rgba(255,150,0,0.55)";
      c.shadowBlur = 14;
      c.beginPath();
      c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * frac * e);
      c.stroke();
      c.restore();
    }

    const ta = easeOut(clamp01((p - 0.22) / 0.5));
    if (ta > 0.01) {
      c.save();
      c.globalAlpha = ta;
      c.textAlign = "center";
      c.textBaseline = "middle";
      setFont(c, { family: FONT_MONO, weight: 800, size: Math.max(7, R * 0.13), style: "normal", spacing: "1px" });
      c.fillStyle = "#ffb800";
      c.fillText("DAI", cx, cy - R * 0.44);
      setFont(c, { family: FONT_DISPLAY, weight: 700, size: Math.max(20, R * 0.52), style: "normal", spacing: "0px" });
      c.fillStyle = "#ffffff";
      c.fillText(String(Math.round(b.score * e)), cx, cy + R * 0.06);
      setFont(c, { family: FONT_MONO, weight: 700, size: Math.max(6.4, R * 0.105), style: "normal", spacing: "0.5px" });
      c.fillStyle = "rgba(255,255,255,0.72)";
      const tier = String(b.tier || "").toUpperCase();
      let tierSize = Math.max(6.4, R * 0.105);
      setFont(c, { family: FONT_MONO, weight: 700, size: tierSize, style: "normal", spacing: "0.5px" });
      const tw = c.measureText(tier).width;
      if (tw > b.w * 1.35) {
        tierSize *= (b.w * 1.35) / tw;
        setFont(c, { family: FONT_MONO, weight: 700, size: tierSize, style: "normal", spacing: "0.5px" });
      }
      c.fillText(tier, cx, cy + R * 0.62);
      c.restore();
    }
    c.restore();
    const ang = -Math.PI / 2 + TAU * 0.82 * easeInOut(p);
    b._caret = { x: cx + Math.cos(ang) * (R + ringW * 0.5 + 2), y: cy + Math.sin(ang) * (R + ringW * 0.5 + 2) };
  }

  function drawShowcase(sc, b, p, t) {
    const c = sc.ctx;
    const { x, y, w, h } = b;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const mobile = w < 620;
    c.save();
    roundRectPath(c, x, y, w, h, 0);
    c.clip();

    // Orbit guides
    const rx = Math.min(w * 0.36, 430);
    const ry = h * 0.33;
    const oa = easeOut(clamp01(p / 0.42));
    c.save();
    c.globalAlpha = oa;
    c.strokeStyle = "rgba(255,184,0,0.24)";
    c.lineWidth = 1;
    c.setLineDash([5, 7]);
    c.lineDashOffset = -t * 26;
    c.beginPath();
    c.ellipse(cx, cy + 4, rx, ry, 0, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = "rgba(255,184,0,0.08)";
    c.beginPath();
    c.ellipse(cx, cy + 4, rx * 0.78, ry * 0.72, 0, 0, TAU);
    c.stroke();
    c.restore();

    const cardW = Math.max(104, Math.min(228, w * (mobile ? 0.3 : 0.2)));
    const cardH = Math.max(118, Math.min(190, h * 0.62));
    const off = cardW * (mobile ? 0.78 : 0.86);
    const cards = mobile
      ? [
          [-1, -0.12, 0.86, 0.14, false, "02 / FLAGSHIP APP", "DSMBA FULL-STACK", "2025 – 2026"],
          [1, 0.12, 0.86, 0.2, false, "03 / DATA & BI", "ANALYTICS & CLOUD", "4 CERTIFICATIONS"],
          [0, 0, 1, 0.3, false, "01 / EXPERIENCE", "MADHURA TECHNOLOGIES", "OCT 2026 – PRESENT"]
        ]
      : [
          [-2, -0.2, 0.72, 0.12, true, "", "", ""],
          [2, 0.2, 0.72, 0.16, true, "", "", ""],
          [-1, -0.11, 0.88, 0.2, false, "02 / FLAGSHIP APP", "DSMBA FULL-STACK", "2025 – 2026"],
          [1, 0.11, 0.88, 0.26, false, "03 / DATA & BI", "ANALYTICS & CLOUD", "4 CERTIFICATIONS"],
          [0, 0, 1, 0.34, false, "01 / EXPERIENCE", "MADHURA TECHNOLOGIES", "OCT 2026 – PRESENT"]
        ];

    for (const [slot, rot, sc0, sp, ghost, kicker, title, badge] of cards) {
      const cp = easeOutBack(clamp01((p - sp) / 0.5), 1.1);
      if (cp <= 0.001) continue;
      const cw = cardW * sc0;
      const ch = cardH * sc0;
      const px = cx + slot * off;
      const py = cy + 8 - (slot === 0 ? 5 : 0) + (1 - cp) * 24;
      c.save();
      c.globalAlpha = clamp01(cp * 1.5) * (ghost ? 0.34 : 1);
      c.translate(px, py);
      c.rotate(rot);
      const cs = 0.82 + 0.18 * cp;
      c.scale(cs, cs);
      const gr = c.createLinearGradient(0, -ch / 2, 0, ch / 2);
      gr.addColorStop(0, ghost ? "rgba(20,17,11,0.92)" : "#1a150d");
      gr.addColorStop(1, ghost ? "rgba(10,9,7,0.92)" : "#0b0907");
      c.fillStyle = gr;
      c.shadowColor = "rgba(0,0,0,0.55)";
      c.shadowBlur = 22;
      c.shadowOffsetY = 10;
      roundRectPath(c, -cw / 2, -ch / 2, cw, ch, 14);
      c.fill();
      c.shadowColor = "transparent";
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      roundRectPath(c, -cw / 2 + 0.5, -ch / 2 + 0.5, cw - 1, ch - 1, 13.5);
      c.strokeStyle = ghost ? "rgba(255,184,0,0.18)" : "rgba(255,184,0,0.38)";
      c.lineWidth = 1;
      c.stroke();

      if (!ghost) {
        const pad = Math.max(9, cw * 0.09);
        const left = -cw / 2 + pad;
        const innerW = cw - pad * 2;
        const top = -ch / 2 + pad;
        const kSize = Math.max(5.6, Math.min(8.4, cw * 0.043));
        setFont(c, { family: FONT_MONO, weight: 800, size: kSize, style: "normal", spacing: "0.5px" });
        c.fillStyle = "#ffb800";
        c.textAlign = "left";
        c.textBaseline = "alphabetic";
        c.fillText(kicker, left, top + kSize + 1);
        const tSize = Math.max(12, cw * 0.115);
        const tStart = top + kSize + tSize + 5;
        const tl = drawMinorText(
          c,
          title,
          left,
          tStart,
          innerW,
          { family: FONT_DISPLAY, weight: 900, size: tSize, lineHeight: tSize * 0.98, style: "normal", spacing: "0px" },
          "#ffffff",
          2
        );
        const textBottom = tStart + (tl - 1) * tSize * 0.98;
        const barH = Math.max(3, ch * 0.03);
        const barGap = barH + 5;
        let by = Math.max(textBottom + 10, -ch / 2 + ch * 0.5);
        const barW = [0.94, 0.82, 0.58];
        const maxBy = ch / 2 - pad - 24;
        for (let i = 0; i < barW.length; i++) {
          if (by + i * barGap + barH > maxBy) break;
          fillRoundRect(c, left, by + i * barGap, innerW * barW[i], barH, barH / 2, i === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.13)");
        }
        const bFont = Math.max(5.4, Math.min(6.6, cw * 0.036));
        const bw = Math.min(innerW, cw * 0.56);
        const badgeY = ch / 2 - pad - 16;
        if (badgeY > textBottom + 4) {
          fillRoundRect(c, left, badgeY, bw, 16, 8, "rgba(255,184,0,0.14)");
          setFont(c, { family: FONT_MONO, weight: 800, size: bFont, style: "normal", spacing: "0.4px" });
          c.fillStyle = "#ffcf5c";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(badge, left + bw / 2, badgeY + 8.5, bw - 8);
        }
      } else {
        c.strokeStyle = "rgba(255,184,0,0.25)";
        c.lineWidth = 1;
        c.strokeRect(-cw / 2 + 16, -ch / 2 + 18, cw * 0.42, 5);
        c.strokeRect(-cw / 2 + 16, -ch / 2 + 34, cw * 0.62, 5);
      }
      c.restore();
    }

    // Orbiting swarm-colored dots
    const dotA = easeOut(clamp01((p - 0.12) / 0.42));
    if (dotA > 0.01) {
      const cols = ["#60A5FA", "#FACC15", "#FB923C", "#C084FC", "#2DD4BF", "#34D399", "#FB7185"];
      c.save();
      c.globalAlpha = dotA;
      for (let i = 0; i < cols.length; i++) {
        const ang = -Math.PI / 2 + (i / cols.length) * TAU + t * 1.35;
        const dx = cx + Math.cos(ang) * rx;
        const dy = cy + 4 + Math.sin(ang) * ry;
        c.fillStyle = cols[i];
        c.shadowColor = cols[i];
        c.shadowBlur = 8;
        c.beginPath();
        c.arc(dx, dy, 3, 0, TAU);
        c.fill();
      }
      c.restore();
    }
    c.restore();
    const ang = -Math.PI / 2 + Math.PI * 1.65 * easeInOut(p);
    b._caret = { x: cx + Math.cos(ang) * rx, y: cy + 4 + Math.sin(ang) * ry };
  }

  // ---------- Swarm cursor agents: runtime, trails, cursors ----------
  const ROAM = [
    [0.18, 0.22], [0.5, 0.16], [0.82, 0.22], [0.14, 0.52],
    [0.5, 0.5], [0.86, 0.54], [0.22, 0.8], [0.58, 0.84],
    [0.82, 0.78], [0.34, 0.38], [0.66, 0.36], [0.1, 0.72],
    [0.9, 0.38], [0.48, 0.68]
  ];

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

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

  function buildLiveAgents(sc) {
    const names = sc.mobile ? MOBILE_AGENT_NAMES : AGENTS.map((a) => a.name);
    const roster = names.map((n) => AGENTS.find((a) => a.name === n)).filter(Boolean);
    sc.liveAgents = roster.map((a, i) => {
      const h1 = hash(i * 7.13 + sc.seed);
      const h2 = hash(i * 3.71 + 1.7 + sc.seed);
      let sx;
      let sy;
      if (i % 4 === 0) {
        sx = h1 * sc.w;
        sy = -26 - h2 * 36;
      } else if (i % 4 === 1) {
        sx = sc.w + 22 + h2 * 26;
        sy = h1 * sc.h;
      } else if (i % 4 === 2) {
        sx = h1 * sc.w;
        sy = sc.h + 26 + h2 * 36;
      } else {
        sx = -22 - h2 * 26;
        sy = h1 * sc.h;
      }
      return {
        agent: a,
        name: a.name,
        color: a.color,
        index: i,
        pos: { x: sx, y: sy },
        target: { x: sx, y: sy },
        blocks: [],
        free: 0,
        trail: []
      };
    });
    sc.byName = {};
    sc.liveAgents.forEach((ag) => {
      sc.byName[ag.name] = ag.index;
    });
  }

  function startPointOf(b) {
    switch (b.kind) {
      case "shell":
        return { x: b.x, y: b.y + Math.min(b.radius, b.h / 2) };
      case "rule":
        return { x: b.x, y: b.y };
      case "showcase":
        return { x: b.x + b.w / 2, y: b.y + b.h * 0.15 };
      case "ring":
        return { x: b.x + b.w / 2, y: b.y + b.h / 2 - Math.min(b.w, b.h) * 0.39 };
      case "giant":
        return { x: b.x + b.w * 0.14, y: b.y + b.h / 2 };
      case "button":
      case "chip":
      case "dot":
        return { x: b.x + Math.min(12, b.w / 2), y: b.y + b.h / 2 };
      case "field":
        return { x: b.x + 8, y: b.y + b.h / 2 };
      case "slider":
        return { x: b.x + 8, y: b.y + b.h / 2 };
      case "faq":
        return { x: b.content.x, y: b.y + b.h / 2 };
      default:
        return b.startCaret || { x: b.x + 6, y: b.y + b.h / 2 };
    }
  }

  function roamTarget(ag, sc, t) {
    const a = ROAM[ag.index % ROAM.length];
    const driftX = Math.sin(t * 0.75 + ag.index * 2.1) * 0.055 + Math.sin(t * 0.33 + ag.index) * 0.03;
    const driftY = Math.cos(t * 0.62 + ag.index * 1.3) * 0.06 + Math.sin(t * 0.41 + ag.index * 0.7) * 0.025;
    return {
      x: (a[0] + driftX) * sc.w,
      y: (a[1] + driftY) * sc.h
    };
  }

  function agentTarget(ag, sc, t) {
    const bs = ag.blocks;
    if (!bs.length) return roamTarget(ag, sc, t);
    let cur = null;
    let next = null;
    for (let i = 0; i < bs.length; i++) {
      if (t <= bs[i].end + 0.07) {
        cur = bs[i];
        next = bs[i + 1] || null;
        break;
      }
    }
    if (!cur) {
      // Work is done: regroup toward a roaming anchor for the polish pass.
      return roamTarget(ag, sc, t);
    }
    if (t < cur.start) {
      // Approach the layer we are about to build, circling its start point.
      const sp = startPointOf(cur);
      const ang = t * 2.4 + ag.index * 1.7;
      return { x: sp.x + Math.cos(ang) * 9, y: sp.y + Math.sin(ang * 1.2) * 6 };
    }
    if (t > cur.end + 0.07) {
      const sp = next ? startPointOf(next) : roamTarget(ag, sc, t);
      const ang = t * 2.6 + ag.index * 1.9;
      return { x: sp.x + Math.cos(ang) * 8, y: sp.y + Math.sin(ang * 1.15) * 6 };
    }
    const c = cur._caret || startPointOf(cur);
    const big = cur.kind === "showcase" || cur.kind === "ring";
    const r = big ? 11 : cur.kind === "heading" || cur.kind === "giant" ? 5.5 : 4.2;
    const ang = t * (4.6 + (ag.index % 4) * 0.9) + ag.index * 1.93;
    const ox = Math.cos(ang) * r;
    const oy = Math.sin(ang * 1.27) * r * 0.82;
    // Keep the pointer tip just ahead of the caret while typing/writing.
    return { x: c.x + ox + (big ? 0 : 2), y: c.y + oy };
  }

  function updateAgents(sc, dt) {
    const t = sc.t;
    for (const ag of sc.liveAgents) {
      const target = agentTarget(ag, sc, t);
      const k = dt > 0 ? 1 - Math.exp(-dt * (ag.blocks.length ? 23 : 9)) : 0;
      ag.target = target;
      ag.pos.x += (target.x - ag.pos.x) * k;
      ag.pos.y += (target.y - ag.pos.y) * k;
      ag.pos.x = clamp(ag.pos.x, -14, sc.w + 14);
      ag.pos.y = clamp(ag.pos.y, -14, sc.h + 14);
      ag.trail.unshift({ x: ag.pos.x, y: ag.pos.y });
      if (ag.trail.length > 12) ag.trail.length = 12;
    }
  }

  function agentAlpha(ag, sc, t) {
    const entry = clamp01((t - ag.index * 0.014) / 0.26);
    const exit = 1 - clamp01((t - (sc.revealAt - 0.14)) / 0.3);
    return entry * exit;
  }

  function drawTrails(sc, t) {
    const c = sc.ctx;
    for (const ag of sc.liveAgents) {
      const life = agentAlpha(ag, sc, t);
      if (life <= 0.01 || ag.trail.length < 2) continue;
      c.save();
      c.globalAlpha = 0.22 * life;
      c.strokeStyle = ag.color;
      c.lineWidth = 1.6;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(ag.trail[0].x, ag.trail[0].y);
      for (let k = 1; k < ag.trail.length; k++) c.lineTo(ag.trail[k].x, ag.trail[k].y);
      c.stroke();
      c.globalAlpha = 0.075 * life;
      c.lineWidth = 5;
      c.stroke();
      c.restore();
    }
  }

  function drawCursorAgent(c, sc, ag, alpha, scale, t) {
    if (alpha <= 0.004) return;
    const s = scale * (0.9 + 0.1 * clamp01(alpha * 2));
    const pos = ag.pos;
    const agent = ag.agent;
    c.save();
    c.globalAlpha = alpha;
    c.translate(pos.x, pos.y);
    c.scale(s, s);
    c.rotate(Math.sin(t * 2.2 + ag.index * 1.7) * 0.04);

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

    c.font = `800 10.5px ${FONT_SANS}`;
    const tw = c.measureText(agent.name).width;
    const pw = tw + 12;
    const flip = pos.x > sc.w - 86;
    const bx = flip ? -10 - pw : 10;
    c.shadowColor = "rgba(0,0,0,0.35)";
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    fillRoundRect(c, bx, 16, pw, 17.5, 8.75, agent.color);
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.fillStyle = "#0b0802";
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(agent.name, bx + 6, 25.1);
    c.restore();
  }

  function drawSectionMotes(c, w, h, t, light) {
    c.save();
    for (let i = 0; i < 26; i++) {
      const px = ((Math.sin(i * 12.9898 + t * 0.022 * ((i % 3) + 1)) + 1) / 2) * w;
      const py = ((Math.cos(i * 78.233 + t * 0.03 * ((i % 2) + 1)) + 1) / 2) * h;
      const flick = (Math.sin(t * 0.85 + i * 1.7) + 1) / 2;
      c.globalAlpha = light ? 0.05 + 0.1 * flick : 0.06 + 0.15 * flick;
      c.fillStyle = light ? (i % 4 === 0 ? "#8c4f00" : "#ffb800") : i % 4 === 0 ? "#ffe1a8" : "#ffb800";
      c.beginPath();
      c.arc(px, py, 0.8 + (i % 3) * 0.55, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  // ---------- Scene rendering, layer + lifecycle ----------
  const REVEAL_DUR = 0.62;
  const PRE_ROLL = 0.06;
  const queue = [];
  const sceneByEl = new Map();
  let activeScene = null;
  let rafId = 0;
  let lastTs = 0;
  let wallTime = 0;

  function drawBlock(sc, b, p, t) {
    switch (b.kind) {
      case "shell": drawShell(sc, b, p); break;
      case "rule": drawRule(sc, b, p); break;
      case "showcase": drawShowcase(sc, b, p, t); break;
      case "ring": drawRing(sc, b, p, t); break;
      case "giant": drawGiant(sc, b, p, t); break;
      case "heading":
      case "paragraph":
      case "small":
        drawTyped(sc, b, p, t);
        break;
      case "button":
      case "chip":
      case "dot":
        drawControl(sc, b, p, t); break;
      case "faq": drawFaq(sc, b, p, t); break;
      case "field": drawField(sc, b, p, t); break;
      case "slider": drawSlider(sc, b, p, t); break;
      default: break;
    }
  }

  function renderScene(sc, dt) {
    const c = sc.ctx;
    if (!c) return;
    const w = sc.w;
    const h = sc.h;
    const t = sc.t;
    c.setTransform(sc.dpr, 0, 0, sc.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    drawBackdrop(sc);
    drawSectionMotes(c, w, h, wallTime, sc.light);

    const order = sc.drawOrder;
    for (let i = 0; i < order.length; i++) {
      const b = order[i];
      if (t < b.start) continue;
      const p = clamp01((t - b.start) / b.dur);
      drawBlock(sc, b, p, t);
    }
    if (t >= sc.polishStart) drawPolish(sc);

    updateAgents(sc, dt);
    drawTrails(sc, t);
    const scale = sc.mobile ? 0.94 : 1.04;
    for (const ag of sc.liveAgents) {
      drawCursorAgent(c, sc, ag, agentAlpha(ag, sc, t), scale, t);
    }

    // HUD progress
    if (sc.hudBar) {
      const pct = Math.round(clamp01(t / sc.revealAt) * 100);
      if (pct !== sc._pct) {
        sc._pct = pct;
        sc.hudBar.style.width = pct + "%";
      }
      let done = 0;
      for (let i = 0; i < order.length; i++) if (t >= order[i].end) done++;
      if (done !== sc._done) {
        sc._done = done;
        if (sc.hudMeta) sc.hudMeta.textContent = `${sc.liveAgents.length} AGENTS · ${done}/${order.length} LAYERS`;
      }
    }
  }

  function createLayer(sc) {
    const layer = document.createElement("div");
    layer.className = "swarm-layer";
    layer.setAttribute("aria-hidden", "true");
    const canvas = document.createElement("canvas");
    canvas.className = "swarm-canvas";
    layer.appendChild(canvas);
    const hud = document.createElement("div");
    hud.className = "swarm-hud";
    hud.innerHTML =
      '<span class="swarm-hud-pulse"></span>' +
      '<span class="swarm-hud-title"></span>' +
      '<span class="swarm-hud-sep"></span>' +
      '<span class="swarm-hud-meta"></span>' +
      '<span class="swarm-hud-skip">CLICK / ESC TO SKIP</span>' +
      '<span class="swarm-hud-bar"><i></i></span>';
    layer.appendChild(hud);
    layer.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      skipActive();
    });
    sc.layer = layer;
    sc.canvas = canvas;
    sc.hud = hud;
    sc.hudTitle = hud.querySelector(".swarm-hud-title");
    sc.hudMeta = hud.querySelector(".swarm-hud-meta");
    sc.hudBar = hud.querySelector(".swarm-hud-bar i");
    return layer;
  }

  function ensureLoop() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function startScene(sc) {
    if (activeScene || sc.state !== "idle") return;
    if (reducedMotion.matches || introRunning()) return;
    const w = sc.el.offsetWidth || sc.el.clientWidth;
    const h = sc.el.offsetHeight || sc.el.clientHeight;
    if (w < 24 || h < 24) return;

    sc.w = w;
    sc.h = h;
    sc.mobile = (window.innerWidth || 1280) < 760 || w < 680;
    sc.seed = hash(sc.index * 3.17 + 2.3) * 10;
    sc.state = "building";
    sc.t = 0;
    sc.revealT = 0;
    sc.revealDur = REVEAL_DUR;
    sc.sawVisible = false;
    sc.queued = false;
    sc._pct = -1;
    sc._done = -1;
    sc.lastBlockCount = 0;

    const layer = createLayer(sc);

    const fit = Math.sqrt(6.2e6 / Math.max(1, w * h));
    sc.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, fit));
    sc.canvas.width = Math.round(w * sc.dpr);
    sc.canvas.height = Math.round(h * sc.dpr);
    sc.ctx = sc.canvas.getContext("2d");

    // Measure the live DOM first (it is still visible here), then mount the
    // layer and hide the real content while the swarm redraws it.
    buildLiveAgents(sc);
    sc.blocks = extractBlocks(sc, sc.ctx);
    sc.lastBlockCount = sc.blocks.length;
    if (!sc.blocks.length) {
      cleanupScene(sc);
      sc.state = "built";
      sc.el.classList.add("swarm-built");
      return;
    }
    sc.el.appendChild(layer);
    sc.el.classList.add("swarm-building");
    scheduleScene(sc);
    sc.drawOrder = sc.blocks.slice().sort((a, b) => a.start - b.start || a.end - b.end);

    sc.hudTitle.textContent = `${SECTION_NAMES[sc.id] || sc.id.toUpperCase()} / SWARM BUILD`;
    sc.hudMeta.textContent = `${sc.liveAgents.length} AGENTS · 0/${sc.blocks.length} LAYERS`;
    activeScene = sc;
    updateAgents(sc, 0);
    renderScene(sc, 0);
    ensureLoop();
  }

  function enterReveal(sc) {
    if (sc.state !== "building") return;
    sc.state = "revealing";
    sc.revealT = 0;
    sc.el.classList.remove("swarm-building");
    sc.el.classList.add("swarm-revealing");
    if (sc.layer) sc.layer.style.pointerEvents = "none";
  }

  function cleanupScene(sc) {
    if (sc.layer && sc.layer.parentNode) sc.layer.parentNode.removeChild(sc.layer);
    sc.el.classList.remove("swarm-building", "swarm-revealing");
    sc.lastBlockCount = Math.max(sc.lastBlockCount || 0, sc.blocks ? sc.blocks.length : 0);
    sc.layer = null;
    sc.canvas = null;
    sc.ctx = null;
    sc.hud = null;
    sc.hudTitle = null;
    sc.hudMeta = null;
    sc.hudBar = null;
    sc.blocks = [];
    sc.drawOrder = [];
    sc.liveAgents = [];
    sc.byName = {};
    sc.queued = false;
    if (activeScene === sc) activeScene = null;
  }

  function finishBuilt(sc) {
    cleanupScene(sc);
    sc.state = "built";
    sc.el.classList.add("swarm-built");
  }

  function forceFinish(sc) {
    if (!sc) return;
    if (sc.state === "building" || sc.state === "revealing") {
      const wasActive = activeScene === sc;
      finishBuilt(sc);
      if (wasActive) pump();
    } else if (sc.queued) {
      unqueue(sc);
    }
  }

  function skipActive() {
    const sc = activeScene;
    if (!sc) return;
    if (sc.state === "building") {
      sc.t = sc.revealAt;
      sc.revealDur = 0.22;
      enterReveal(sc);
    } else if (sc.state === "revealing") {
      finishBuilt(sc);
      pump();
    }
  }

  function trackVisibility(sc) {
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    const r = sc.el.getBoundingClientRect();
    const visH = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top));
    const vis = visH / Math.max(1, Math.min(r.height, vh));
    if (vis > 0.12) sc.sawVisible = true;
    // If the visitor scrolls on before the build completes, hand over the real DOM.
    if (sc.sawVisible && vis <= 0.02) forceFinish(sc);
  }

  function frame(now) {
    rafId = 0;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;
    wallTime += dt;
    const sc = activeScene;
    if (!sc) {
      lastTs = 0;
      return;
    }
    if (sc.state === "building") {
      sc.t += dt;
      if (sc.t >= sc.revealAt) {
        sc.t = sc.revealAt;
        renderScene(sc, dt);
        enterReveal(sc);
      } else {
        renderScene(sc, dt);
        trackVisibility(sc);
      }
    }
    if (sc.state === "revealing") {
      sc.revealT += dt / Math.max(0.08, sc.revealDur);
      const r = clamp01(sc.revealT);
      if (sc.layer) sc.layer.style.opacity = (1 - easeInOut(r)).toFixed(3);
      if (r >= 1) {
        finishBuilt(sc);
        pump();
      }
    }
    if (activeScene) rafId = requestAnimationFrame(frame);
    else lastTs = 0;
  }

  // ---------- Triggering, queue + public API ----------
  function introRunning() {
    if (document.body.classList.contains("intro-on")) return true;
    const si = window.SwarmIntro;
    return !!(si && typeof si.isRunning === "function" && si.isRunning());
  }

  function isSceneInView(sc) {
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const margin = vh * PRE_ROLL;
    const r = sc.el.getBoundingClientRect();
    return r.bottom > -margin && r.top < vh + margin && r.right > 0 && r.left < vw;
  }

  function overlapRatio(sc) {
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    const r = sc.el.getBoundingClientRect();
    const visH = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top));
    return visH / Math.max(1, Math.min(r.height, vh));
  }

  function pump() {
    if (activeScene) {
      if (activeScene.state === "building" && activeScene.sawVisible && overlapRatio(activeScene) <= 0.02) {
        forceFinish(activeScene);
      }
      if (activeScene) return;
    }
    if (reducedMotion.matches || introRunning()) return;
    // Keep only idle scenes still close to the viewport (the observer re-arms the rest).
    for (let i = queue.length - 1; i >= 0; i--) {
      const s = queue[i];
      if (s.state !== "idle" || !isSceneInView(s)) {
        s.queued = false;
        queue.splice(i, 1);
      }
    }
    if (!queue.length) return;
    // Build the section that fills most of the viewport (ties go to the top-most);
    // this keeps FAQ ahead of the footer, while a jump to the footer starts Contact.
    let best = 0;
    let bestOv = -1;
    let bestTop = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const sc = queue[i];
      const ov = overlapRatio(sc);
      const top = sc.el.getBoundingClientRect().top;
      if (ov > bestOv + 1e-6 || (Math.abs(ov - bestOv) <= 1e-6 && top < bestTop)) {
        bestOv = ov;
        bestTop = top;
        best = i;
      }
    }
    const next = queue.splice(best, 1)[0];
    next.queued = false;
    startScene(next);
  }

  function enqueue(sc) {
    if (reducedMotion.matches || sc.state !== "idle" || sc.queued) return;
    if (introRunning()) return;
    sc.queued = true;
    queue.push(sc);
    pump();
  }

  function unqueue(sc) {
    if (!sc.queued) return;
    sc.queued = false;
    const i = queue.indexOf(sc);
    if (i >= 0) queue.splice(i, 1);
  }

  function onIntersect(entries) {
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    for (const entry of entries) {
      const sc = sceneByEl.get(entry.target);
      if (!sc) continue;
      if (entry.isIntersecting) {
        enqueue(sc);
      } else {
        unqueue(sc);
        if (sc === activeScene) {
          const r = sc.el.getBoundingClientRect();
          if (r.bottom <= 2 || r.top >= vh - 2) forceFinish(sc);
        }
      }
    }
  }

  function kick() {
    if (reducedMotion.matches || introRunning()) return;
    for (const sc of scenes) {
      if (sc.state === "idle" && isSceneInView(sc)) enqueue(sc);
    }
    pump();
  }

  function reset() {
    queue.length = 0;
    for (const sc of scenes) {
      if (sc.layer && sc.layer.parentNode) sc.layer.parentNode.removeChild(sc.layer);
      sc.el.classList.remove("swarm-building", "swarm-revealing", "swarm-built");
      sc.layer = null;
      sc.canvas = null;
      sc.ctx = null;
      sc.hud = null;
      sc.hudTitle = null;
      sc.hudMeta = null;
      sc.hudBar = null;
      sc.blocks = [];
      sc.drawOrder = [];
      sc.liveAgents = [];
      sc.byName = {};
      sc.state = "idle";
      sc.queued = false;
      sc.t = 0;
      sc.sawVisible = false;
      sc.lastBlockCount = 0;
    }
    activeScene = null;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    lastTs = 0;
  }

  function onKeyDown(e) {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    if (!activeScene || introRunning()) return;
    e.preventDefault();
    skipActive();
  }

  function sectionIsLight(el) {
    if (el.classList.contains("editorial-light")) return true;
    const bg = parseColor(getComputedStyle(el).backgroundColor);
    if (bg.a > 0.5) {
      const lum = bg.r * 0.3 + bg.g * 0.59 + bg.b * 0.11;
      if (lum > 150) return true;
    }
    return false;
  }

  // ---------- Boot ----------
  const scenes = sectionEls.map((el, index) => {
    const id = el.id || `section-${index}`;
    return {
      el,
      id,
      index,
      name: SECTION_NAMES[id] || id,
      light: sectionIsLight(el),
      state: "idle",
      layer: null,
      canvas: null,
      ctx: null,
      hud: null,
      blocks: [],
      drawOrder: [],
      liveAgents: [],
      byName: {},
      queued: false,
      t: 0,
      sawVisible: false,
      lastBlockCount: 0
    };
  });
  scenes.forEach((sc) => sceneByEl.set(sc.el, sc));

  // Sections are visible natively; the swarm layer mounts on demand at scroll time.
  document.documentElement.classList.add("swarm-sections");

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(onIntersect, {
      rootMargin: `${Math.round(PRE_ROLL * 100)}% 0px ${Math.round(PRE_ROLL * 100)}% 0px`,
      threshold: 0
    });
    scenes.forEach((sc) => io.observe(sc.el));
  }

  let lastResizeW = window.innerWidth || 1280;
  let lastResizeH = window.innerHeight || 800;
  window.addEventListener(
    "resize",
    () => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 800;
      if (Math.abs(w - lastResizeW) <= 24 && Math.abs(h - lastResizeH) <= 150) return;
      lastResizeW = w;
      lastResizeH = h;
      if (activeScene) forceFinish(activeScene);
    },
    { passive: true }
  );
  window.addEventListener("keydown", onKeyDown, true);
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) reset();
      else kick();
    });
  }

  window.SwarmSections = {
    kick,
    reset,
    skip: skipActive,
    isActive: () => !!activeScene,
    debug: () => ({
      active: activeScene ? activeScene.id : null,
      state: activeScene ? activeScene.state : "idle",
      t: activeScene ? activeScene.t : 0,
      revealAt: activeScene ? activeScene.revealAt : 0,
      blocks: activeScene ? activeScene.blocks.length : 0,
      agents: activeScene ? activeScene.liveAgents.length : 0,
      activeBlocks: activeScene
        ? activeScene.blocks.map((b) => ({
            kind: b.kind,
            start: +b.start.toFixed(2),
            end: +b.end.toFixed(2),
            ag: b.agent,
            x: Math.round(b.x),
            y: Math.round(b.y),
            w: Math.round(b.w),
            h: Math.round(b.h),
            text: String(b.lines ? b.lines[0] : b.text || b.value || "").slice(0, 26)
          }))
        : [],
      queued: queue.map((s) => s.id),
      reduced: reducedMotion.matches,
      intro: introRunning(),
      scenes: scenes.map((s) => ({
        id: s.id,
        state: s.state,
        blocks: s.lastBlockCount || 0,
        inView: isSceneInView(s),
        queued: !!s.queued
      }))
    })
  };
})();
