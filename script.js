(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ==================== WEB AUDIO TONE ENGINE ====================
  let audioCtx = null;
  let soundEnabled = false;
  const soundBtn = document.getElementById("soundToggle");
  const soundLabel = soundBtn?.querySelector(".sound-label");

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx?.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playTone(freq = 330, duration = 0.09, gainPeak = 0.04) {
    if (!soundEnabled) return;
    try {
      ensureAudio();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainPeak, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore blocked audio contexts
    }
  }

  function setSound(enabled) {
    soundEnabled = enabled;
    soundBtn?.setAttribute("aria-pressed", String(enabled));
    if (soundLabel) soundLabel.textContent = enabled ? "SOUND ON" : "SOUND OFF";
    if (enabled) {
      playTone(220, 0.2, 0.04);
      setTimeout(() => playTone(329.6, 0.22, 0.03), 70);
      setTimeout(() => playTone(440, 0.28, 0.03), 140);
    }
  }

  soundBtn?.addEventListener("click", () => setSound(!soundEnabled));

  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let curX = mouseX;
  let curY = mouseY;

  // ==================== 3D RING FLY-THROUGH ENTRANCE (Pure ring + clean WELCOME finale) ====================
  const introCurtain = document.getElementById("introCurtain");
  const introWelcome = document.getElementById("introWelcome");
  const introSkipBtn = document.getElementById("introSkipBtn");
  const introBarFill = document.getElementById("introBarFill");
  const replayIntroBtn = document.getElementById("replayIntroBtn");
  const heroReplayBtn = document.getElementById("heroReplayBtn");

  const activeWorld = {
    primary: "#ffb800",
    secondary: "#ff4c24",
    star: "#ffe1a8"
  };

  // Wrap hero headline words in .blur-word spans for blur-to-sharp entrance reveal
  const heroTitleLines = Array.from(document.querySelectorAll(".hero-title .title-line"));
  heroTitleLines.forEach((line, lIdx) => {
    const words = (line.textContent || "").trim().split(/\s+/);
    line.innerHTML = words
      .map((w, wIdx) => `<span class="blur-word" style="transition-delay:${(lIdx * 3 + wIdx) * 75}ms">${w}</span>`)
      .join(" ");
  });

  // ==================== ANIMATED HERO STAT COUNTERS & CAPSULE WELCOME WAVE ====================
  const counterEls = Array.from(document.querySelectorAll("[data-count-target]"));
  let countersPlayed = false;

  function animateStatCounters() {
    if (countersPlayed || reducedMotion || !counterEls.length) return;
    countersPlayed = true;
    const duration = 1150;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      counterEls.forEach((el) => {
        const target = parseFloat(el.dataset.countTarget || "0");
        const decimals = parseInt(el.dataset.countDecimals || "0", 10);
        const suffix = el.dataset.countSuffix || "";
        const current = target * eased;
        el.textContent = `${decimals > 0 ? current.toFixed(decimals) : Math.round(current)}${suffix}`;
      });
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }

  function triggerHeroWelcomeWave() {
    if (reducedMotion || typeof boostEnergy === "undefined") return;
    const order = [3, 2, 4, 1, 5, 0, 6];
    order.forEach((idx, step) => {
      setTimeout(() => {
        boostEnergy[idx] = 0.62;
      }, step * 90);
    });
  }

  let introRunning = false;
  let introRaf = null;
  let introRenderer = null;
  let introResizeHandler = null;
  let introCleanupTimer = null;

  function makeCardCanvasTexture(index, isGlass) {
    const c = document.createElement("canvas");
    c.width = 600;
    c.height = 400;
    const g = c.getContext("2d");

    if (isGlass) {
      const base = g.createLinearGradient(0, 0, 600, 400);
      base.addColorStop(0, "rgba(115, 118, 124, 0.28)");
      base.addColorStop(0.42, "rgba(62, 65, 70, 0.2)");
      base.addColorStop(1, "rgba(24, 26, 30, 0.34)");
      g.fillStyle = base;
      g.fillRect(0, 0, 600, 400);

      const sheen = g.createLinearGradient(0, 0, 600, 340);
      sheen.addColorStop(0, "rgba(255, 255, 255, 0.18)");
      sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.05)");
      sheen.addColorStop(0.7, "rgba(255, 255, 255, 0)");
      sheen.addColorStop(1, "rgba(0, 0, 0, 0.16)");
      g.fillStyle = sheen;
      g.fillRect(0, 0, 600, 400);

      g.save();
      g.globalAlpha = 0.12;
      g.translate(300, 200);
      g.rotate(-0.36);
      const reflection = g.createLinearGradient(-110, 0, 110, 0);
      reflection.addColorStop(0, "rgba(255, 255, 255, 0)");
      reflection.addColorStop(0.5, "rgba(255, 255, 255, 0.5)");
      reflection.addColorStop(1, "rgba(255, 255, 255, 0)");
      g.fillStyle = reflection;
      g.fillRect(-110, -330, 220, 660);
      g.restore();

      g.strokeStyle = "rgba(255, 255, 255, 0.18)";
      g.lineWidth = 2;
      g.strokeRect(2, 2, 596, 396);
    } else {
      // Rich procedural abstract light-art cards (zero text/titles/names)
      const palettes = [
        ["#0c0b0e", "#ffb800", "#ff4c24"],
        ["#060c18", "#38bdf8", "#818cf8"],
        ["#14070e", "#f43f5e", "#ffb800"],
        ["#071410", "#10b981", "#a3e635"],
        ["#0e081c", "#c084fc", "#f472b6"]
      ];
      const pal = palettes[index % palettes.length];
      g.fillStyle = pal[0];
      g.fillRect(0, 0, 600, 400);

      const bgGrad = g.createRadialGradient(
        180 + ((index * 97) % 260),
        120 + ((index * 67) % 180),
        20,
        300,
        200,
        360
      );
      bgGrad.addColorStop(0, pal[1]);
      bgGrad.addColorStop(0.5, pal[2]);
      bgGrad.addColorStop(1, "rgba(0, 0, 0, 0.88)");
      g.globalAlpha = 0.72;
      g.fillStyle = bgGrad;
      g.fillRect(0, 0, 600, 400);
      g.globalAlpha = 1;

      // Subtle architectural wave lines & light beams
      g.strokeStyle = "rgba(255, 255, 255, 0.16)";
      g.lineWidth = 1.5;
      for (let w = 0; w < 6; w++) {
        g.beginPath();
        for (let x = 0; x <= 600; x += 24) {
          const y = 200 + Math.sin(x * 0.015 + w * 0.65 + index) * (42 + w * 10);
          if (x === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }

      // Soft glowing orb accent
      const orb = g.createRadialGradient(420, 140, 4, 420, 140, 130);
      orb.addColorStop(0, "rgba(255, 255, 255, 0.55)");
      orb.addColorStop(0.35, pal[1]);
      orb.addColorStop(1, "rgba(0, 0, 0, 0)");
      g.globalAlpha = 0.55;
      g.fillStyle = orb;
      g.fillRect(0, 0, 600, 400);
      g.globalAlpha = 1;

      g.strokeStyle = "rgba(255, 255, 255, 0.14)";
      g.lineWidth = 2;
      g.strokeRect(2, 2, 596, 396);
    }

    return c;
  }

  function finishIntro() {
    if (!introCurtain) return;
    introRunning = false;
    if (introRaf) cancelAnimationFrame(introRaf);
    if (introResizeHandler) {
      window.removeEventListener("resize", introResizeHandler);
      introResizeHandler = null;
    }
    introCurtain.classList.add("is-leaving");
    introWelcome?.classList.remove("is-visible");
    document.body.classList.remove("intro-on");
    setTimeout(() => {
      animateStatCounters();
      triggerHeroWelcomeWave();
    }, 180);

    if (introCleanupTimer) clearTimeout(introCleanupTimer);
    introCleanupTimer = setTimeout(() => {
      if (introRenderer) {
        introRenderer.dispose();
        introRenderer = null;
      }
    }, 1150);
  }

  function startRingIntro() {
    if (!introCurtain) return;
    if (introCleanupTimer) clearTimeout(introCleanupTimer);
    if (introRaf) cancelAnimationFrame(introRaf);
    if (introResizeHandler) {
      window.removeEventListener("resize", introResizeHandler);
      introResizeHandler = null;
    }
    if (introRenderer) {
      introRenderer.dispose();
      introRenderer = null;
    }

    introRunning = true;
    countersPlayed = false;
    document.body.classList.add("intro-on");
    introCurtain.classList.remove("is-leaving");
    introWelcome?.classList.remove("is-visible");
    if (introBarFill) introBarFill.style.transform = "scaleX(0)";

    if (reducedMotion) {
      setTimeout(finishIntro, 180);
      return;
    }

    // Use a fresh canvas element on each run so WebGL context initializes cleanly
    const oldCanvas = document.getElementById("introCanvas");
    const canvas = document.createElement("canvas");
    canvas.id = "introCanvas";
    canvas.className = "intro-canvas";
    canvas.setAttribute("aria-hidden", "true");
    if (oldCanvas) oldCanvas.replaceWith(canvas);
    else introCurtain.prepend(canvas);

    const N = 15;
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeOut = (p) => 1 - Math.pow(1 - p, 3);
    const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

    const THREE = window.THREE;
    if (THREE) {
      try {
        introRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        introRenderer = null;
      }
    }

    if (THREE && introRenderer) {
      introRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      introRenderer.outputEncoding = THREE.sRGBEncoding;

      const CARD_W = 1.6;
      const CARD_H = CARD_W / 1.5;
      const R = Math.max(4, (N * CARD_W * 1.12) / (Math.PI * 2));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
      let camZ = R * 1.8;
      const ring = new THREE.Group();
      scene.add(ring);

      function resize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        introRenderer.setSize(w, h, false);
        camera.aspect = w / h;
        camZ = (R * 1.8) / Math.min(1, (w / h) * 0.7);
        scene.fog = new THREE.Fog(0x000000, camZ, camZ + R * 2.4);
        camera.updateProjectionMatrix();
      }
      introResizeHandler = resize;
      window.addEventListener("resize", resize);
      resize();

      // Rounded-rectangle card geometry matching audreychoustudios.com
      const CORNER = 0.13;
      const hw = CARD_W / 2;
      const hh = CARD_H / 2;
      const sh = new THREE.Shape();
      sh.moveTo(-hw + CORNER, -hh);
      sh.lineTo(hw - CORNER, -hh);
      sh.quadraticCurveTo(hw, -hh, hw, -hh + CORNER);
      sh.lineTo(hw, hh - CORNER);
      sh.quadraticCurveTo(hw, hh, hw - CORNER, hh);
      sh.lineTo(-hw + CORNER, hh);
      sh.quadraticCurveTo(-hw, hh, -hw, hh - CORNER);
      sh.lineTo(-hw, -hh + CORNER);
      sh.quadraticCurveTo(-hw, -hh, -hw + CORNER, -hh);
      const geo = new THREE.ShapeGeometry(sh, 8);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let k = 0; k < pos.count; k++) {
        uv.setXY(k, (pos.getX(k) + hw) / CARD_W, (pos.getY(k) + hh) / CARD_H);
      }

      const cards = Array.from({ length: N }, (_, i) => {
        const isGlass = i % 3 === 1;
        const tex = new THREE.CanvasTexture(makeCardCanvasTexture(i, isGlass));
        tex.encoding = THREE.sRGBEncoding;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: !isGlass,
          opacity: 0
        });
        const mesh = new THREE.Mesh(geo, mat);
        const back = new THREE.Mesh(geo, mat);
        back.rotation.y = Math.PI;
        mesh.add(back);

        const a = (i / N) * Math.PI * 2;
        const slot = new THREE.Vector3(Math.sin(a) * R, 0, Math.cos(a) * R);
        const from = new THREE.Vector3(
          Math.sin(a) * R * 2.8,
          (i % 2 ? 1 : -1) * R * 0.9,
          Math.cos(a) * R * 2.8
        );
        mesh.rotation.y = a;
        ring.add(mesh);
        return { mesh, slot, from, isGlass };
      });

      const STEP = 0.11;
      const FLY = 0.95;
      const tListed = 0.35 + N * STEP + FLY;
      const tHold = tListed + 1.05;
      const tThrough = tHold + 1.55;
      const tWelcome = tThrough - 0.35;
      const tEnd = tThrough + 2.0;
      const start = performance.now();
      let px = 0;
      let py = 0;
      let welcomeShown = false;

      function tick(now) {
        if (!introRunning) return;
        const t = (now - start) / 1000;

        cards.forEach((c, i) => {
          const p = easeOut(clamp01((t - 0.35 - i * STEP) / FLY));
          c.mesh.position.lerpVectors(c.from, c.slot, p);
          c.mesh.material.opacity = p;
          if (p >= 1 && c.mesh.material.transparent && !c.isGlass) {
            c.mesh.material.transparent = false;
            c.mesh.material.needsUpdate = true;
          }
        });

        const through = easeInOut(clamp01((t - tHold) / (tThrough - tHold)));
        const pointerX = (mouseX / Math.max(1, window.innerWidth)) * 2 - 1;
        const pointerY = (mouseY / Math.max(1, window.innerHeight)) * 2 - 1;
        px += (pointerX - px) * 0.06;
        py += (pointerY - py) * 0.06;

        ring.rotation.y = t * 0.32 + through * 2.2 + px * 0.9 * (1 - through);
        ring.rotation.x = py * 0.22 * (1 - through);
        camera.position.set(0, R * 0.5 * (1 - through), camZ * (1 - through) + 0.01);
        camera.lookAt(0, -R * 0.14 * (1 - through), 0);

        if (!welcomeShown && t >= tWelcome) {
          welcomeShown = true;
          introWelcome?.classList.add("is-visible");
        }

        if (introBarFill) introBarFill.style.transform = `scaleX(${clamp01(t / tEnd)})`;
        introRenderer.render(scene, camera);

        if (t >= tEnd) {
          finishIntro();
          return;
        }
        introRaf = requestAnimationFrame(tick);
      }

      introRaf = requestAnimationFrame(tick);
    } else {
      // Lightweight 2D-canvas 3D-ring fallback if Three.js CDN is unavailable
      const ctx = canvas.getContext("2d");
      const textures = Array.from({ length: N }, (_, i) => makeCardCanvasTexture(i, i % 3 === 1));
      const start = performance.now();
      const tHold = 2.9;
      const tThrough = 4.4;
      const tWelcome = tThrough - 0.35;
      const tEnd = tThrough + 2.0;
      let welcomeShown = false;

      function tickFallback(now) {
        if (!introRunning || !ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const t = (now - start) / 1000;
        const through = easeInOut(clamp01((t - tHold) / (tThrough - tHold)));
        const ringR = Math.min(w, h) * 0.36 * (1 + through * 1.4);
        const rotY = t * 0.45 + through * 2.1;

        const sorted = [];
        for (let i = 0; i < N; i++) {
          const p = easeOut(clamp01((t - 0.2 - i * 0.1) / 0.85));
          const a = (i / N) * Math.PI * 2 + rotY;
          const r = ringR * (2.6 - 1.6 * p);
          const x = Math.sin(a) * r;
          const z = Math.cos(a) * r;
          const y = (i % 2 ? 1 : -1) * h * 0.22 * (1 - p);
          sorted.push({ i, x, y, z, p });
        }
        sorted.sort((a, b) => a.z - b.z);

        sorted.forEach((item) => {
          const scale = 420 / Math.max(80, 560 - item.z);
          const cw = 135 * scale;
          const ch = 90 * scale;
          const sx = w * 0.5 + item.x * scale - cw * 0.5;
          const sy = h * 0.5 + item.y * scale - ch * 0.5;
          ctx.globalAlpha = item.p * (1 - through) * Math.max(0.2, Math.min(1, (item.z + ringR) / (2 * ringR)));
          ctx.drawImage(textures[item.i], sx, sy, cw, ch);
        });
        ctx.globalAlpha = 1;

        if (!welcomeShown && t >= tWelcome) {
          welcomeShown = true;
          introWelcome?.classList.add("is-visible");
        }

        if (introBarFill) introBarFill.style.transform = `scaleX(${clamp01(t / tEnd)})`;
        if (t >= tThrough) {
          // keep rendering dark frame until tEnd
        }
        if (t >= tEnd) {
          finishIntro();
          return;
        }
        introRaf = requestAnimationFrame(tickFallback);
      }

      introRaf = requestAnimationFrame(tickFallback);
    }
  }

  function replayEntrance() {
    window.scrollTo({ top: 0, behavior: "instant" });
    startRingIntro();
  }

  introSkipBtn?.addEventListener("click", finishIntro);
  replayIntroBtn?.addEventListener("click", replayEntrance);
  heroReplayBtn?.addEventListener("click", replayEntrance);

  startRingIntro();

  // Tactile glass click ripple (AudreyChou style)
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (reducedMotion) return;
      const dot = document.createElement("span");
      dot.className = "click-ripple";
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 660);
    },
    { passive: true }
  );

  // ==================== CUSTOM 3D HOVER CURSOR ====================
  const hoverCursor = document.getElementById("hoverCursor");
  const cursorChip = document.getElementById("cursorChip");

  window.addEventListener(
    "pointermove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      hoverCursor?.classList.add("visible");

      const target = e.target.closest?.("[data-cursor]");
      if (target && hoverCursor && cursorChip) {
        cursorChip.textContent = target.getAttribute("data-cursor") || "VIEW";
        hoverCursor.classList.add("active");
      } else {
        hoverCursor?.classList.remove("active");
      }
    },
    { passive: true }
  );

  if (hoverCursor && !reducedMotion) {
    function tickCursor() {
      curX += (mouseX - curX) * 0.22;
      curY += (mouseY - curY) * 0.22;
      hoverCursor.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
      requestAnimationFrame(tickCursor);
    }
    requestAnimationFrame(tickCursor);
  }

  // ==================== 3D PARTICLE TERRAIN CANVASES (HERO + FOOTER) ====================
  function createParticleField(canvasId, opts) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const nodes = [];
    const cols = opts.cols;
    const rows = opts.rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        nodes.push({
          gx: (c - cols / 2) * opts.spacing,
          gz: r * opts.spacing + 80,
          phase: c * 0.45 + r * 0.55
        });
      }
    }

    const sparks = Array.from({ length: opts.withTorus ? 34 : 20 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      speed: 0.0008 + (i % 5) * 0.00035,
      size: 1.2 + (i % 3) * 0.9,
      drift: (i % 7) - 3
    }));

    function syncSize() {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(w * dpr));
      const targetH = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    }
    syncSize();
    window.addEventListener("resize", syncSize);

    let t = 0;
    function draw() {
      const { w, h } = syncSize();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      const mx = (mouseX / Math.max(1, window.innerWidth) - 0.5) * 0.35;
      const my = (mouseY / Math.max(1, window.innerHeight) - 0.5) * 0.22;

      const proj = new Array(nodes.length);
      for (let idx = 0; idx < nodes.length; idx++) {
        const n = nodes[idx];
        const waveY =
          Math.sin(n.phase + t * 1.3) * opts.amp +
          Math.cos(n.phase * 0.7 - t * 0.9) * (opts.amp * 0.45);
        const rx = n.gx * Math.cos(mx) - n.gz * Math.sin(mx);
        const rz = n.gx * Math.sin(mx) + n.gz * Math.cos(mx);
        const ry = opts.yOffset + waveY + my * 90;

        const fov = 420;
        const depth = Math.max(60, rz);
        const scale = fov / depth;
        proj[idx] = {
          sx: w * 0.5 + rx * scale,
          sy: h * 0.55 + ry * scale,
          depth,
          scale,
          waveY
        };
      }

      // Connect 3D wireframe terrain mesh lines
      ctx.lineWidth = 0.85;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const a = proj[i];
          if (a.sx < -40 || a.sx > w + 40) continue;

          if (c + 1 < cols) {
            const b = proj[i + 1];
            ctx.globalAlpha = Math.min(0.32, Math.max(0.04, (1 - a.depth / 1100) * 0.26));
            ctx.strokeStyle = activeWorld.primary;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
          if (r + 1 < rows) {
            const d = proj[i + cols];
            ctx.globalAlpha = Math.min(0.28, Math.max(0.04, (1 - a.depth / 1100) * 0.22));
            ctx.strokeStyle = activeWorld.secondary;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(d.sx, d.sy);
            ctx.stroke();
          }

          const pAlpha = Math.min(0.85, Math.max(0.08, (1 - a.depth / 1100) * 0.78));
          ctx.globalAlpha = pAlpha;
          ctx.fillStyle = a.waveY > 0 ? activeWorld.primary : activeWorld.secondary;
          ctx.beginPath();
          ctx.arc(a.sx, a.sy, Math.max(1.1, a.scale * 2.3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Volumetric 3D Torus Sculpture in Hero canvas
      if (opts.withTorus) {
        const torusPts = 140;
        const R = 108;
        const r = 34;
        const tx = w * 0.5;
        const ty = h * 0.34;
        const rotA = t * 0.55 + mx * 1.6;
        const rotB = t * 0.38 + my * 1.6;
        const cosA = Math.cos(rotA);
        const sinA = Math.sin(rotA);
        const cosB = Math.cos(rotB);
        const sinB = Math.sin(rotB);

        const tProj = [];
        for (let i = 0; i < torusPts; i++) {
          const u = (i / torusPts) * Math.PI * 2 * 3;
          const v = (i / torusPts) * Math.PI * 2 * 2;
          const x = (R + r * Math.cos(u)) * Math.cos(v);
          const y = (R + r * Math.cos(u)) * Math.sin(v);
          const z = r * Math.sin(u);

          const x1 = x * cosA - z * sinA;
          const z1 = x * sinA + z * cosA;
          const y2 = y * cosB - z1 * sinB;
          const z2 = y * sinB + z1 * cosB;

          const s = 460 / (460 - z2);
          tProj.push({ sx: tx + x1 * s, sy: ty + y2 * s, z: z2, s });
        }

        ctx.lineWidth = 1;
        for (let i = 0; i < tProj.length - 1; i++) {
          const p1 = tProj[i];
          const p2 = tProj[i + 1];
          ctx.globalAlpha = Math.max(0.05, Math.min(0.28, (p1.z + 60) / 300));
          ctx.strokeStyle = i % 2 === 0 ? activeWorld.primary : activeWorld.secondary;
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      // Rising ambient sparks across the 3D field
      sparks.forEach((sp, i) => {
        sp.y -= sp.speed;
        if (sp.y < -0.05) sp.y = 1.05;
        const px = sp.x * w + Math.sin(t * 0.9 + i) * 14 + mx * 40;
        const py = sp.y * h;
        ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t + i));
        ctx.fillStyle = i % 3 === 0 ? activeWorld.star : activeWorld.primary;
        ctx.beginPath();
        ctx.arc(px, py, sp.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      t += 0.025;
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  createParticleField("hero3dCanvas", { cols: 22, rows: 14, spacing: 56, amp: 24, yOffset: 110, withTorus: false });
  createParticleField("footer3dCanvas", { cols: 20, rows: 12, spacing: 58, amp: 28, yOffset: 80, withTorus: false });

  // ==================== DKTON.AT TALL KINETIC 3D CAPSULE STAGE ====================
  const capsuleStage = document.getElementById("capsuleStage");
  const heroTitle = document.getElementById("heroTitle");
  const pulseSlots = Array.from(document.querySelectorAll(".pulse-slot"));
  const pulseFills = pulseSlots.map((slot) => slot.querySelector(".pulse-fill"));
  const pulseDepths = pulseSlots.map((slot) => slot.querySelector(".pulse-depth"));
  const readout = document.getElementById("capsuleReadout");
  const detailCode = document.getElementById("detailCode");
  const detailText = document.getElementById("detailText");

  const capsuleDetails = [
    {
      code: "SEO",
      text: "On-Page, Off-Page, Technical & Local SEO, keyword research, website audits, meta optimization, DA/PA/Spam Score & guest post outreach."
    },
    {
      code: "GA4",
      text: "Google Search Console (GSC) & Google Analytics 4 (GA4) monitoring for search queries, indexing health, traffic, and user behavior."
    },
    {
      code: "DATA",
      text: "Python for Data Science certified (Dec 2024), automated CSV/Excel pipelines, decision-tree behavioral analysis, and C programming."
    },
    {
      code: "SQL",
      text: "Advanced SQL (Jul 2025) & DBMS (Jul 2024) certified, relational querying in MySQL, and structured database design."
    },
    {
      code: "BI",
      text: "Interactive Power BI dashboards and Microsoft Excel reporting transforming raw behavioral datasets into clear visual insights."
    },
    {
      code: "ADS",
      text: "Meta Ads (Facebook & Instagram) campaign support, competitor analysis, AI-powered marketing workflows, and basic CRM tracking."
    },
    {
      code: "WEB",
      text: "HTML5, CSS3, JavaScript, Firebase Auth (User/Admin), Realtime DB, Cloud Storage, Oracle Cloud Infrastructure, Git & GitHub."
    }
  ];

  let activeCapsule = -1;
  let boostEnergy = new Array(pulseSlots.length).fill(0);

  pulseSlots.forEach((slot, idx) => {
    const trigger = () => {
      activeCapsule = idx;
      boostEnergy[idx] = 0.55;
      if (idx > 0) boostEnergy[idx - 1] = Math.max(boostEnergy[idx - 1], 0.25);
      if (idx < boostEnergy.length - 1) boostEnergy[idx + 1] = Math.max(boostEnergy[idx + 1], 0.25);

      pulseSlots.forEach((s, i) => s.classList.toggle("active", i === idx));
      if (readout && slot.dataset.label) {
        readout.textContent = `[ ACTIVE SPECTRUM: ${slot.dataset.label} ]`;
      }
      if (detailCode && detailText && capsuleDetails[idx]) {
        detailCode.textContent = capsuleDetails[idx].code;
        detailText.textContent = capsuleDetails[idx].text;
      }
      playTone(Number(slot.dataset.note || 330), 0.1, 0.035);
    };

    slot.addEventListener("mouseenter", trigger);
    slot.addEventListener("focus", trigger);
    slot.addEventListener("click", trigger);
  });

  if (capsuleStage && !reducedMotion) {
    let phase = 0;
    const baseHeights = [0.46, 0.84, 0.94, 0.86, 0.68, 0.52, 0.34];

    function animateCapsules() {
      const nx = (mouseX / Math.max(1, window.innerWidth) - 0.5) * 14;
      const ny = (mouseY / Math.max(1, window.innerHeight) - 0.5) * -14;
      capsuleStage.style.transform = `perspective(1100px) rotateX(${ny.toFixed(2)}deg) rotateY(${nx.toFixed(2)}deg)`;
      if (heroTitle) {
        heroTitle.style.transform = `perspective(1200px) rotateX(${(ny * 0.45).toFixed(2)}deg) rotateY(${(nx * 0.45).toFixed(2)}deg)`;
      }

      pulseFills.forEach((fill, idx) => {
        if (!fill) return;
        boostEnergy[idx] *= 0.93;
        const wave = Math.sin(phase * 1.9 + idx * 0.85) * 0.16;
        const scaleY = Math.min(1.06, Math.max(0.24, baseHeights[idx] + wave + boostEnergy[idx]));
        const z = idx === activeCapsule ? 36 : Math.sin(phase + idx) * 8;
        const ry = idx === activeCapsule ? 14 : Math.cos(phase + idx * 0.6) * 8;
        fill.style.transform = `translate3d(0, 0, ${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scaleY(${scaleY.toFixed(3)})`;
        const depth = pulseDepths[idx];
        if (depth) {
          depth.style.transform = `translate3d(0, 12px, ${(z - 38).toFixed(1)}px) scaleY(${scaleY.toFixed(3)})`;
        }
      });

      phase += 0.03;
      requestAnimationFrame(animateCapsules);
    }
    requestAnimationFrame(animateCapsules);
  }

  // ==================== INTERACTIVE 3D ORBITING CAROUSEL ====================
  const orbitRing = document.getElementById("orbitRing");
  const orbitViewport = document.getElementById("orbitViewport");
  const orbitCards = Array.from(document.querySelectorAll(".orbit-card"));
  const orbitPrev = document.getElementById("orbitPrev");
  const orbitNext = document.getElementById("orbitNext");
  const orbitAutoBtn = document.getElementById("orbitAuto");

  if (orbitRing && orbitCards.length) {
    let currentDeg = 0;
    let autoSpin = !reducedMotion;
    let orbitPaused = false;
    const stepDeg = 360 / orbitCards.length;

    function getRadius() {
      return window.innerWidth < 720 ? 190 : 270;
    }

    function layoutOrbit() {
      const r = getRadius();
      orbitCards.forEach((card, i) => {
        const angle = i * stepDeg;
        card.style.transform = `rotateY(${angle}deg) translateZ(${r}px)`;
      });
    }

    function updateOrbitFront() {
      orbitRing.style.transform = `translateZ(-${getRadius()}px) rotateY(${currentDeg}deg)`;
      const norm = (((-currentDeg / stepDeg) % orbitCards.length) + orbitCards.length) % orbitCards.length;
      const frontIdx = Math.round(norm) % orbitCards.length;
      orbitCards.forEach((c, idx) => {
        const isFront = idx === frontIdx;
        c.classList.toggle("is-front", isFront);
        c.style.opacity = isFront ? "1" : "0.52";
      });
    }

    layoutOrbit();
    updateOrbitFront();
    window.addEventListener("resize", () => {
      layoutOrbit();
      updateOrbitFront();
    });

    orbitAutoBtn?.addEventListener("click", () => {
      autoSpin = !autoSpin;
      orbitAutoBtn.setAttribute("aria-pressed", String(autoSpin));
      orbitAutoBtn.textContent = autoSpin ? "AUTO-SPIN: ON" : "AUTO-SPIN: OFF";
      playTone(360, 0.06);
    });

    setInterval(() => {
      if (autoSpin && !orbitPaused) {
        currentDeg -= stepDeg;
        updateOrbitFront();
      }
    }, 2800);

    orbitViewport?.addEventListener("mouseenter", () => {
      orbitPaused = true;
    });
    orbitViewport?.addEventListener("mouseleave", () => {
      orbitPaused = false;
    });

    orbitPrev?.addEventListener("click", () => {
      currentDeg += stepDeg;
      updateOrbitFront();
      playTone(330, 0.07);
    });
    orbitNext?.addEventListener("click", () => {
      currentDeg -= stepDeg;
      updateOrbitFront();
      playTone(392, 0.07);
    });

    orbitCards.forEach((card, idx) => {
      card.addEventListener("click", () => {
        const target = -idx * stepDeg;
        const turns = Math.round((currentDeg - target) / 360) * 360;
        currentDeg = target + turns;
        updateOrbitFront();
        playTone(440, 0.07);
      });
    });

    let dragging = false;
    let startX = 0;
    let startDeg = 0;

    orbitViewport?.addEventListener("pointerdown", (e) => {
      dragging = true;
      orbitPaused = true;
      startX = e.clientX;
      startDeg = currentDeg;
      orbitRing.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      currentDeg = startDeg + dx * 0.35;
      updateOrbitFront();
    });

    window.addEventListener("pointerup", () => {
      if (!dragging) return;
      dragging = false;
      orbitPaused = false;
      orbitRing.classList.remove("is-dragging");
      currentDeg = Math.round(currentDeg / stepDeg) * stepDeg;
      updateOrbitFront();
    });
  }

  // ==================== TARGET ROLE-FIT SWITCHER ====================
  const roleData = {
    seo: {
      kicker: "[ TARGET FIT: DIGITAL MARKETING & SEO ]",
      title: "Search Strategy Backed by Technical Telemetry",
      summary:
        "Hands-on internship experience at Madhura Technologies executing On-Page, Off-Page, Technical, and Local SEO alongside GSC, GA4, Meta Ads, AI workflows, and CRM tracking.",
      chips: ["On-Page & Meta SEO", "DA / PA / Spam Score", "GSC & GA4", "Meta Ads & CRM"]
    },
    data: {
      kicker: "[ TARGET FIT: DATA ANALYTICS & BI ]",
      title: "Querying, Visualization & Decision-Tree Insights",
      summary:
        "Certified in Advanced SQL, Python for Data Science, and DBMS. Skilled at automating CSV/Excel datasets and building interactive Power BI dashboards that explain user behavior.",
      chips: ["Python & Advanced SQL", "Power BI & Excel", "CSV/Excel Pipelines", "Decision-Tree Scoring"]
    },
    web: {
      kicker: "[ TARGET FIT: WEB & CLOUD SYSTEMS ]",
      title: "Full-Stack Interfaces Connected to Real-Time Cloud",
      summary:
        "B.Sc. (IT) graduate (76.6%) and Oracle Cloud Infrastructure certified builder experienced in HTML5, CSS3, JavaScript, MySQL, Git/GitHub, and role-based Firebase apps.",
      chips: ["HTML5 / CSS3 / JS", "Firebase Auth & RTDB", "MySQL & SDLC", "Oracle Cloud & Git"]
    }
  };

  const rolePills = Array.from(document.querySelectorAll(".role-pill"));
  const roleKicker = document.getElementById("roleKicker");
  const roleTitle = document.getElementById("roleTitle");
  const roleSummary = document.getElementById("roleSummary");
  const roleChips = document.getElementById("roleChips");

  rolePills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const key = pill.dataset.role || "seo";
      const info = roleData[key];
      if (!info) return;
      rolePills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("active", active);
        p.setAttribute("aria-selected", String(active));
      });
      if (roleKicker) roleKicker.textContent = info.kicker;
      if (roleTitle) roleTitle.textContent = info.title;
      if (roleSummary) roleSummary.textContent = info.summary;
      if (roleChips) {
        roleChips.innerHTML = info.chips.map((c) => `<span>${c}</span>`).join("");
      }
      playTone(415, 0.06);
    });
  });

  // ==================== RECRUITER QUICK-OUTREACH COMPOSER ====================
  const outRole = document.getElementById("outRole");
  const outCompany = document.getElementById("outCompany");
  const outMailLink = document.getElementById("outMailLink");
  const outCopyBtn = document.getElementById("outCopyBtn");

  function buildOutreachMessage() {
    const role = outRole?.value || "Digital Marketing / SEO Executive";
    const sender = outCompany?.value.trim();
    const intro = sender ? `Hi Muthukumar,\n\nI'm ${sender}, reaching out` : `Hi Muthukumar,\n\nReaching out`;
    const body = `${intro} regarding an opportunity for a ${role} role. I reviewed your portfolio and would love to connect about your availability.\n\nBest regards,`;
    const subject = `Opportunity: ${role} — Muthukumar M`;
    return { subject, body };
  }

  function refreshOutreachLink() {
    if (!outMailLink) return;
    const { subject, body } = buildOutreachMessage();
    outMailLink.href = `mailto:mmuthukumar1005@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  outRole?.addEventListener("change", refreshOutreachLink);
  outCompany?.addEventListener("input", refreshOutreachLink);
  refreshOutreachLink();

  outCopyBtn?.addEventListener("click", async () => {
    const { subject, body } = buildOutreachMessage();
    const fullText = `Subject: ${subject}\n\n${body}`;
    const orig = outCopyBtn.textContent;
    try {
      await navigator.clipboard.writeText(fullText);
      outCopyBtn.textContent = "COPIED DRAFT";
      playTone(523.3, 0.08);
    } catch {
      outCopyBtn.textContent = "COPY FAILED";
    }
    setTimeout(() => {
      outCopyBtn.textContent = orig;
    }, 1700);
  });

  // ==================== 3D TILT CARDS WITH SPECULAR GLARE ====================
  const tiltCards = Array.from(document.querySelectorAll("[data-tilt]"));
  if (!reducedMotion) {
    tiltCards.forEach((card) => {
      const glare = card.querySelector(".card-glare");
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / Math.max(1, rect.width);
        const py = (e.clientY - rect.top) / Math.max(1, rect.height);
        const rotY = (px - 0.5) * 12;
        const rotX = (0.5 - py) * 12;
        card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -3px, 12px)`;
        if (glare) {
          glare.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255, 184, 0, 0.22), transparent 62%)`;
        }
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  // ==================== SCROLL-DRIVEN 3D REVEAL, NAV INDICATOR & METER ====================
  const meterBars = Array.from(document.querySelectorAll(".meter-bar"));
  const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
  const navIndicator = document.getElementById("navIndicator");
  const navLinksUl = document.getElementById("navLinks");

  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href")?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  function moveNavIndicator(activeLink) {
    if (!navIndicator || !navLinksUl || !activeLink) return;
    const ulRect = navLinksUl.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    const left = navLinksUl.scrollLeft + (linkRect.left - ulRect.left);
    navIndicator.style.width = `${linkRect.width}px`;
    navIndicator.style.transform = `translateX(${left}px)`;
  }

  let meterPhase = 0;
  function updateScroll() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const litCount = Math.max(1, Math.ceil(ratio * meterBars.length));

    meterBars.forEach((bar, idx) => {
      bar.classList.toggle("lit", idx < litCount);
      const pulse = idx < litCount ? 0.45 + Math.abs(Math.sin(meterPhase + idx)) * 0.55 : 0.25;
      bar.style.transform = `scaleY(${pulse.toFixed(2)})`;
    });

    const scrollMid = window.scrollY + window.innerHeight * 0.35;
    let currentId = sections[0]?.id || "hero";
    for (const sec of sections) {
      if (sec.offsetTop <= scrollMid) currentId = sec.id;
    }

    navLinks.forEach((link) => {
      const isCurrent = link.dataset.section === currentId;
      link.classList.toggle("active", isCurrent);
      if (isCurrent) moveNavIndicator(link);
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      meterPhase += 0.35;
      updateScroll();
    },
    { passive: true }
  );
  window.addEventListener("resize", updateScroll);
  updateScroll();

  // Intersection Observer for 3D section reveals
  const revealEls = Array.from(document.querySelectorAll(".reveal-3d"));
  if ("IntersectionObserver" in window && !reducedMotion) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in-view"));
  }

  // ==================== SKILLS FILTER ====================
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const skillCards = Array.from(document.querySelectorAll(".skill-card"));

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter || "all";
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      skillCards.forEach((card) => {
        const show = target === "all" || card.dataset.cat === target;
        card.classList.toggle("hidden", !show);
      });
      playTone(392, 0.06);
    });
  });

  // ==================== 3D DSMBA DIGITAL ADDICTION INDEX SIMULATOR ====================
  const inHours = document.getElementById("inHours");
  const inSessions = document.getElementById("inSessions");
  const inPosts = document.getElementById("inPosts");
  const inImpact = document.getElementById("inImpact");

  const valHours = document.getElementById("valHours");
  const valSessions = document.getElementById("valSessions");
  const valPosts = document.getElementById("valPosts");
  const valImpact = document.getElementById("valImpact");

  const daiScore = document.getElementById("daiScore");
  const daiTier = document.getElementById("daiTier");
  const daiText = document.getElementById("daiText");
  const ringProg = document.getElementById("ringProg");
  const CIRCUMFERENCE = 2 * Math.PI * 56;

  function updateSimulator() {
    if (!inHours || !inSessions || !inPosts || !inImpact) return;
    const h = parseFloat(inHours.value);
    const s = parseInt(inSessions.value, 10);
    const p = parseInt(inPosts.value, 10);
    const i = parseInt(inImpact.value, 10);

    if (valHours) valHours.textContent = h.toFixed(1);
    if (valSessions) valSessions.textContent = String(s);
    if (valPosts) valPosts.textContent = String(p);
    if (valImpact) valImpact.textContent = String(i);

    const score = Math.min(
      100,
      Math.round((h / 12) * 35 + (s / 60) * 25 + (p / 50) * 15 + (i / 10) * 25)
    );

    if (daiScore) daiScore.textContent = String(score);
    if (ringProg) {
      ringProg.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - score / 100));
    }

    if (score < 35) {
      if (daiTier) daiTier.textContent = "LOW / HEALTHY";
      if (ringProg) ringProg.style.stroke = "#ffb800";
      if (daiText) {
        daiText.textContent =
          "Intentional usage pattern with minimal distraction. Maintain current session boundaries.";
      }
    } else if (score < 68) {
      if (daiTier) daiTier.textContent = "MODERATE USAGE";
      if (ringProg) ringProg.style.stroke = "#fe8300";
      if (daiText) {
        daiText.textContent =
          "Balanced session cadence with moderate productivity impact. Batching checks could lower session fragmentation.";
      }
    } else {
      if (daiTier) daiTier.textContent = "HIGH INTENSITY";
      if (ringProg) ringProg.style.stroke = "#ff4c24";
      if (daiText) {
        daiText.textContent =
          "Elevated screen duration and frequent check-ins detected. Decision-tree flag suggests scheduled focus windows.";
      }
    }
  }

  [inHours, inSessions, inPosts, inImpact].forEach((input) => {
    input?.addEventListener("input", updateSimulator);
  });
  updateSimulator();

  // ==================== FAQ ACCORDION ====================
  const faqBtns = Array.from(document.querySelectorAll(".faq-q"));
  faqBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      faqBtns.forEach((other) => {
        other.setAttribute("aria-expanded", "false");
        const panel = other.nextElementSibling;
        if (panel) panel.style.maxHeight = null;
      });
      if (!expanded) {
        btn.setAttribute("aria-expanded", "true");
        const panel = btn.nextElementSibling;
        if (panel) panel.style.maxHeight = panel.scrollHeight + "px";
      }
      playTone(329.6, 0.06);
    });
  });

  // ==================== COPY BUTTONS ====================
  const copyBtns = Array.from(document.querySelectorAll(".copy-btn"));
  copyBtns.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "COPIED";
        playTone(523.3, 0.08);
      } catch {
        btn.textContent = "PRESS CTRL+C";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 1600);
    });
  });

  // ==================== RESUME MODAL + PRINT ====================
  const modal = document.getElementById("resumeModal");
  const openBtn = document.getElementById("openResumeBtn");
  const printFooterBtn = document.getElementById("printResumeBtn");
  const closeBtn = document.getElementById("closeResumeBtn");
  const modalPrintBtn = document.getElementById("modalPrintBtn");

  function openModal() {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn?.focus();
    playTone(440, 0.08);
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    openBtn?.focus();
  }

  openBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  modalPrintBtn?.addEventListener("click", () => window.print());
  printFooterBtn?.addEventListener("click", () => {
    openModal();
    setTimeout(() => window.print(), 180);
  });
})();
