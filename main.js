(() => {
  const canvas = document.getElementById("scene-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const titleEl = document.getElementById("scene-title");
  const subtitleEl = document.getElementById("scene-subtitle");
  const hintEl = document.getElementById("scene-hint");
  const debugPanelEl = document.getElementById("debug-panel");
  const separationInput = document.getElementById("separation-input");
  const alignmentInput = document.getElementById("alignment-input");
  const cohesionInput = document.getElementById("cohesion-input");
  const separationValue = document.getElementById("separation-value");
  const alignmentValue = document.getElementById("alignment-value");
  const cohesionValue = document.getElementById("cohesion-value");
  if (!debugPanelEl || !separationInput || !alignmentInput || !cohesionInput || !separationValue || !alignmentValue || !cohesionValue) {
    throw new Error("Debug control elements are missing from the DOM.");
  }

  const theme = {
    background: "#000000",
    particle: "#ffffff",
    text: "#ffffff",
    subtitle: "rgba(255, 255, 255, 0.72)",
    particleRadius: 1.45,
  };

  const scenes = [
    {
      id: "INTRO",
      title: "Hi Emily",
      subtitle: "Click to begin a journey through ten thousand days.",
      count: 0,
    },
    {
      id: "ONE_DAY",
      title: "1 Day",
      subtitle: "A single particle moving through time.",
      count: 1,
    },
    {
      id: "TEN_DAYS",
      title: "10 Days",
      subtitle: "A small flock starts to form.",
      count: 10,
    },
    {
      id: "MONTH",
      title: "About 1 Month",
      subtitle: "Thirty days in motion.",
      count: 30,
    },
    {
      id: "YEAR",
      title: "1 Year",
      subtitle: "Three hundred sixty-five moments.",
      count: 365,
    },
    {
      id: "TEN_K",
      title: "10,000 Days",
      subtitle: "A whole universe of days, all at once.",
      count: 10000,
    },
    {
      id: "FORMATION",
      title: "Happy 10K Emily",
      subtitle: "Every day, gathered into one message.",
      count: 10000,
    },
    {
      id: "OUTRO",
      title: "Happy 10K Emily",
      subtitle: "Click to replay.",
      count: 10000,
    },
  ];

  const sceneBehavior = {
    INTRO: { separation: 0.07, alignment: 0.03, cohesion: 0.016, speed: 1.15, neighborRadius: 48, maxNeighbors: 8 },
    ONE_DAY: { separation: 0.07, alignment: 0.03, cohesion: 0.016, speed: 1.25, neighborRadius: 48, maxNeighbors: 8 },
    TEN_DAYS: { separation: 0.085, alignment: 0.04, cohesion: 0.02, speed: 1.35, neighborRadius: 50, maxNeighbors: 12 },
    MONTH: { separation: 0.11, alignment: 0.05, cohesion: 0.028, speed: 1.45, neighborRadius: 50, maxNeighbors: 14 },
    YEAR: { separation: 0.13, alignment: 0.058, cohesion: 0.034, speed: 1.56, neighborRadius: 52, maxNeighbors: 16 },
    TEN_K: { separation: 0.16, alignment: 0.065, cohesion: 0.038, speed: 1.85, neighborRadius: 40, maxNeighbors: 11 },
    FORMATION: { separation: 0.04, alignment: 0.018, cohesion: 0.01, speed: 1.9, neighborRadius: 38, maxNeighbors: 8 },
    OUTRO: { separation: 0.008, alignment: 0.005, cohesion: 0.0, speed: 1.2, neighborRadius: 36, maxNeighbors: 6 },
  };

  const state = {
    width: 0,
    height: 0,
    dpr: Math.max(1, Math.min(2, window.devicePixelRatio || 1)),
    sceneIndex: 0,
    sceneClock: 0,
    boids: [],
    pointer: {
      x: -9999,
      y: -9999,
      active: false,
      lastMove: 0,
    },
    formationProgress: 0,
    formationTargets: [],
    formationTargetCache: new Map(),
    heavyFrameToggle: false,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };

  function isHeavyScene(sceneId) {
    return sceneId === "TEN_K" || sceneId === "FORMATION" || sceneId === "OUTRO";
  }

  function currentBehavior() {
    const scene = scenes[state.sceneIndex];
    return sceneBehavior[scene.id];
  }

  function formatDebugValue(value) {
    return value.toFixed(3);
  }

  function syncDebugControlsFromScene() {
    const behavior = currentBehavior();
    separationInput.value = String(behavior.separation);
    alignmentInput.value = String(behavior.alignment);
    cohesionInput.value = String(behavior.cohesion);
    separationValue.textContent = formatDebugValue(behavior.separation);
    alignmentValue.textContent = formatDebugValue(behavior.alignment);
    cohesionValue.textContent = formatDebugValue(behavior.cohesion);
  }

  function updateBehaviorFromDebugControl(controlKey, rawValue) {
    const behavior = currentBehavior();
    const parsed = Number.parseFloat(rawValue);
    if (!Number.isFinite(parsed)) return;
    behavior[controlKey] = parsed;
    if (controlKey === "separation") separationValue.textContent = formatDebugValue(parsed);
    if (controlKey === "alignment") alignmentValue.textContent = formatDebugValue(parsed);
    if (controlKey === "cohesion") cohesionValue.textContent = formatDebugValue(parsed);
  }

  function seedUnit(index) {
    const x = Math.sin(index * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function newBoid(index) {
    const x = seedUnit(index + 13) * state.width;
    const y = seedUnit(index + 77) * state.height;
    const angle = seedUnit(index + 171) * Math.PI * 2;
    const speed = 1 + seedUnit(index + 221);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    };
  }

  function resizeCanvas() {
    state.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    state.formationTargetCache.clear();
    refreshFormationTargets();
  }

  function setParticleCount(targetCount) {
    const current = state.boids.length;
    if (current === targetCount) return;
    if (targetCount < current) {
      state.boids.length = targetCount;
      return;
    }
    for (let i = current; i < targetCount; i += 1) {
      state.boids.push(newBoid(i));
    }
  }

  function applyScene(index) {
    state.sceneIndex = index;
    state.sceneClock = 0;
    state.heavyFrameToggle = false;
    const scene = scenes[state.sceneIndex];
    setParticleCount(scene.count);
    if (scene.id === "FORMATION" || scene.id === "OUTRO") {
      state.formationProgress = scene.id === "OUTRO" ? 1 : 0;
      refreshFormationTargets();
    } else {
      state.formationTargets = [];
      state.formationProgress = 0;
    }
    const isFinalMessageScene = scene.id === "FORMATION" || scene.id === "OUTRO";
    titleEl.textContent = isFinalMessageScene ? "" : scene.title;
    subtitleEl.textContent = isFinalMessageScene ? "" : scene.subtitle;
    hintEl.textContent = scene.id === "OUTRO" ? "Click to restart" : scene.id === "FORMATION" ? "" : "Click to continue";
    syncDebugControlsFromScene();
  }

  function nextScene() {
    const current = scenes[state.sceneIndex];
    if (current.id === "OUTRO") {
      applyScene(0);
      return;
    }
    applyScene(Math.min(state.sceneIndex + 1, scenes.length - 1));
  }

  function buildGrid(boids, cellSize) {
    const grid = new Map();
    for (let i = 0; i < boids.length; i += 1) {
      const b = boids[i];
      const cx = Math.floor(b.x / cellSize);
      const cy = Math.floor(b.y / cellSize);
      const key = `${cx},${cy}`;
      const bucket = grid.get(key);
      if (bucket) bucket.push(i);
      else grid.set(key, [i]);
    }
    return grid;
  }

  function refreshFormationTargets() {
    const needsFormation = scenes[state.sceneIndex]?.id === "FORMATION" || scenes[state.sceneIndex]?.id === "OUTRO";
    if (!needsFormation || state.boids.length === 0 || state.width === 0 || state.height === 0) return;
    const cacheKey = `text:Emily|${state.boids.length}|${Math.floor(state.width)}x${Math.floor(state.height)}`;
    const cached = state.formationTargetCache.get(cacheKey);
    if (cached) {
      state.formationTargets = cached;
      return;
    }
    const targets = generateWordTargets("Emily", state.boids.length);
    state.formationTargetCache.set(cacheKey, targets);
    state.formationTargets = targets;
  }

  function generateWordTargets(text, targetCount) {
    const sample = document.createElement("canvas");
    sample.width = Math.max(500, Math.floor(state.width * 0.92));
    sample.height = Math.max(260, Math.floor(state.height * 0.42));
    const sctx = sample.getContext("2d");
    sctx.clearRect(0, 0, sample.width, sample.height);
    const fontSize = Math.max(76, Math.floor(Math.min(sample.width / 4.4, sample.height * 0.72)));
    sctx.fillStyle = "#fff";
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.font = `700 ${fontSize}px Inter, Segoe UI, Arial, sans-serif`;
    sctx.fillText(text, sample.width / 2, sample.height / 2);

    let points = [];
    for (let step = 4; step >= 1 && points.length < targetCount; step -= 1) {
      points = [];
      const image = sctx.getImageData(0, 0, sample.width, sample.height).data;
      for (let y = 0; y < sample.height; y += step) {
        for (let x = 0; x < sample.width; x += step) {
          const alpha = image[(y * sample.width + x) * 4 + 3];
          const red = image[(y * sample.width + x) * 4];
          if (alpha > 20 && red > 20) {
            points.push({
              x: ((x + 0.5) / sample.width) * state.width,
              y: ((y + 0.5) / sample.height) * state.height,
            });
          }
        }
      }
    }

    if (points.length === 0) {
      return Array.from({ length: targetCount }, (_, i) => ({
        x: ((i % 200) + 0.5) * (state.width / 200),
        y: (Math.floor(i / 200) + 0.5) * (state.height / 60),
      }));
    }

    if (points.length >= targetCount) {
      const stride = points.length / targetCount;
      return Array.from({ length: targetCount }, (_, i) => points[Math.floor(i * stride)]);
    }

    const expanded = points.slice();
    let cursor = 0;
    while (expanded.length < targetCount) {
      expanded.push(points[cursor % points.length]);
      cursor += 1;
    }
    return expanded;
  }

  function updateBoids(dt) {
    const scene = scenes[state.sceneIndex];
    const behavior = sceneBehavior[scene.id];
    const boids = state.boids;
    if (boids.length === 0) return;

    if (scene.id === "FORMATION") {
      state.formationProgress = Math.min(1, state.formationProgress + dt * 0.2);
    } else if (scene.id === "OUTRO") {
      state.formationProgress = 1;
    }

    const radius = behavior.neighborRadius;
    const radiusSq = radius * radius;
    const grid = buildGrid(boids, radius);
    const repulseRadius = isHeavyScene(scene.id) ? Math.max(56, radius * 1.5) : Math.max(72, radius * 1.9);
    const repulseRadiusSq = repulseRadius * repulseRadius;
    const pointerEnabled = state.pointer.active && performance.now() - state.pointer.lastMove < 2400;

    for (let i = 0; i < boids.length; i += 1) {
      const b = boids[i];
      const cx = Math.floor(b.x / radius);
      const cy = Math.floor(b.y / radius);

      let separationX = 0;
      let separationY = 0;
      let alignmentX = 0;
      let alignmentY = 0;
      let cohesionX = 0;
      let cohesionY = 0;
      let neighbors = 0;

      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const bucket = grid.get(`${cx + ox},${cy + oy}`);
          if (!bucket) continue;
          for (let n = 0; n < bucket.length; n += 1) {
            const j = bucket[n];
            if (j === i) continue;
            const o = boids[j];
            const dx = o.x - b.x;
            const dy = o.y - b.y;
            const distSq = dx * dx + dy * dy;
            if (distSq === 0 || distSq > radiusSq) continue;
            neighbors += 1;
            separationX -= dx / distSq;
            separationY -= dy / distSq;
            alignmentX += o.vx;
            alignmentY += o.vy;
            cohesionX += o.x;
            cohesionY += o.y;
            if (neighbors >= behavior.maxNeighbors) break;
          }
          if (neighbors >= behavior.maxNeighbors) break;
        }
        if (neighbors >= behavior.maxNeighbors) break;
      }

      if (neighbors > 0) {
        alignmentX = alignmentX / neighbors - b.vx;
        alignmentY = alignmentY / neighbors - b.vy;
        cohesionX = cohesionX / neighbors - b.x;
        cohesionY = cohesionY / neighbors - b.y;
      }

      let ax = separationX * behavior.separation + alignmentX * behavior.alignment + cohesionX * behavior.cohesion;
      let ay = separationY * behavior.separation + alignmentY * behavior.alignment + cohesionY * behavior.cohesion;

      if (pointerEnabled) {
        const mdx = b.x - state.pointer.x;
        const mdy = b.y - state.pointer.y;
        const mdSq = mdx * mdx + mdy * mdy;
        if (mdSq > 0 && mdSq < repulseRadiusSq) {
          const falloff = 1 - mdSq / repulseRadiusSq;
          const force = (scene.id === "TEN_K" || scene.id === "FORMATION" || scene.id === "OUTRO" ? 0.85 : 1.35) * falloff;
          const dist = Math.sqrt(mdSq);
          ax += (mdx / dist) * force;
          ay += (mdy / dist) * force;
        }
      }

      if ((scene.id === "FORMATION" || scene.id === "OUTRO") && state.formationTargets.length === boids.length) {
        const target = state.formationTargets[i];
        const tx = target.x - b.x;
        const ty = target.y - b.y;
        const attractStrength = scene.id === "OUTRO" ? 0.2 : Math.max(0.04, state.formationProgress * 0.14);
        ax += tx * attractStrength;
        ay += ty * attractStrength;
      }

      b.vx += ax * dt * 60;
      b.vy += ay * dt * 60;

      const maxSpeed = behavior.speed * (state.reducedMotion ? 0.52 : 1);
      const speed = Math.hypot(b.vx, b.vy) || 1;
      if (speed > maxSpeed) {
        b.vx = (b.vx / speed) * maxSpeed;
        b.vy = (b.vy / speed) * maxSpeed;
      }

      if (scene.id === "OUTRO" && state.formationTargets.length === boids.length) {
        b.vx *= 0.9;
        b.vy *= 0.9;
      }

      b.x += b.vx * dt * 60;
      b.y += b.vy * dt * 60;

      if (b.x < 0) b.x += state.width;
      else if (b.x > state.width) b.x -= state.width;
      if (b.y < 0) b.y += state.height;
      else if (b.y > state.height) b.y -= state.height;
    }
  }

  function render() {
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, state.width, state.height);
    if (state.boids.length === 0) return;
    ctx.fillStyle = theme.particle;
    const sceneId = scenes[state.sceneIndex].id;
    if (isHeavyScene(sceneId)) {
      const dotSize = Math.max(1.35, theme.particleRadius);
      for (let i = 0; i < state.boids.length; i += 1) {
        const b = state.boids[i];
        ctx.fillRect(b.x, b.y, dotSize, dotSize);
      }
      return;
    }
    ctx.beginPath();
    const radius = theme.particleRadius;
    for (let i = 0; i < state.boids.length; i += 1) {
      const b = state.boids[i];
      ctx.moveTo(b.x + radius, b.y);
      ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  let last = performance.now();
  function tick(now) {
    const rawDelta = (now - last) / 1000;
    last = now;
    const dt = Math.min(rawDelta, 1 / 30);
    state.sceneClock += dt;
    const sceneId = scenes[state.sceneIndex].id;
    if (isHeavyScene(sceneId)) {
      state.heavyFrameToggle = !state.heavyFrameToggle;
      if (state.heavyFrameToggle) {
        updateBoids(Math.min(dt * 2, 1 / 20));
      }
    } else {
      updateBoids(dt);
    }
    render();
    requestAnimationFrame(tick);
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = event.clientX - rect.left;
    state.pointer.y = event.clientY - rect.top;
    state.pointer.active = true;
    state.pointer.lastMove = performance.now();
  }

  function onPointerLeave() {
    state.pointer.active = false;
  }

  function onAdvanceClick(event) {
    if (debugPanelEl && event.target instanceof Element && event.target.closest("#debug-panel")) {
      return;
    }
    nextScene();
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("mousemove", onPointerMove, { passive: true });
  window.addEventListener("touchmove", (event) => {
    if (event.touches.length === 0) return;
    const touch = event.touches[0];
    onPointerMove({ clientX: touch.clientX, clientY: touch.clientY });
  }, { passive: true });
  window.addEventListener("mouseleave", onPointerLeave, { passive: true });
  window.addEventListener("touchend", onPointerLeave, { passive: true });
  window.addEventListener("click", onAdvanceClick);
  window.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter" || event.key === "ArrowRight") {
      nextScene();
    }
  });
  separationInput.addEventListener("input", (event) => updateBehaviorFromDebugControl("separation", event.currentTarget.value));
  alignmentInput.addEventListener("input", (event) => updateBehaviorFromDebugControl("alignment", event.currentTarget.value));
  cohesionInput.addEventListener("input", (event) => updateBehaviorFromDebugControl("cohesion", event.currentTarget.value));

  titleEl.style.color = theme.text;
  subtitleEl.style.color = theme.subtitle;
  hintEl.style.color = theme.subtitle;

  resizeCanvas();
  applyScene(0);
  requestAnimationFrame(tick);
})();
