(() => {
  const { ZONES, zoneIndexForMeters } = window.SkyHopWorld;

  const PALETTE_YOU = {
    cloak: ["#59639a", "#252b52", "#141830"],
    rim: "#cfd6ff",
    eye: "#bff3ff",
    ribbon: "#e9ecff",
    glow: "#ffd48a"
  };

  const PALETTE_RIVAL = {
    cloak: ["#ef9a86", "#a8485c", "#5c2340"],
    rim: "#ffd2c4",
    eye: "#ffe2b8",
    ribbon: "#ffc2b0",
    glow: "#ff9d8a"
  };

  const HOME_SKY = ["#0d1124", "#1c2347", "#3c4573", "#6c739f"];
  const randRange = (min, max) => min + Math.random() * (max - min);

  function linGrad(ctx, x0, y0, x1, y1, ...stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }

  function radGrad(ctx, x, y, r, ...stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(0.01, r));
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }

  function fillEllipse(ctx, x, y, rx, ry, fill, rot = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, Math.PI * 2);
    ctx.fill();
  }

  function fillPath(ctx, fill, d) {
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(d));
  }

  function makeOffscreen(w, h) {
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.ceil(w));
    cv.height = Math.max(1, Math.ceil(h));
    return [cv, cv.getContext("2d")];
  }

  function createMistBand(width, color) {
    const h = Math.max(1, Math.round(0.4 * width));
    const [cv, ctx] = makeOffscreen(width, h);
    if (!ctx) return cv;
    for (let i = 0; i < 46; i++) {
      const r = randRange(0.07, 0.17) * width;
      const x = randRange(r, width - r);
      const y = randRange(0.45 * h, 0.75 * h);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, Math.max(0.01, Math.min(0.55, (h - y) / r, y / r)));
      fillEllipse(ctx, 0, 0, r, r, radGrad(ctx, 0, 0, r, `${color}3d`, `${color}1a`, `${color}00`));
      ctx.restore();
    }
    return cv;
  }

  function createMistLayer(count, y, baseW, speed, color, viewW) {
    return Array.from({ length: count }, (_, idx) => {
      const w = Math.round(baseW * randRange(0.85, 1.15));
      return {
        img: createMistBand(w, color),
        x: (idx + randRange(0, 0.4)) * ((viewW + w) / count),
        y,
        speed
      };
    });
  }

  function drawMistLayer(ctx, layer, timeSec, viewW) {
    for (const band of layer) {
      const bw = band.img.width;
      const x = ((band.x + timeSec * band.speed) % (viewW + bw)) - bw;
      ctx.drawImage(band.img, x, band.y);
    }
  }

  function drawMoon(ctx, x, y, r, timeSec) {
    fillEllipse(ctx, x, y, 2.6 * r, 2.6 * r, radGrad(ctx, x, y, 2.6 * r, "#cfd6ff40", "#cfd6ff12", "#cfd6ff00"));
    fillEllipse(ctx, x, y, r, r, linGrad(ctx, x - r, y - r, x + 0.6 * r, y + r, "#f6f3ff", "#c9cdee", "#8088b8"));
    for (const [ox, oy, cr] of [[-0.3, -0.2, 0.34], [0.28, 0.22, 0.26], [-0.12, 0.45, 0.18]]) {
      fillEllipse(
        ctx,
        x + ox * r,
        y + oy * r,
        cr * r,
        cr * r,
        radGrad(ctx, x + ox * r, y + oy * r, cr * r, "#8d93c038", "#8d93c000")
      );
    }
    ctx.strokeStyle = "#e8eaff38";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 1.28 * r, 0, 7);
    ctx.stroke();

    const angle = 0.04 * timeSec + 4.2;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 * r, 0.04 * timeSec, angle);
    ctx.stroke();
    fillEllipse(ctx, x + Math.cos(angle) * r * 1.6, y + Math.sin(angle) * r * 1.6, 2.5, 2.5, "#fff");
  }

  function drawMonoliths(ctx, w, h) {
    for (const [px, py, pw] of [[0.07, 0.2, 0.035], [0.14, 0.13, 0.025], [0.84, 0.16, 0.03], [0.94, 0.25, 0.045]]) {
      const cx = w * px;
      const bw = Math.max(22, w * pw);
      const topY = h * (0.88 - py);
      ctx.fillStyle = "#2b335c";
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, h);
      ctx.lineTo(cx - bw / 2, topY + bw / 2);
      ctx.quadraticCurveTo(cx - bw / 2, topY, cx, topY - 0.3 * bw);
      ctx.quadraticCurveTo(cx + bw / 2, topY, cx + bw / 2, topY + bw / 2);
      ctx.lineTo(cx + bw / 2, h);
      ctx.fill();
      fillEllipse(ctx, cx, topY + 0.9 * bw, 0.1 * bw, 0.22 * bw, "#f6dfae55");
    }
  }

  function drawHomeStone(ctx, x, y, w, timeSec) {
    fillPath(
      ctx,
      linGrad(ctx, 0, y, 0, y + 0.34 * w, "#4a5280", "#1d2342"),
      `M${x - w / 2} ${y}L${x + w / 2} ${y}L${x + 0.3 * w} ${y + 0.14 * w}L${x + 0.12 * w} ${y + 0.18 * w}L${x + 0.02 * w} ${y + 0.34 * w}L${x - 0.14 * w} ${y + 0.17 * w}L${x - 0.36 * w} ${y + 0.12 * w}Z`
    );
    fillEllipse(ctx, x, y, w / 2, 0.07 * w, linGrad(ctx, 0, y - 0.07 * w, 0, y + 0.07 * w, "#a9b0da", "#626a9c"));
    ctx.strokeStyle = `rgba(190,235,255,${0.45 + 0.25 * Math.sin(1.6 * timeSec + x)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x, y, 0.32 * w, 0.04 * w, 0, 0, 7);
    ctx.stroke();
  }

  const HOOD_RIM_PATH = new Path2D("M0 -104C-16 -98 -27 -82 -27 -62C-34 -44 -37 -24 -40 -3");

  function drawWandererModel(ctx, x, y, scale, timeSec, jumpPhase, palette = PALETTE_YOU) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";

    const sway = 4 * Math.sin(2.2 * timeSec);
    const lift = 10 * jumpPhase;

    // Flowing scarf ribbon
    ctx.strokeStyle = linGrad(ctx, 0, -50, -96, -40, `${palette.ribbon}cc`, `${palette.ribbon}00`);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, -54);
    ctx.bezierCurveTo(-40, -60 + sway, -56, -26 - sway, -98, -40 + 2 * sway + lift);
    ctx.stroke();

    // Cloak silhouette
    fillPath(
      ctx,
      linGrad(ctx, -30, -96, 30, 0, ...palette.cloak),
      `M0 -104C16 -98 27 -80 27 -62C34 -42 38 -22 ${40 + sway} ${-4 + lift}Q30 ${-10 + lift} 22 ${2 + sway}Q14 -10 5 ${6 + lift - sway}Q-5 -9 -15 ${3 + sway}Q-24 -11 ${-42 + sway} ${-1 + lift}C-37 -24 -34 -44 -27 -62C-27 -82 -16 -98 0 -104Z`
    );

    ctx.strokeStyle = palette.rim;
    ctx.lineWidth = 1.2;
    ctx.stroke(HOOD_RIM_PATH);

    // Shadowed hood interior
    fillEllipse(ctx, 1, -68, 17, 20, "#0a0c1c");

    // Blinking glowing eyes
    const eyeH = timeSec % 4.2 > 4.05 ? 0.5 : 4.2;
    for (const ex of [-5.5, 8]) {
      fillEllipse(ctx, ex, -68, 9, 9, radGrad(ctx, ex, -68, 9, `${palette.eye}aa`, `${palette.eye}00`));
      fillEllipse(ctx, ex, -68, 2.4, eyeH, "#eaffff");
    }

    // Golden diamond chest clasp
    fillPath(ctx, "#f6dfae", "M1 -47L5 -42L1 -36L-3 -42Z");

    // Lantern arm and hanging lantern
    const lanternY = -34 + 3 * Math.sin(2 * timeSec);
    ctx.strokeStyle = palette.cloak[1];
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, -44);
    ctx.quadraticCurveTo(34, -40, 46, lanternY - 14);
    ctx.stroke();

    fillEllipse(ctx, 46, lanternY, 46, 46, radGrad(ctx, 46, lanternY, 46, `${palette.glow}77`, `${palette.glow}1f`, `${palette.glow}00`));
    fillEllipse(ctx, 46, lanternY, 8, 11, radGrad(ctx, 46, lanternY, 11, "#fffdf2", palette.glow));
    ctx.strokeStyle = "#e8d9b8";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(46, lanternY, 8, 11, 0, 0, 7);
    ctx.moveTo(46, lanternY - 11);
    ctx.lineTo(46, lanternY - 15);
    ctx.stroke();

    ctx.restore();
  }

  // ---------- Stone Sprite Renderers (7 biomes x 5 shapes x 3 ornament tiers) ----------
  const STONE_SHAPES = [
    [[0.3, 0.14], [0.12, 0.18], [0.02, 0.34], [-0.14, 0.17], [-0.36, 0.12]],
    [[0.44, 0.12], [0.2, 0.16], [0.12, 0.27], [0.02, 0.17], [-0.16, 0.2], [-0.24, 0.13], [-0.42, 0.11]],
    [[0.4, 0.18], [0.2, 0.28], [0, 0.31], [-0.22, 0.27], [-0.42, 0.17]],
    [[0.34, 0.1], [0.22, 0.32], [0.1, 0.12], [-0.06, 0.16], [-0.2, 0.38], [-0.32, 0.12]],
    [[0.47, 0.11], [0.41, 0.23], [0.2, 0.21], [0.1, 0.29], [-0.12, 0.25], [-0.38, 0.21], [-0.47, 0.11]]
  ];

  function stonePolygon(shapeIdx, x, y, w, depthScale = 1) {
    const p = new Path2D();
    p.moveTo(x - w / 2, y);
    p.lineTo(x + w / 2, y);
    for (const [px, py] of STONE_SHAPES[shapeIdx % 5]) {
      p.lineTo(x + px * w, y + py * w * depthScale);
    }
    p.closePath();
    return p;
  }

  function drawStoneCap(ctx, x, y, w, capH, topColor, botColor, rimColor, s) {
    fillEllipse(ctx, x, y, w / 2, capH, linGrad(ctx, 0, y - capH, 0, y + capH, topColor, botColor));
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(1, s);
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, capH, 0, 1.05 * Math.PI, 1.95 * Math.PI);
    ctx.stroke();
  }

  function fillStoneBody(ctx, path, x, y, w, topColor, botColor) {
    ctx.fillStyle = linGrad(ctx, 0, y, 0, y + 0.38 * w, topColor, botColor);
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = linGrad(ctx, x - w / 2, 0, x + w / 2, 0, "#ffffff18", "#ffffff00", "#00000040");
    ctx.fillRect(x - w / 2, y, w, 0.42 * w);
    ctx.restore();
  }

  const BIOME_DRAWERS = [
    // 0: slate
    (ctx, x, y, w, shape, s) => {
      const path = stonePolygon(shape, x, y, w);
      fillStoneBody(ctx, path, x, y, w, "#4a5280", "#1d2342");
      ctx.save();
      ctx.clip(path);
      ctx.strokeStyle = "#8a92c455";
      ctx.lineWidth = Math.max(1, 1.1 * s);
      ctx.beginPath();
      ctx.moveTo(x - 0.42 * w, y + 0.07 * w);
      ctx.quadraticCurveTo(x, y + 0.11 * w, x + 0.42 * w, y + 0.06 * w);
      ctx.moveTo(x - 0.26 * w, y + 0.15 * w);
      ctx.quadraticCurveTo(x + 0.02 * w, y + 0.18 * w, x + 0.24 * w, y + 0.14 * w);
      ctx.stroke();
      ctx.restore();

      const capH = 0.075 * w;
      drawStoneCap(ctx, x, y, w, capH, "#a9b0da", "#626a9c", "#cfd6ff66", s);
      ctx.strokeStyle = "rgba(190,235,255,0.6)";
      ctx.lineWidth = Math.max(1, 1.3 * s);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.32 * w, 0.55 * capH, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
    // 1: grass
    (ctx, x, y, w, shape, s) => {
      const path = new Path2D();
      const depth = [0.26, 0.3, 0.22, 0.34, 0.24][shape % 5];
      path.moveTo(x - w / 2, y);
      path.lineTo(x + w / 2, y);
      path.bezierCurveTo(x + 0.46 * w, y + w * depth * 0.8, x + 0.18 * w, y + w * depth, x, y + w * depth);
      path.bezierCurveTo(x - 0.2 * w, y + w * depth, x - 0.46 * w, y + w * depth * 0.8, x - w / 2, y);
      path.closePath();
      fillStoneBody(ctx, path, x, y, w, "#5a4a52", "#231a26");

      ctx.strokeStyle = "#7d6a6caa";
      ctx.lineWidth = Math.max(1, 1.2 * s);
      ctx.lineCap = "round";
      for (const [rx, ry] of [[-0.22, 0.16], [-0.05, 0.22], [0.14, 0.14], [0.27, 0.1]]) {
        ctx.beginPath();
        ctx.moveTo(x + rx * w, y + w * depth * 0.85);
        ctx.quadraticCurveTo(x + rx * w + 3 * s, y + w * (depth + 0.5 * ry), x + rx * w - 2 * s, y + w * (depth + ry));
        ctx.stroke();
      }

      const capH = 0.08 * w;
      drawStoneCap(ctx, x, y, w, capH, "#8fd0a0", "#3f7a5a", "#c9f5d466", s);
      ctx.strokeStyle = "#a9e6b8";
      ctx.lineWidth = Math.max(1, 1.2 * s);
      for (let i = 0; i < 9; i++) {
        const t = -0.42 + 0.105 * i;
        const bx = x + t * w;
        const by = y + 0.55 * capH * Math.cos((t / 0.5) * Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + (i % 2 ? 2 : -2) * s, by - (4 + (i % 3) * 2) * s);
        ctx.stroke();
      }
    },
    // 2: crystal
    (ctx, x, y, w, shape, s) => {
      const path = stonePolygon(shape, x, y, w, 1.15);
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = linGrad(ctx, 0, y, 0, y + 0.4 * w, "#7fd8e0", "#1c4f70");
      ctx.fill(path);
      ctx.restore();

      ctx.save();
      ctx.clip(path);
      fillEllipse(ctx, x, y + 0.12 * w, 0.3 * w, 0.12 * w, radGrad(ctx, x, y + 0.12 * w, 0.3 * w, "#c8fbffaa", "#c8fbff00"));
      ctx.strokeStyle = "#d4fbff88";
      ctx.lineWidth = Math.max(1, s);
      ctx.beginPath();
      ctx.moveTo(x - 0.3 * w, y);
      ctx.lineTo(x - 0.05 * w, y + 0.3 * w);
      ctx.moveTo(x + 0.25 * w, y);
      ctx.lineTo(x + 0.02 * w, y + 0.3 * w);
      ctx.moveTo(x - 0.05 * w, y);
      ctx.lineTo(x + 0.1 * w, y + 0.18 * w);
      ctx.stroke();
      ctx.restore();

      drawStoneCap(ctx, x, y, w, 0.07 * w, "#e6fdff", "#7cc4d4", "#ffffffaa", s);
    },
    // 3: marble
    (ctx, x, y, w, shape, s) => {
      const topH = 0.08 * w;
      const colW = w * [0.62, 0.7, 0.56, 0.66, 0.6][shape % 5];
      const colH = w * [0.26, 0.2, 0.32, 0.22, 0.28][shape % 5];
      ctx.fillStyle = linGrad(ctx, x - colW / 2, 0, x + colW / 2, 0, "#d9d2c2", "#a59c8a", "#6f685c");

      const body = new Path2D();
      body.moveTo(x - colW / 2, y + topH);
      body.lineTo(x + colW / 2, y + topH);
      body.lineTo(x + colW / 2, y + topH + 0.8 * colH);
      body.lineTo(x + 0.2 * colW, y + topH + colH);
      body.lineTo(x, y + topH + 0.75 * colH);
      body.lineTo(x - 0.25 * colW, y + topH + 0.95 * colH);
      body.lineTo(x - colW / 2, y + topH + 0.7 * colH);
      body.closePath();
      ctx.fill(body);

      ctx.save();
      ctx.clip(body);
      ctx.strokeStyle = "#00000030";
      ctx.lineWidth = Math.max(1, 1.2 * s);
      for (let i = 1; i < 5; i++) {
        const fx = x - colW / 2 + (colW * i) / 5;
        ctx.beginPath();
        ctx.moveTo(fx, y + topH);
        ctx.lineTo(fx, y + topH + colH);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#c9a85a";
      ctx.fillRect(x - colW / 2, y + topH, colW, Math.max(1.5, 2.2 * s));
      ctx.fillStyle = linGrad(ctx, 0, y, 0, y + topH, "#efe7d6", "#b9af9b");
      ctx.fillRect(x - w / 2, y, w, topH);
      drawStoneCap(ctx, x, y, w, 0.06 * w, "#fbf6ea", "#d8cfbc", "#ffffffaa", s);
    },
    // 4: mushroom
    (ctx, x, y, w, shape, s) => {
      const stemW = 0.18 * w;
      const stemH = w * [0.34, 0.28, 0.4, 0.3, 0.36][shape % 5];
      const lean = [0, 4, -4, 6, -2][shape % 5] * s;
      ctx.fillStyle = linGrad(ctx, x - stemW, 0, x + stemW, 0, "#e8dcef", "#9c8aa8");
      ctx.beginPath();
      ctx.moveTo(x - stemW / 2, y + 0.08 * w);
      ctx.quadraticCurveTo(x - stemW / 2 + lean, y + 0.6 * stemH, x - 0.7 * stemW + lean, y + stemH);
      ctx.lineTo(x + 0.7 * stemW + lean, y + stemH);
      ctx.quadraticCurveTo(x + stemW / 2 + lean, y + 0.6 * stemH, x + stemW / 2, y + 0.08 * w);
      ctx.closePath();
      ctx.fill();

      fillEllipse(ctx, x, y + 0.06 * w, w / 2, 0.1 * w, "#4a2f5c");
      ctx.strokeStyle = "#7d5a92";
      ctx.lineWidth = Math.max(1, 0.8 * s);
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + 0.06 * w);
        ctx.lineTo(x + (i / 4) * w * 0.46, y + 0.06 * w + 0.06 * w * (1 - Math.abs(i) / 5));
        ctx.stroke();
      }

      const topY = y - 0.07 * w;
      ctx.fillStyle = linGrad(ctx, 0, topY, 0, y + 0.06 * w, "#c58ae0", "#6b3d8c");
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y + 0.06 * w);
      ctx.quadraticCurveTo(x - 0.45 * w, topY, x, topY);
      ctx.quadraticCurveTo(x + 0.45 * w, topY, x + w / 2, y + 0.06 * w);
      ctx.closePath();
      ctx.fill();

      for (const [sx, sy, sr] of [[-0.25, 0, 3.2], [0.05, -0.04, 2.6], [0.28, 0.01, 2.8], [-0.08, 0.03, 2]]) {
        const px = x + sx * w;
        const py = y + sy * w;
        fillEllipse(ctx, px, py, 2.6 * sr * s, 2.6 * sr * s, radGrad(ctx, px, py, 2.6 * sr * s, "#ffd6ff66", "#ffd6ff00"));
        fillEllipse(ctx, px, py, sr * s, 0.75 * sr * s, "#ffe8ff");
      }
    },
    // 5: obsidian
    (ctx, x, y, w, shape, s) => {
      const path = stonePolygon((shape + 3) % 5, x, y, w, 1.2);
      fillStoneBody(ctx, path, x, y, w, "#232036", "#07060d");
      ctx.save();
      ctx.clip(path);
      ctx.lineCap = "round";
      for (const [color, lw] of [["#9b7bff55", 4], ["#c9b8ff", 1.3]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, lw * s);
        ctx.beginPath();
        ctx.moveTo(x - 0.3 * w, y + 0.04 * w);
        ctx.lineTo(x - 0.12 * w, y + 0.14 * w);
        ctx.lineTo(x - 0.18 * w, y + 0.24 * w);
        ctx.moveTo(x + 0.2 * w, y + 0.03 * w);
        ctx.lineTo(x + 0.08 * w, y + 0.12 * w);
        ctx.lineTo(x + 0.16 * w, y + 0.2 * w);
        ctx.stroke();
      }
      ctx.restore();
      drawStoneCap(ctx, x, y, w, 0.07 * w, "#4a4466", "#1b1830", "#b9a8ff88", s);
    },
    // 6: sand
    (ctx, x, y, w, shape, s) => {
      const path = stonePolygon((shape + 1) % 5, x, y, w, 0.95);
      fillStoneBody(ctx, path, x, y, w, "#a5745a", "#3d2622");
      ctx.save();
      ctx.clip(path);
      const strata = ["#c99a74", "#8d5f4c", "#b8866a", "#6e4638"];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = `${strata[i]}88`;
        ctx.beginPath();
        const ry = y + w * (0.05 + 0.075 * i);
        ctx.moveTo(x - w / 2, ry);
        ctx.quadraticCurveTo(x, ry + 0.03 * w * (i % 2 ? -1 : 1), x + w / 2, ry);
        ctx.lineTo(x + w / 2, ry + 0.035 * w);
        ctx.quadraticCurveTo(x, ry + 0.06 * w, x - w / 2, ry + 0.035 * w);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      drawStoneCap(ctx, x, y, w, 0.075 * w, "#f1d5ae", "#b98c68", "#fff1d966", s);
    }
  ];

  function drawBiomeOrnament(ctx, biome, x, y, w, s) {
    switch (biome) {
      case 0:
        for (const [ox, r] of [[-0.34, 5], [-0.22, 4], [0.18, 4.5]]) {
          fillEllipse(ctx, x + ox * w, y + 0.05 * w, r * s, 0.6 * r * s, "#7fb894cc");
        }
        break;
      case 1:
        for (const ox of [-0.2, 0.22]) {
          ctx.strokeStyle = "#a9e6b8";
          ctx.lineWidth = Math.max(1, s);
          ctx.beginPath();
          ctx.moveTo(x + ox * w, y);
          ctx.lineTo(x + ox * w, y - 8 * s);
          ctx.stroke();
          fillEllipse(ctx, x + ox * w, y - 9 * s, 2.6 * s, 2.6 * s, ox < 0 ? "#f6dfae" : "#ffd2e6");
        }
        break;
      case 2:
      case 5: {
        const cx = x + 0.2 * w;
        fillEllipse(
          ctx,
          cx,
          y - 6 * s,
          9 * s,
          9 * s,
          radGrad(ctx, cx, y - 6 * s, 9 * s, biome === 2 ? "#c8fbff66" : "#b9a8ff66", "#ffffff00")
        );
        ctx.fillStyle = biome === 2 ? "#e6fdff" : "#c9b8ff";
        ctx.beginPath();
        ctx.moveTo(cx - 3 * s, y);
        ctx.lineTo(cx + s, y - 14 * s);
        ctx.lineTo(cx + 3.5 * s, y);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 3:
        ctx.strokeStyle = "#c9a85a";
        ctx.lineWidth = Math.max(1, 1.2 * s);
        ctx.beginPath();
        ctx.arc(x, y + 0.04 * w, 3 * s, 0, Math.PI * 2);
        ctx.moveTo(x - 7 * s, y + 0.04 * w);
        ctx.lineTo(x + 7 * s, y + 0.04 * w);
        ctx.stroke();
        break;
      case 4:
        for (const [ox, r] of [[-0.18, 3.5], [0.24, 2.6]]) {
          ctx.fillStyle = "#e8dcef";
          ctx.fillRect(x + ox * w - 0.8 * s, y - 6 * s, 1.6 * s, 5 * s);
          fillEllipse(ctx, x + ox * w, y - 6 * s - 0.02 * w, r * s, 0.7 * r * s, "#c58ae0");
        }
        break;
      case 6:
        for (const [ox, r] of [[-0.18, 3.5], [-0.1, 2.4], [0.28, 3]]) {
          fillEllipse(ctx, x + ox * w, y - 0.4 * r * s, r * s, 0.7 * r * s, "#d9b48e");
        }
        break;
    }
  }

  function paintPlatformSprite(ctx, kind, x, y, w, s, look) {
    if (kind === "vanish") {
      ctx.globalAlpha = 0.6;
      fillEllipse(ctx, x, y, w / 2, 0.14 * w, radGrad(ctx, x, y, w / 2, "#ffffff", "#dfe3ff00"));
      fillEllipse(ctx, x - 0.18 * w, y - 0.04 * w, 0.24 * w, 0.09 * w, radGrad(ctx, x - 0.18 * w, y - 0.04 * w, 0.24 * w, "#ffffffcc", "#dfe3ff00"));
      fillEllipse(ctx, x + 0.2 * w, y - 0.03 * w, 0.2 * w, 0.08 * w, radGrad(ctx, x + 0.2 * w, y - 0.03 * w, 0.2 * w, "#ffffffbb", "#dfe3ff00"));
      ctx.globalAlpha = 1;
      return;
    }

    const biome = look % 7;
    const shape = Math.floor(look / 7) % 5;
    const tier = Math.floor(look / 35) % 3;

    if (tier === 2) {
      const lx = x - 0.22 * w;
      const topY = y + 0.12 * w;
      const ly = topY + 14 * s;
      ctx.strokeStyle = "#e8d9b8aa";
      ctx.lineWidth = Math.max(1, 0.9 * s);
      ctx.beginPath();
      ctx.moveTo(lx, topY);
      ctx.lineTo(lx, ly - 5 * s);
      ctx.stroke();
      fillEllipse(ctx, lx, ly, 14 * s, 14 * s, radGrad(ctx, lx, ly, 14 * s, "#ffdc9a66", "#ffdc9a00"));
      fillEllipse(ctx, lx, ly, 3.2 * s, 4.4 * s, radGrad(ctx, lx, ly, 4.4 * s, "#fffdf2", "#ffd48a"));
    }

    BIOME_DRAWERS[biome](ctx, x, y, w, shape, s);

    if (tier === 1) {
      drawBiomeOrnament(ctx, biome, x, y, w, s);
    }

    if (kind === "spring") {
      ctx.strokeStyle = "#9ff5d8";
      ctx.lineWidth = 2.5 * s;
      for (const ring of [8, 16, 24]) {
        ctx.globalAlpha = 1 - ring / 32;
        ctx.beginPath();
        ctx.ellipse(x, y - 0.8 * ring * s, Math.max(1, (22 - 0.4 * ring) * s), 4 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (kind === "crumble") {
      ctx.strokeStyle = "#ff9d8a";
      ctx.lineWidth = 2.5 * s;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x - 8 * s, y - 6 * s);
      ctx.lineTo(x + 3 * s, y);
      ctx.lineTo(x - 5 * s, y + 7 * s);
      ctx.lineTo(x + 4 * s, y + 18 * s);
      ctx.stroke();
    }
  }

  // ---------- Home Background Canvas ----------
  class HomeSkyRenderer {
    constructor(canvas, stageEl) {
      this.cv = canvas;
      this.g = canvas.getContext("2d");
      this.stageEl = stageEl;
      this.still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.W = 1;
      this.H = 1;
      this.stage = { left: 0, top: 0, width: 0, height: 0 };
      this.stars = [];
      this.mist = [];
      this.skyGrad = null;
      this.raf = 0;
      this.ro = null;

      this.resize();
      if (this.still) this.draw(500);
      else this.raf = requestAnimationFrame((t) => this.loop(t));

      const onResize = () => {
        this.resize();
        if (this.still) this.draw(500);
      };
      this.ro = new ResizeObserver(onResize);
      this.ro.observe(this.cv);
      if (this.stageEl) this.ro.observe(this.stageEl);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(onResize);
      }
    }

    resize() {
      const rect = this.cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.W = Math.max(1, rect.width);
      this.H = Math.max(1, rect.height);
      this.cv.width = Math.round(this.W * dpr);
      this.cv.height = Math.round(this.H * dpr);
      this.g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const st = this.stageEl?.getBoundingClientRect();
      this.stage = st
        ? { left: st.left - rect.left, top: st.top - rect.top, width: st.width, height: st.height }
        : { left: 0, top: 0, width: this.W, height: this.H };

      this.stars = Array.from({ length: 70 }, () => [
        randRange(0, this.W),
        randRange(0, 0.65 * this.H),
        randRange(0.4, 1.2),
        randRange(0, 6)
      ]);

      const span = Math.max(this.W, 600);
      this.mist = [
        createMistLayer(3, 0.36 * this.H, 0.8 * span, 3, "#8e96cc", this.W),
        createMistLayer(4, 0.6 * this.H, 0.7 * span, 6, "#a6acd8", this.W),
        createMistLayer(4, 0.8 * this.H, 0.8 * span, 9, "#c3c6e6", this.W)
      ];
      this.skyGrad = linGrad(this.g, 0, 0, 0, this.H, ...HOME_SKY);
    }

    loop(ts) {
      this.draw(ts);
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }

    draw(ts) {
      const ctx = this.g;
      const t = this.still ? 0.5 : ts / 1000;
      const W = this.W;
      const H = this.H;

      ctx.fillStyle = this.skyGrad || HOME_SKY[0];
      ctx.fillRect(0, 0, W, H);

      for (const [sx, sy, sr, phase] of this.stars) {
        ctx.globalAlpha = 0.3 + 0.25 * Math.sin(t + phase);
        fillEllipse(ctx, sx, sy, sr, sr, "#fff");
      }
      ctx.globalAlpha = 1;

      const sw = this.stage.width;
      const sh = this.stage.height;
      const cx = this.stage.left + sw / 2;
      const m = Math.max(0.4, Math.min(1.8, sh / 220, sw / 230));

      drawMoon(ctx, cx, this.stage.top + 0.42 * sh, Math.max(10, Math.min(0.3 * sw, 0.34 * sh, 170)), t);
      drawMistLayer(ctx, this.mist[0], t, W);
      drawMonoliths(ctx, W, H);
      drawMistLayer(ctx, this.mist[1], t, W);

      const mainStoneY = this.stage.top + sh - 46 * m + 4 * Math.sin(0.8 * t);
      if (sh > 150) {
        drawHomeStone(ctx, cx - Math.min(0.38 * sw, 230 * m), this.stage.top + 0.34 * sh + 5 * Math.sin(0.7 * t + 2), 56 * m, t);
        drawHomeStone(ctx, cx + Math.min(0.38 * sw, 240 * m), this.stage.top + 0.6 * sh + 5 * Math.sin(0.9 * t + 4), 70 * m, t);
      }
      drawHomeStone(ctx, cx, mainStoneY, 150 * m, t);

      const hop = (1 - Math.cos(1.8 * t)) / 2;
      const jumpH = 10 * m + hop * Math.max(0, Math.min(sh - 170 * m, 34 * m));
      fillEllipse(ctx, cx, mainStoneY, 34 * m * (1 - 0.3 * hop), 6 * m * (1 - 0.3 * hop), "#10142c66");
      drawWandererModel(ctx, cx, mainStoneY - jumpH, m, t, hop, PALETTE_YOU);
      drawMistLayer(ctx, this.mist[2], t, W);

      for (let i = 0; i < 18; i++) {
        const fx = (137 * i + 26 * Math.sin(0.4 * t + i) + 4 * W) % W;
        const fy = H - ((t * (7 + (i % 5) * 3) + 91 * i) % H);
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(1.3 * t + i);
        fillEllipse(ctx, fx, fy, 7, 7, radGrad(ctx, fx, fy, 7, "#ffe9b8", "#ffe9b800"));
      }
      ctx.globalAlpha = 1;
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      this.ro?.disconnect();
    }
  }

  // ---------- Gameplay Canvas Renderer ----------
  class GameRenderer {
    constructor(canvas) {
      this.cv = canvas;
      this.g = canvas.getContext("2d", { alpha: false });
      this.still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.W = 1;
      this.H = 1;
      this.R = 1;
      this.scale = 1;
      this.colX = 0;
      this.viewH = 740;

      this.skies = [];
      this.stars = null;
      this.denseStars = null;
      this.aurora = null;
      this.nebula = null;
      this.zoneMist = new Map();
      this.moonImg = null;
      this.moonAt = { x: 0, y: 0, size: 0 };
      this.backMist = [];
      this.sprites = new Map();
      this.lightSprite = null;
      this.particles = [];
      this.trail = [];
    }

    resize() {
      const rect = this.cv.getBoundingClientRect();
      this.R = Math.min(window.devicePixelRatio || 1, 2);
      this.W = Math.max(1, rect.width);
      this.H = Math.max(1, rect.height);
      this.cv.width = Math.round(this.W * this.R);
      this.cv.height = Math.round(this.H * this.R);
      this.scale = this.W < this.H ? Math.min(this.W / 360, this.H / 600) : this.H / 740;
      this.colX = (this.W - 360 * this.scale) / 2;
      this.viewH = this.H / this.scale;
      this.sprites.clear();
      this.lightSprite = null;
      this.paintScenery();
    }

    toWorldX(clientX) {
      return (clientX - this.cv.getBoundingClientRect().left - this.colX) / this.scale;
    }

    screenX(wx) {
      return this.colX + wx * this.scale;
    }

    screenY(world, wy) {
      return this.H - (wy - world.cameraY) * this.scale;
    }

    metersFor(world) {
      return Math.max(0, (world.cameraY + 0.45 * world.viewH) / 10);
    }

    paintScenery() {
      const { W, H, R } = this;
      this.skies = ZONES.map((z) => {
        const [cv, ctx] = makeOffscreen(W * R, H * R);
        ctx.scale(R, R);
        ctx.fillStyle = linGrad(ctx, 0, 0, 0, H, ...z.sky);
        ctx.fillRect(0, 0, W, H);
        if (z.glow > 0) {
          ctx.save();
          ctx.globalAlpha = z.glow;
          ctx.translate(W / 2, 1.05 * H);
          ctx.scale(1, (0.5 * H) / (0.9 * W));
          fillEllipse(ctx, 0, 0, 0.9 * W, 0.9 * W, radGrad(ctx, 0, 0, 0.9 * W, "#ffd9a0cc", "#ffb48a55", "#ffb48a00"));
          ctx.restore();
        }
        return cv;
      });

      const makeStarfield = (count, maxR) => {
        const [cv, ctx] = makeOffscreen(W * R, H * R);
        ctx.scale(R, R);
        for (let i = 0; i < count; i++) {
          ctx.globalAlpha = randRange(0.25, 0.8);
          const r = randRange(0.4, maxR);
          const color = i % 9 === 0 ? "#ffe9c8" : i % 7 === 0 ? "#cfe0ff" : "#fff";
          fillEllipse(ctx, randRange(0, W), randRange(0, H), r, r, color);
        }
        return cv;
      };
      this.stars = makeStarfield(Math.round((W * H) / 5200), 1.2);
      this.denseStars = makeStarfield(Math.round((W * H) / 1400), 0.9);

      const [aurCv, aurCtx] = makeOffscreen(W * R, 0.7 * H * R);
      aurCtx.scale(R, R);
      try {
        aurCtx.filter = `blur(${Math.round(Math.max(6, W / 90))}px)`;
      } catch {}
      for (const [yf, amp, color, alpha, phase] of [
        [0.2, 0.06, "#7dffc4", 0.3, 0],
        [0.32, 0.08, "#5fd8ff", 0.22, 2],
        [0.44, 0.05, "#b2ff9e", 0.16, 4]
      ]) {
        for (let x = -8; x < W + 8; x += 8) {
          const base = 0.7 * H * yf + Math.sin(x / (0.22 * W) + phase) * H * amp;
          const height = H * (0.12 + 0.06 * Math.sin(x / (0.13 * W) + 1.7 * phase));
          aurCtx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(x / (0.09 * W) + phase));
          aurCtx.fillStyle = linGrad(aurCtx, 0, base - height, 0, base + 0.15 * height, `${color}00`, `${color}aa`, color, `${color}00`);
          aurCtx.fillRect(x, base - height, 9, 1.15 * height);
        }
      }
      aurCtx.filter = "none";
      this.aurora = aurCv;

      const [nebCv, nebCtx] = makeOffscreen(W * R, H * R);
      nebCtx.scale(R, R);
      for (const [px, py, rad, color] of [
        [0.25, 0.3, 0.45, "#7b5cff"],
        [0.75, 0.2, 0.4, "#ff6fb1"],
        [0.6, 0.55, 0.5, "#3fc6ff"],
        [0.2, 0.7, 0.35, "#b07bff"]
      ]) {
        const r = Math.max(W, H) * rad;
        fillEllipse(nebCtx, W * px, H * py, r, 0.6 * r, radGrad(nebCtx, W * px, H * py, r, `${color}2a`, `${color}10`, `${color}00`));
      }
      this.nebula = nebCv;

      const colW = 360 * this.scale;
      const moonR = Math.min(0.17 * colW, 0.09 * H, 90);
      const moonBox = 6 * moonR;
      const [mCv, mCtx] = makeOffscreen(moonBox * R, moonBox * R);
      mCtx.scale(R, R);
      drawMoon(mCtx, moonBox / 2, moonBox / 2, moonR, 3);
      this.moonImg = mCv;
      this.moonAt = { x: this.colX + 0.76 * colW, y: 0.2 * H, size: moonBox };

      const span = Math.max(W, 600);
      this.backMist = createMistLayer(3, 0.52 * H, 0.7 * span, 4, "#8e96cc", W);
      this.zoneMist.clear();
    }

    frontMist(zoneIdx) {
      let layer = this.zoneMist.get(zoneIdx);
      if (!layer) {
        layer = createMistLayer(4, 0.8 * this.H, 0.8 * Math.max(this.W, 600), 8, ZONES[zoneIdx].mist, this.W);
        this.zoneMist.set(zoneIdx, layer);
      }
      return layer;
    }

    spriteFor(plat) {
      const rw = 2 * Math.round(plat.w / 2);
      const key = `${plat.kind}:${rw}:${plat.look}`;
      const cached = this.sprites.get(key);
      if (cached) return cached;

      if (this.sprites.size > 160) this.sprites.clear();
      const s = this.scale;
      const sw = rw * s;
      const topPad = 30 * s;
      const boxW = sw + 16;
      const boxH = topPad + 0.55 * sw + 30 * s + 16;
      const [cv, ctx] = makeOffscreen(boxW * this.R, boxH * this.R);
      ctx.scale(this.R, this.R);
      const ax = boxW / 2;
      const ay = topPad + 8;
      paintPlatformSprite(ctx, plat.kind, ax, ay, sw, s, plat.look);
      const sprite = { img: cv, ax, ay, w: boxW, h: boxH };
      this.sprites.set(key, sprite);
      return sprite;
    }

    lightIcon() {
      if (this.lightSprite) return this.lightSprite;
      const s = this.scale;
      const size = 40 * s;
      const [cv, ctx] = makeOffscreen(size * this.R, size * this.R);
      ctx.scale(this.R, this.R);
      const c = size / 2;
      fillEllipse(ctx, c, c, 18 * s, 18 * s, radGrad(ctx, c, c, 18 * s, "#ffe9b8", "#ffe9b800"));
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.moveTo(c, c - 9 * s);
      ctx.lineTo(c + 6 * s, c);
      ctx.lineTo(c, c + 9 * s);
      ctx.lineTo(c - 6 * s, c);
      ctx.closePath();
      ctx.fill();
      this.lightSprite = { img: cv, ax: c, ay: c, w: size, h: size };
      return this.lightSprite;
    }

    addEffects(events) {
      if (this.still) return;
      for (const ev of events) {
        if (ev.type === "bounce") {
          if (ev.kind === "spring") this.burst(ev.x, ev.y + 4, 1, "ring", "#9ff5d8", 0, 0, 0.45, 14);
          else if (ev.kind === "crumble") this.burst(ev.x, ev.y - 4, 7, "dot", "#ff9d8a", 80, 40, 0.6, 2.2);
          else this.burst(ev.x, ev.y, 4, "dot", "#dfe3ff", 50, 30, 0.4, 1.6);
        } else if (ev.type === "light") {
          this.burst(ev.x, ev.y, 10, "dot", "#ffe9b8", 120, 60, 0.6, 2);
          this.burst(ev.x, ev.y, 1, "ring", "#f6dfae", 0, 0, 0.4, 10);
        }
      }
    }

    burst(x, y, count, kind, color, speedX, speedY, life, r) {
      for (let i = 0; i < count; i++) {
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + randRange(-0.3, 0.3);
        this.particles.push({
          kind,
          x,
          y,
          vx: Math.cos(ang) * speedX * randRange(0.5, 1),
          vy: Math.abs(Math.sin(ang)) * speedY + randRange(0, speedY),
          age: 0,
          life,
          r,
          color
        });
      }
      if (this.particles.length > 120) {
        this.particles.splice(0, this.particles.length - 120);
      }
    }

    clearEffects() {
      this.particles = [];
      this.trail = [];
    }

    drawWanderer(wx, sy, facing, vy, timeSec, palette) {
      const ctx = this.g;
      const s = this.scale;
      const jumpPhase = Math.max(0, Math.min(1, (vy + 130) / 650));
      ctx.save();
      ctx.translate(this.colX + wx * s, 0);
      ctx.scale(facing, 1);
      drawWandererModel(ctx, 0, sy, 0.42 * s, timeSec, jumpPhase, palette);
      ctx.restore();
    }

    draw(world, ts, dt, rivalPose = null) {
      const { g: ctx, W, H, R, scale } = this;
      const t = this.still ? 0.5 : ts / 1000;
      ctx.setTransform(R, 0, 0, R, 0, 0);

      const m = this.metersFor(world);
      const curIdx = zoneIndexForMeters(m);
      const nextZone = ZONES[curIdx + 1];
      const blend = nextZone
        ? { from: curIdx, to: curIdx + 1, k: Math.max(0, Math.min(1, (m - (nextZone.from - 40)) / 40)) }
        : { from: curIdx, to: curIdx, k: 0 };

      const zFrom = ZONES[blend.from];
      const zTo = ZONES[blend.to];
      const mix = (a, b) => a + (b - a) * blend.k;

      const skyFrom = this.skies[blend.from];
      if (skyFrom) ctx.drawImage(skyFrom, 0, 0, W, H);
      if (blend.k > 0 && this.skies[blend.to]) {
        ctx.globalAlpha = blend.k;
        ctx.drawImage(this.skies[blend.to], 0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      const neb = mix(zFrom.nebula, zTo.nebula);
      if (neb > 0 && this.nebula) {
        ctx.globalAlpha = neb;
        ctx.drawImage(this.nebula, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      const starAmt = mix(zFrom.stars, zTo.stars);
      const starScroll = ((world.cameraY * scale * 0.05) % H + H) % H;
      for (const [img, alpha] of [
        [this.stars, Math.min(1, starAmt)],
        [this.denseStars, Math.max(0, Math.min(1, starAmt - 1))]
      ]) {
        if (img && alpha > 0) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(img, 0, starScroll - H, W, H);
          ctx.drawImage(img, 0, starScroll, W, H);
        }
      }
      ctx.globalAlpha = 1;

      const aur = mix(zFrom.aurora, zTo.aurora);
      if (aur > 0 && this.aurora) {
        ctx.globalAlpha = aur * (0.75 + 0.25 * Math.sin(0.4 * t));
        const shift = 24 * Math.sin(0.15 * t);
        ctx.drawImage(this.aurora, shift - 24, 0, W + 48, 0.7 * H);
        ctx.globalAlpha = 1;
      }

      if (this.moonImg) {
        const ma = this.moonAt;
        const drop = Math.min(0.12 * H, world.cameraY * scale * 0.004);
        ctx.drawImage(this.moonImg, ma.x - ma.size / 2, ma.y - ma.size / 2 + drop, ma.size, ma.size);
      }

      drawMistLayer(ctx, this.backMist, t, W);

      const monoDrop = Math.max(0, world.cameraY * scale * 0.5);
      if (monoDrop < 0.5 * H) {
        ctx.save();
        ctx.translate(0, monoDrop);
        drawMonoliths(ctx, W, H);
        ctx.restore();
      }

      const sx = (wx) => this.colX + wx * scale;
      const sy = (wy) => H - (wy - world.cameraY) * scale;

      for (const p of world.platforms) {
        const py = sy(p.y);
        if (py < -60 || py > H + 80) continue;
        const sp = this.spriteFor(p);

        if (p.kind === "moving") {
          ctx.strokeStyle = "#f6dfae99";
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 6]);
          ctx.beginPath();
          ctx.moveTo(sx(p.baseX - p.range - p.w / 2), py);
          ctx.lineTo(sx(p.baseX + p.range + p.w / 2), py);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (p.brokenAt !== null) {
          const age = world.time - p.brokenAt;
          if (age > 0.8) continue;
          const fall = 450 * age * age * scale;
          ctx.globalAlpha = Math.max(0, 1 - age / 0.8);
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(sx(p.x) + side * age * 26 * scale, py + fall);
            ctx.rotate(side * age * 0.9);
            const half = sp.w / 2;
            const srcX = side < 0 ? 0 : half;
            ctx.drawImage(sp.img, srcX * R, 0, half * R, sp.h * R, side < 0 ? -sp.ax : 0, -sp.ay, half, sp.h);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
          continue;
        }

        if (p.usedAt !== null) {
          const age = world.time - p.usedAt;
          if (age > 0.5) continue;
          ctx.globalAlpha = Math.max(0, 1 - age / 0.5);
          const grow = 1 + 0.6 * age;
          ctx.drawImage(sp.img, sx(p.x) - sp.ax * grow, py - sp.ay * grow, sp.w * grow, sp.h * grow);
          ctx.globalAlpha = 1;
          continue;
        }

        ctx.drawImage(sp.img, sx(p.x) - sp.ax, py - sp.ay, sp.w, sp.h);
      }

      const lSprite = this.lightIcon();
      for (const light of world.lights) {
        if (light.takenAt !== null) {
          const age = world.time - light.takenAt;
          if (age > 0.4) continue;
          ctx.globalAlpha = 1 - age / 0.4;
          ctx.drawImage(lSprite.img, sx(light.x) - lSprite.ax, sy(light.y + 120 * age) - lSprite.ay, lSprite.w, lSprite.h);
          ctx.globalAlpha = 1;
          continue;
        }
        const ly = sy(light.y + 4 * Math.sin(2 * t + light.id));
        if (ly >= -40 && ly <= H + 40) {
          ctx.drawImage(lSprite.img, sx(light.x) - lSprite.ax, ly - lSprite.ay, lSprite.w, lSprite.h);
        }
      }

      const player = world.player;
      if (!this.still && player.alive && (world.echoStreak >= 2 || player.vy > 720)) {
        this.trail.push({ x: player.x, y: player.y + 18, age: 0, life: 0.28, cyan: player.vy > 720 });
        if (this.trail.length > 20) this.trail.shift();
      }
      for (const tr of this.trail) {
        tr.age += dt;
      }
      this.trail = this.trail.filter((tr) => tr.age < tr.life);
      for (const tr of this.trail) {
        const frac = 1 - tr.age / tr.life;
        ctx.globalAlpha = 0.28 * frac;
        const r = (10 + 8 * frac) * scale;
        fillEllipse(ctx, sx(tr.x), sy(tr.y), r, r * 1.4, tr.cyan ? "#9ff5d8" : "#f6dfae");
      }
      ctx.globalAlpha = 1;

      if (rivalPose) {
        ctx.globalAlpha = 0.55;
        this.drawWanderer(rivalPose.x, sy(rivalPose.y), rivalPose.facing, rivalPose.vy, t + 1.3, PALETTE_RIVAL);
        ctx.globalAlpha = 1;
      }

      if (player.alive || player.y > world.cameraY - 140) {
        if (world.echoStreak >= 2 && player.alive) {
          const haloR = (30 + 3 * Math.sin(5 * t)) * scale;
          const hy = sy(player.y + 22);
          fillEllipse(ctx, sx(player.x), hy, haloR, haloR, radGrad(ctx, sx(player.x), hy, haloR, "#9ff5d838", "#f6dfae16", "#f6dfae00"));
        }
        this.drawWanderer(player.x, sy(player.y), player.facing, player.vy, t, PALETTE_YOU);
      }

      for (const pt of this.particles) {
        pt.age += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy -= 300 * dt;
      }
      this.particles = this.particles.filter((pt) => pt.age < pt.life);

      for (const pt of this.particles) {
        const lifeFrac = pt.age / pt.life;
        ctx.globalAlpha = 1 - lifeFrac;
        if (pt.kind === "ring") {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(sx(pt.x), sy(pt.y), (pt.r + 30 * lifeFrac) * scale, (0.3 * pt.r + 8 * lifeFrac) * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          fillEllipse(ctx, sx(pt.x), sy(pt.y), pt.r * scale, pt.r * scale, pt.color);
        }
      }
      ctx.globalAlpha = 1;

      if (blend.k < 1) {
        ctx.globalAlpha = 1 - blend.k;
        drawMistLayer(ctx, this.frontMist(blend.from), t, W);
      }
      if (blend.k > 0) {
        ctx.globalAlpha = blend.k;
        drawMistLayer(ctx, this.frontMist(blend.to), t, W);
      }
      ctx.globalAlpha = 1;
    }
  }

  const legendCache = new Map();

  function renderLegendImage(kind) {
    if (legendCache.has(kind)) return legendCache.get(kind);
    const w = 88;
    const h = 48;
    const dpr = 2;
    const [cv, ctx] = makeOffscreen(w * dpr, h * dpr);
    ctx.scale(dpr, dpr);

    if (kind === "light") {
      const cx = w / 2;
      const cy = h / 2;
      fillEllipse(ctx, cx, cy, 18, 18, radGrad(ctx, cx, cy, 18, "#ffe9b8", "#ffe9b800"));
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 7, cy);
      ctx.closePath();
      ctx.fill();
    } else {
      const cx = w / 2;
      const cy = kind === "spring" ? 26 : 16;
      const sw = kind === "moving" ? 42 : 58;
      if (kind === "moving") {
        ctx.strokeStyle = "#f6dfae99";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(8, cy);
        ctx.lineTo(w - 8, cy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const look = kind === "spring" ? 2 : kind === "crumble" ? 0 : kind === "moving" ? 3 : 35;
      paintPlatformSprite(ctx, kind, cx, cy, sw, 0.85, look);
    }

    const url = cv.toDataURL("image/png");
    legendCache.set(kind, url);
    return url;
  }

  window.SkyHopRenderer = {
    HomeSkyRenderer,
    GameRenderer,
    renderLegendImage
  };
})();
