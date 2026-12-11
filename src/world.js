(() => {
  const WORLD_W = 360;
  const REF_H = 740;
  const FIXED_DT = 1 / 120;

  const ROCK_STYLES = ["slate", "grass", "crystal", "marble", "mushroom", "obsidian", "sand"];

  const ZONES = [
    {
      id: "mist",
      from: 0,
      sky: ["#0d1124", "#1c2347", "#3c4573", "#6c739f"],
      mist: "#c3c6e6",
      stars: 1,
      aurora: 0,
      nebula: 0,
      glow: 0,
      rocks: [["slate", 5], ["grass", 3], ["marble", 2]]
    },
    {
      id: "aurora",
      from: 250,
      sky: ["#06121b", "#0d2836", "#1b4655", "#46787f"],
      mist: "#a9d8d0",
      stars: 1.3,
      aurora: 1,
      nebula: 0,
      glow: 0,
      rocks: [["crystal", 4], ["slate", 2], ["grass", 2], ["mushroom", 2]]
    },
    {
      id: "dusk",
      from: 600,
      sky: ["#170d22", "#361a42", "#673860", "#ad6e88"],
      mist: "#e3b6c8",
      stars: 0.8,
      aurora: 0,
      nebula: 0.4,
      glow: 0.4,
      rocks: [["mushroom", 4], ["marble", 3], ["crystal", 1], ["slate", 2]]
    },
    {
      id: "stars",
      from: 1000,
      sky: ["#03040b", "#090c1e", "#14183a", "#272b58"],
      mist: "#8d90cc",
      stars: 2.6,
      aurora: 0,
      nebula: 1,
      glow: 0,
      rocks: [["obsidian", 5], ["crystal", 3], ["marble", 2]]
    },
    {
      id: "dawn",
      from: 1600,
      sky: ["#1b1631", "#46375d", "#a7787a", "#efc596"],
      mist: "#f6dfae",
      stars: 0.4,
      aurora: 0,
      nebula: 0,
      glow: 1,
      rocks: [["sand", 5], ["marble", 3], ["grass", 2]]
    }
  ];

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function createRng(seed) {
    let n = seed >>> 0;
    return () => {
      n = (n + 0x6d2b79f5) >>> 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
    };
  }

  function zoneIndexForMeters(m) {
    let idx = 0;
    for (let i = 0; i < ZONES.length; i++) {
      if (m >= ZONES[i].from) idx = i;
    }
    return idx;
  }

  function zoneProgressForMeters(m) {
    const idx = zoneIndexForMeters(m);
    const cur = ZONES[idx];
    const next = ZONES[idx + 1];
    if (!next) return 1;
    return clamp((m - cur.from) / (next.from - cur.from), 0, 1);
  }

  function worldHeightMeters(world) {
    return Math.max(0, Math.floor(world.maxY / 10));
  }

  function makePlatform(world, kind, x, y, w, look = 0) {
    return {
      id: world.nextId++,
      kind,
      x,
      y,
      w,
      baseX: x,
      range: 0,
      speed: 0,
      phase: 0,
      brokenAt: null,
      usedAt: null,
      look,
      path: false
    };
  }

  function pickLook(rng, y) {
    const zone = ZONES[zoneIndexForMeters(Math.max(0, y) / 10)];
    const total = zone.rocks.reduce((sum, [, weight]) => sum + weight, 0);
    let r = rng() * total;
    let rock = zone.rocks[0][0];
    for (const [name, weight] of zone.rocks) {
      r -= weight;
      if (r <= 0) {
        rock = name;
        break;
      }
    }
    const shape = Math.floor(5 * rng());
    const tierRoll = rng();
    const tier = tierRoll < 0.5 ? 0 : tierRoll < 0.88 ? 1 : 2;
    return ROCK_STYLES.indexOf(rock) + 7 * shape + 35 * tier;
  }

  function isPlatformIntact(p) {
    return p.brokenAt === null && p.usedAt === null;
  }

  function pickPlatformKind(rng, diff, allowSpring, noFragile = false) {
    const weights = [
      ["solid", lerp(0.86, 0.34, diff)],
      ["spring", allowSpring ? 0.05 : 0.04],
      ["moving", lerp(0.05, 0.26, diff)],
      ["crumble", noFragile ? 0 : lerp(0.02, 0.18, diff) * (allowSpring ? 1 : 1.6)],
      ["vanish", noFragile ? 0 : lerp(0.02, 0.16, diff)]
    ];
    const total = weights.reduce((s, [, w]) => s + w, 0);
    let r = rng() * total;
    for (const [kind, w] of weights) {
      r -= w;
      if (r <= 0) return kind;
    }
    return "solid";
  }

  function configureMoving(world, plat, diff) {
    const rng = world.rng;
    const halfW = plat.w / 2;
    const range = Math.min(lerp(40, 110, rng()) * lerp(0.8, 1.2, diff), (WORLD_W - plat.w) / 2);
    plat.range = range;
    plat.baseX = clamp(plat.x, halfW + range, WORLD_W - halfW - range);
    plat.speed = lerp(0.9, 1.6, rng()) * lerp(1, 1.5, diff);
    plat.phase = rng() * Math.PI * 2;
    plat.x = plat.baseX + Math.sin(plat.phase) * range;
  }

  function generateNextStep(world) {
    const rng = world.rng;
    const diff = clamp(world.pathY / 25000, 0, 1);
    let stepY = Math.min(130, lerp(52, 118, diff) * lerp(0.82, 1.1, rng()));
    let kind = pickPlatformKind(rng, diff, true);
    const fragile = kind === "crumble" || kind === "vanish" ? kind : null;
    if (fragile) {
      stepY = Math.max(stepY, 84);
      kind = pickPlatformKind(rng, diff, true, true);
    }

    const nextY = world.pathY + stepY;
    const width = Math.round(lerp(72, 54, diff) * lerp(0.92, 1.08, rng()));
    let dx = (rng() - 0.5) * 2 * lerp(100, 150, diff);
    if (world.pathX + dx < width / 2 || world.pathX + dx > WORLD_W - width / 2) {
      dx = -dx;
    }
    const nextX = clamp(world.pathX + dx, width / 2, WORLD_W - width / 2);

    if (fragile) {
      const subY = world.pathY + stepY * lerp(0.42, 0.58, rng());
      const subW = Math.round(lerp(66, 50, diff));
      let subX = clamp((world.pathX + nextX) / 2 + (rng() - 0.5) * 90, subW / 2, WORLD_W - subW / 2);
      const minGap = (width + subW) / 2 + 8;
      if (Math.abs(subX - nextX) < minGap) {
        subX = nextX + (subX < nextX || nextX + minGap > WORLD_W - subW / 2 ? -minGap : minGap);
      }
      subX = clamp(subX, subW / 2, WORLD_W - subW / 2);
      world.platforms.push(makePlatform(world, fragile, subX, subY, subW, pickLook(rng, subY)));
    }

    const mainPlat = makePlatform(world, kind, nextX, nextY, width, pickLook(rng, nextY));
    mainPlat.path = true;
    if (kind === "moving") configureMoving(world, mainPlat, diff);
    world.platforms.push(mainPlat);

    world.pathY = nextY;
    world.pathX = mainPlat.kind === "moving" ? mainPlat.baseX : nextX;

    if (rng() < lerp(0.42, 0.14, diff)) {
      const sideW = Math.round(lerp(66, 50, diff));
      const sideX = clamp((nextX + 180 + (rng() - 0.5) * 120) % WORLD_W, sideW / 2, WORLD_W - sideW / 2);
      if (Math.abs(sideX - nextX) > (width + sideW) / 2 + 30) {
        const sideY = nextY + (rng() - 0.5) * stepY * 0.6;
        const rawSideKind = pickPlatformKind(rng, diff, false);
        const sideKind = rawSideKind === "spring" ? "solid" : rawSideKind;
        const sidePlat = makePlatform(world, sideKind, sideX, sideY, sideW, pickLook(rng, sideY));
        if (sidePlat.kind === "moving") configureMoving(world, sidePlat, diff);
        world.platforms.push(sidePlat);
      }
    }

    if (rng() < lerp(0.22, 0.34, diff)) {
      world.lights.push({
        id: world.nextId++,
        x: clamp(nextX + (rng() - 0.5) * 70, 20, 340),
        y: nextY + lerp(50, 95, rng()),
        takenAt: null
      });
    }

    world.topY = Math.max(world.topY, nextY);
  }

  function ensureGenerated(world) {
    while (world.topY < world.cameraY + world.viewH + 320) {
      generateNextStep(world);
    }
  }

  function pruneBelow(world) {
    const cutoff = world.cameraY - 240;
    if (world.platforms.length > 0 && world.platforms[0].y < cutoff) {
      world.platforms = world.platforms.filter((p) => p.y >= cutoff);
    }
    if (world.lights.length > 0 && world.lights[0].y < cutoff) {
      world.lights = world.lights.filter((l) => l.y >= cutoff);
    }
  }

  function updateMovingPlatforms(world) {
    const t = world.time;
    for (const p of world.platforms) {
      if (p.kind === "moving" && p.brokenAt === null) {
        p.x = p.baseX + Math.sin(t * p.speed + p.phase) * p.range;
      }
    }
  }

  function createWorld(seed, viewH = REF_H, startMeters = 0) {
    const startY = 10 * Math.max(0, startMeters);
    const world = {
      seed,
      rng: createRng(seed),
      time: 0,
      player: {
        x: 180,
        y: startY,
        vx: 0,
        vy: 650,
        facing: 1,
        alive: true
      },
      platforms: [],
      lights: [],
      nextId: 1,
      topY: startY,
      pathY: startY,
      pathX: 180,
      cameraY: startY,
      viewH,
      maxY: startY,
      lightsTaken: 0,
      echoStreak: 0,
      echoTimer: 0,
      peakEcho: 0,
      lastLanded: null,
      checkpoint: { x: 180, y: startY },
      events: []
    };

    const startPlat = makePlatform(world, "solid", 180, startY, 110, startY > 0 ? pickLook(world.rng, startY) % 7 : 0);
    startPlat.path = true;
    world.platforms.push(startPlat);
    world.cameraY = startY - Math.min(140, 0.18 * viewH);
    ensureGenerated(world);
    return world;
  }

  function stepWorld(world, input, dt = FIXED_DT) {
    const player = world.player;
    if (!player.alive) return;

    world.time += dt;
    const t = world.time;
    updateMovingPlatforms(world);

    if (world.echoTimer > 0) {
      world.echoTimer = Math.max(0, world.echoTimer - dt);
      if (world.echoTimer === 0) {
        world.echoStreak = 0;
      }
    }

    if (input.targetX !== null) {
      const dx = input.targetX - player.x;
      const desiredVx = Math.abs(dx) < 3 ? 0 : clamp(9 * dx, -260, 260);
      player.vx += clamp(desiredVx - player.vx, -5200 * dt, 5200 * dt);
    } else {
      const desiredVx = 260 * input.dir;
      player.vx += clamp(desiredVx - player.vx, -2600 * dt, 2600 * dt);
    }

    if (player.vx > 20) player.facing = 1;
    else if (player.vx < -20) player.facing = -1;

    const prevY = player.y;
    player.vy -= 1400 * dt;
    player.y += player.vy * dt;
    player.x += player.vx * dt;

    if (player.vy < 0) {
      let hit = null;
      for (const p of world.platforms) {
        if (!isPlatformIntact(p)) continue;
        if (prevY < p.y || player.y > p.y) continue;
        if (Math.abs(player.x - p.x) > p.w / 2 + 13) continue;
        if (!hit || p.y > hit.y) hit = p;
      }
      if (hit) {
        player.y = hit.y;
        player.vy = hit.kind === "spring" ? 1050 : 650;
        if (hit.kind === "spring" && world.echoStreak > 0) {
          world.echoTimer = Math.min(5.0, world.echoTimer + 1.5);
        }
        if (hit.kind === "crumble") hit.brokenAt = t;
        if (hit.kind === "vanish") hit.usedAt = t;
        world.lastLanded = hit.id;
        if (isPlatformIntact(hit)) {
          world.checkpoint = { x: hit.x, y: hit.y };
        }
        world.events.push({
          type: "bounce",
          kind: hit.kind,
          x: player.x,
          y: hit.y,
          platform: hit.id
        });
      }
    }

    for (const light of world.lights) {
      if (light.takenAt !== null) continue;
      if (Math.abs(player.x - light.x) > 28) continue;
      if (light.y < player.y - 22 || light.y > player.y + 46 + 22) continue;
      light.takenAt = t;
      world.lightsTaken += 1;
      world.echoStreak += 1;
      world.echoTimer = 4.8;
      if (world.echoStreak > world.peakEcho) world.peakEcho = world.echoStreak;
      world.events.push({ type: "light", x: light.x, y: light.y, streak: world.echoStreak });
    }

    if (player.y > world.maxY) world.maxY = player.y;
    const targetCam = player.y - 0.45 * world.viewH;
    if (targetCam > world.cameraY) world.cameraY = targetCam;

    if (player.y < world.cameraY - 70) {
      player.alive = false;
      world.events.push({ type: "fall" });
    }

    ensureGenerated(world);
    pruneBelow(world);
  }

  function drainEvents(world) {
    if (world.events.length === 0) return [];
    const ev = world.events;
    world.events = [];
    return ev;
  }

  function rescuePlayer(world) {
    const player = world.player;
    let spawnY = world.cameraY + 0.18 * world.viewH;
    let spawnX = clamp(player.x, 60, 300);

    let nextPath = null;
    for (const p of world.platforms) {
      if (p.path && isPlatformIntact(p) && p.y >= spawnY + 30) {
        if (!nextPath || p.y < nextPath.y) nextPath = p;
      }
    }
    if (nextPath) {
      spawnY = Math.min(Math.max(spawnY, nextPath.y - 115), world.cameraY + 0.5 * world.viewH);
      const anchorX = nextPath.kind === "moving" ? nextPath.baseX : nextPath.x;
      spawnX = clamp(clamp(spawnX, anchorX - 120, anchorX + 120), 60, 300);
    }

    const rescuePlat = makePlatform(world, "solid", spawnX, spawnY, 96, 38);
    world.platforms.push(rescuePlat);
    world.platforms.sort((a, b) => a.y - b.y);

    player.x = spawnX;
    player.y = spawnY;
    player.vx = 0;
    player.vy = 650;
    player.alive = true;
    world.checkpoint = { x: spawnX, y: spawnY };
    world.lastLanded = rescuePlat.id;
  }

  class RivalClimber {
    constructor(seed, viewH, difficulty = "skilled", startOffsetX = 26) {
      this.world = createWorld(seed, viewH);
      this.world.player.x = 180 + startOffsetX;
      this.world.player.facing = startOffsetX < 0 ? 1 : -1;
      this.difficulty = difficulty;
      this.targetId = null;
      this.aimOffset = 0;

      const presets = {
        casual: { name: "Lyra", speedScale: 0.78, mistakeChance: 0.045, maxHeight: 340 + Math.random() * 240 },
        skilled: { name: "Kael", speedScale: 0.92, mistakeChance: 0.018, maxHeight: 750 + Math.random() * 550 },
        master: { name: "Solen", speedScale: 1.0, mistakeChance: 0.006, maxHeight: 1650 + Math.random() * 900 }
      };
      const cfg = presets[difficulty] || presets.skilled;
      this.name = cfg.name;
      this.speedScale = cfg.speedScale;
      this.mistakeChance = cfg.mistakeChance;
      this.maxHeight = cfg.maxHeight;
      this.pose = {
        x: this.world.player.x,
        y: this.world.player.y,
        vy: this.world.player.vy,
        facing: this.world.player.facing
      };
    }

    hold() {
      this.pose = {
        x: this.world.player.x,
        y: this.world.player.y,
        vy: 650,
        facing: this.world.player.facing
      };
    }

    pickTarget() {
      const p = this.world.player;
      const apex = p.y + (p.vy > 0 ? (p.vy * p.vy) / (2 * 1400) : 0);
      const bestMeters = worldHeightMeters(this.world);

      if (bestMeters > this.maxHeight) {
        return { targetX: p.x < 180 ? 20 : 340 };
      }

      const candidates = this.world.platforms.filter((plat) => {
        if (!isPlatformIntact(plat)) return false;
        if (plat.id === this.world.lastLanded && p.vy > 200) return false;
        if (p.vy < 0 && plat.y > p.y + 4) return false;
        if (plat.y > apex + 4) return false;
        if (plat.y < this.world.cameraY - 30) return false;
        return true;
      });

      let chosen = null;
      let bestScore = -1e9;
      for (const plat of candidates) {
        const dy = plat.y - p.y;
        if (dy > 145) continue;
        let score = p.vy < 0
          ? -Math.abs(plat.x - p.x) * 1.2 + plat.y * 0.5
          : plat.y * 1.4 - Math.abs(plat.x - p.x) * 0.35;
        if (plat.path) score += 85;
        if (plat.kind === "spring") score += 70;
        if (plat.kind === "crumble" || plat.kind === "vanish") score -= 45;
        if (plat.y <= p.y && p.vy > 0) score -= 90;
        if (score > bestScore) {
          bestScore = score;
          chosen = plat;
        }
      }

      if (!chosen) return { targetX: 180 };

      if (chosen.id !== this.targetId) {
        this.targetId = chosen.id;
        this.aimOffset = (Math.random() - 0.5) * (chosen.w * 0.45);
        if (Math.random() < this.mistakeChance) {
          this.aimOffset = (Math.random() < 0.5 ? -1 : 1) * (chosen.w / 2 + 28);
        }
      }

      let aimX = chosen.x;
      if (chosen.kind === "moving") {
        aimX = chosen.baseX + Math.sin((this.world.time + 0.18) * chosen.speed + chosen.phase) * chosen.range;
      }
      return { targetX: clamp(aimX + this.aimOffset, 12, 348) };
    }

    step(dt = FIXED_DT) {
      const w = this.world;
      if (!w.player.alive) {
        w.time += dt;
        updateMovingPlatforms(w);
        return;
      }
      const ctrl = this.pickTarget();
      const dx = ctrl.targetX - w.player.x;
      const dir = Math.abs(dx) < 4 ? 0 : dx > 0 ? 1 : -1;
      stepWorld(w, { dir: dir * this.speedScale, targetX: null }, dt);
      drainEvents(w);
      this.pose = {
        x: w.player.x,
        y: w.player.y,
        vy: w.player.vy,
        facing: w.player.facing
      };
    }

    get best() {
      return worldHeightMeters(this.world);
    }

    get fell() {
      return !this.world.player.alive;
    }
  }

  window.SkyHopWorld = {
    WORLD_W,
    REF_H,
    FIXED_DT,
    ZONES,
    ROCK_STYLES,
    clamp,
    lerp,
    zoneIndexForMeters,
    zoneProgressForMeters,
    worldHeightMeters,
    createWorld,
    stepWorld,
    drainEvents,
    rescuePlayer,
    ensureGenerated,
    pruneBelow,
    updateMovingPlatforms,
    RivalClimber
  };
})();
