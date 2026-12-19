// Merry Christmas Cat & Tree — p5.js Edition (1280x720 -> 320x180 pixel-art)
const PW = 320, PH = 180;
const CX = 160, TX = 259;
const T_STAR = 2.6, T_HIT = 7.4, LOOP_DUR = 14.0;

let pg, bgPg, bodyPg, headPg, titlePg;
let roomStars = [], villageWins = [], chimneys = [], fairyLights = [];
let winSnow = [], roomSnow = [], hearts = [], titleSparkles = [];
let particles = [];
let tAccum = 0, prevT = 0, lastMs = 0, paused = false;
let audioCtx = null, soundOn = false, nextNoteIdx = 0;

const musicNotes = [
  [0.0, 523.25, 0.9], [0.5, 659.25, 0.9], [1.0, 783.99, 1.1],
  [1.6, 659.25, 0.8], [2.2, 587.33, 1.0], [2.8, 523.25, 1.2],
  [3.6, 587.33, 0.9], [4.2, 659.25, 0.9], [4.8, 698.46, 1.1],
  [5.5, 659.25, 0.8], [6.1, 587.33, 1.0], [6.8, 783.99, 1.3],
  [7.6, 880.00, 0.9], [8.2, 783.99, 0.8], [8.8, 698.46, 0.9],
  [9.4, 659.25, 1.0], [10.1, 587.33, 0.9], [10.7, 523.25, 1.1],
  [11.5, 659.25, 0.9], [12.1, 783.99, 1.0], [12.8, 523.25, 1.2]
];

function sm(x) {
  x = constrain(x, 0, 1);
  return x * x * (3 - 2 * x);
}

function bump(t, t0, w) {
  return exp(-pow((t - t0) / w, 2));
}

function catmull(keys, t) {
  let i = 0;
  for (let k = 0; k < keys.length - 1; k++) {
    if (t >= keys[k][0]) i = k;
  }
  const idx = (j) => keys[constrain(j, 0, keys.length - 1)][1];
  const p0 = idx(i - 1), p1 = idx(i), p2 = idx(i + 1), p3 = idx(i + 2);
  const dt = max(keys[min(i + 1, keys.length - 1)][0] - keys[i][0], 1e-4);
  const u = constrain((t - keys[i][0]) / dt, 0, 1);
  const u2 = u * u, u3 = u2 * u;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
  ];
}

function cometPos(t) {
  if (t < 0.05 || t > T_STAR + 0.05) return null;
  const keys = [
    [0.05, [28, 24]], [0.70, [78, 74]], [1.40, [148, 82]],
    [2.05, [212, 44]], [T_STAR, [TX, 17]]
  ];
  return catmull(keys, min(t, T_STAR));
}

function pawOffset(t) {
  const keys = [
    [0.0, [0, 0]], [6.1, [0, 0]], [6.7, [16, -14]], [7.15, [26, -22]],
    [7.4, [36, -26]], [7.85, [18, -14]], [8.5, [0, 0]], [14.0, [0, 0]]
  ];
  return catmull(keys, t);
}

function baubleAngle(t) {
  let a = 0.14 * sin(2.2 * t);
  if (t > T_HIT) {
    let k = t - T_HIT;
    a += 0.78 * exp(-k * 0.62) * sin(4.4 * k);
  }
  return a;
}

// --- WebAudio Procedural Sound ---
function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  soundOn = true;
}

function playCelesta(freq, dur, amp = 0.12) {
  if (!soundOn || !audioCtx) return;
  const now = audioCtx.currentTime;
  [1, 2, 3].forEach((mult, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * mult, now);
    const w = [0.7, 0.22, 0.08][idx] * amp;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(w, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur / (1 + idx * 0.4));
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur);
  });
}

function playChime() {
  if (!soundOn) return;
  [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => {
    setTimeout(() => playCelesta(f, 0.8, 0.13), i * 80);
  });
}

function playBell() {
  if (!soundOn || !audioCtx) return;
  [1567.98, 2349.32, 3135.96].forEach((f, i) => playCelesta(f, 0.6, 0.10 / (i + 1)));
}

function playMeow() {
  if (!soundOn || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(890, now + 0.18);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.38);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.39);
}

// --- Scene Pre-rendering ---
function setup() {
  let cnv = createCanvas(windowWidth, windowWidth * (9 / 16));
  if (height > windowHeight) resizeCanvas(windowHeight * (16 / 9), windowHeight);
  pixelDensity(1);
  noSmooth();

  pg = createGraphics(PW, PH);
  pg.pixelDensity(1);
  pg.noSmooth();

  buildStaticScene();
  buildSprites();
  lastMs = millis();
}

function windowResized() {
  let w = windowWidth, h = windowWidth * (9 / 16);
  if (h > windowHeight) { h = windowHeight; w = h * (16 / 9); }
  resizeCanvas(w, h);
}

function mousePressed() { initAudio(); }
function touchStarted() { initAudio(); }

function buildStaticScene() {
  randomSeed(77);
  bgPg = createGraphics(PW, PH);
  bgPg.pixelDensity(1);
  bgPg.noSmooth();
  bgPg.background(2, 2, 5);

  for (let i = 0; i < 55; i++) {
    roomStars.push([floor(random(4, PW - 4)), floor(random(4, 148)), random(TWO_PI), random(1.5, 4.0)]);
  }

  // Baseboard & Wooden Floor
  bgPg.noStroke();
  bgPg.fill(92, 58, 34); bgPg.rect(0, 153, PW, 3);
  bgPg.fill(125, 82, 48); bgPg.rect(0, 153, PW, 1);
  bgPg.fill(45, 26, 14); bgPg.rect(0, 156, PW, 1);

  bgPg.loadPixels();
  for (let yy = 0; yy < PH - 157; yy++) {
    for (let xx = 0; xx < PW; xx++) {
      let persp = (xx - PW * 0.5) / (1.0 + yy * 0.035);
      let plankId = floor(persp / 14.0);
      let seam = abs((((persp % 14) + 14) % 14) - 0.5) < 0.6 ? 0.55 : 1.0;
      let grain = sin(yy * 0.8 + plankId * 2.1) * 0.03;
      let shade = (0.85 + 0.12 * (((plankId % 3) + 3) % 3 - 1) + grain - 0.008 * yy) * seam;

      let dCat = hypot((xx - CX) * 0.7, yy - 8);
      let dTree = hypot((xx - TX) * 0.7, yy - 8);
      let glow = constrain(1 - dCat / 42, 0, 1) * 0.18 + constrain(1 - dTree / 52, 0, 1) * 0.24;

      let catSh = exp(-(pow((xx - CX) / 22, 2) + pow((yy - 14) / 5, 2))) * 0.35;
      let treeSh = exp(-(pow((xx - TX) / 36, 2) + pow((yy - 10) / 5, 2))) * 0.42;
      let sh = 1.0 - max(catSh, treeSh);

      let r = constrain((0.46 * shade + glow * 0.95) * sh, 0, 1) * 255;
      let g = constrain((0.28 * shade + glow * 0.70) * sh, 0, 1) * 255;
      let b = constrain((0.14 * shade + glow * 0.30) * sh, 0, 1) * 255;

      let idx = 4 * ((yy + 157) * PW + xx);
      bgPg.pixels[idx] = r; bgPg.pixels[idx + 1] = g;
      bgPg.pixels[idx + 2] = b; bgPg.pixels[idx + 3] = 255;
    }
  }
  bgPg.updatePixels();

  // 6-Pane Window
  const wx0 = 18, wy0 = 14, wx1 = 100, wy1 = 130;
  for (let wy = wy0 + 4; wy < wy1 - 3; wy++) {
    let ty = (wy - wy0) / (wy1 - wy0);
    bgPg.fill(14 + 26 * ty, 24 + 42 * ty, 68 + 65 * ty);
    bgPg.rect(wx0 + 4, wy, wx1 - wx0 - 8, 1);
  }

  const houses = [
    [22, 108, 16, [64, 62, 92]], [36, 104, 18, [76, 70, 102]],
    [52, 100, 16, [58, 56, 86]], [67, 106, 15, [72, 66, 98]],
    [80, 102, 17, [62, 60, 90]]
  ];
  for (let [hx, hy, hw, hcol] of houses) {
    bgPg.fill(hcol[0], hcol[1], hcol[2]);
    bgPg.rect(hx, hy, hw, wy1 - 4 - hy);
    bgPg.fill(215, 225, 242);
    bgPg.triangle(hx - 2, hy, hx + floor(hw / 2), hy - 9, hx + hw + 2, hy);
    let cxCh = hx + hw - 4;
    bgPg.fill(95, 75, 85);
    bgPg.rect(cxCh - 1, hy - 7, 3, 5);
    chimneys.push([cxCh, hy - 8]);
    for (let wyH = hy + 4; wyH < wy1 - 8; wyH += 6) {
      for (let wxH = hx + 3; wxH < hx + hw - 4; wxH += 5) {
        if (random() < 0.68) villageWins.push([wxH, wyH, random(TWO_PI)]);
      }
    }
  }

  let midX = floor((wx0 + wx1) / 2);
  let pyBars = [wy0 + 3, wy0 + floor((wy1 - wy0) / 3), wy0 + floor(2 * (wy1 - wy0) / 3), wy1 - 3];
  bgPg.fill(210, 222, 242);
  for (let i = 1; i < pyBars.length; i++) {
    bgPg.rect(wx0 + 4, pyBars[i] - 2, wx1 - wx0 - 8, 2);
  }
  bgPg.noFill(); bgPg.stroke(105, 62, 34); bgPg.strokeWeight(4);
  bgPg.rect(wx0 + 1, wy0 + 1, wx1 - wx0 - 2, wy1 - wy0 - 2);
  bgPg.noStroke(); bgPg.fill(115, 68, 38);
  bgPg.rect(midX - 1, wy0 + 3, 3, wy1 - wy0 - 6);
  for (let i = 1; i < pyBars.length - 1; i++) bgPg.rect(wx0 + 3, pyBars[i] - 1, wx1 - wx0 - 6, 3);
  bgPg.fill(125, 76, 44); bgPg.rect(wx0 - 3, wy1 - 2, wx1 - wx0 + 6, 5);
  bgPg.fill(158, 102, 62); bgPg.rect(wx0 - 3, wy1 - 2, wx1 - wx0 + 6, 1);

  // Christmas Tree
  bgPg.fill(82, 48, 26); bgPg.rect(TX - 5, 152, 10, 13);
  for (let tier = 0; tier < 13; tier++) {
    let frac = tier / 12.0;
    let y0 = 24 + frac * 112, y1 = y0 + 20, hw = 7 + frac * 42;
    bgPg.fill(18, 68 + (tier % 2) * 10, 34);
    bgPg.triangle(TX, y0, TX - hw, y1, TX + hw, y1);
    bgPg.fill(30, 102 + (tier % 2) * 14, 48);
    bgPg.triangle(TX, y0 + 2, TX - hw * 0.78, y1 - 2, TX + hw * 0.78, y1 - 2);
  }

  // Tinsel & Ornaments
  bgPg.stroke(235, 192, 68); bgPg.strokeWeight(1); bgPg.noFill();
  for (let k = 0; k < 7; k++) {
    let yk = 38 + k * 16, hw = 7 + (yk - 24) * 0.34;
    bgPg.beginShape();
    for (let s = -0.9; s <= 0.91; s += 0.14) {
      bgPg.vertex(TX + s * hw, yk + 4 * (1 - s * s) + s * 3);
    }
    bgPg.endShape();
  }
  bgPg.noStroke();
  const ornCols = [[218, 42, 46], [52, 178, 236], [242, 198, 60]];
  for (let k = 0; k < 28; k++) {
    let frac = random(0.14, 0.94);
    let oy = floor(26 + frac * 124), ox = floor(TX + random(-frac * 36, frac * 36));
    let c = ornCols[k % 3];
    bgPg.fill(c[0], c[1], c[2]); bgPg.ellipse(ox, oy, 5, 5);
    bgPg.fill(255, 250, 220); bgPg.rect(ox - 1, oy - 1, 1, 1);
  }

  // Gifts under tree
  bgPg.fill(205, 34, 42); bgPg.rect(244, 158, 14, 11);
  bgPg.fill(242, 200, 68); bgPg.rect(250, 158, 2, 11); bgPg.rect(244, 163, 14, 2);
  bgPg.fill(218, 172, 58); bgPg.rect(272, 160, 12, 9);
  bgPg.fill(205, 34, 42); bgPg.rect(277, 160, 2, 9); bgPg.rect(272, 164, 12, 2);
  bgPg.fill(224, 178, 56); bgPg.ellipse(237, 164, 7, 7);
  bgPg.fill(196, 32, 38); bgPg.ellipse(266, 165, 7, 7);

  const lPal = [[255, 80, 80], [255, 230, 90], [80, 225, 255], [255, 130, 240]];
  for (let k = 0; k < 56; k++) {
    let f = random(0.08, 0.96);
    fairyLights.push([floor(TX + random(-f * 38, f * 38)), floor(24 + f * 128), lPal[k % 4], random(TWO_PI), random(2.2, 4.8)]);
  }

  for (let i = 0; i < 36; i++) winSnow.push([random(22, 96), random(18, 126), random(4, 10), random(TWO_PI)]);
  for (let i = 0; i < 65; i++) roomSnow.push([random(PW), random(PH), random(7, 19), random(TWO_PI)]);
  for (let i = 0; i < 6; i++) hearts.push([random(124, 196), random(74, 96), random(TWO_PI)]);
  titleSparkles = [[108, 28, 0.0], [118, 52, 1.4], [195, 22, 2.5], [206, 46, 3.8], [156, 12, 4.9], [126, 14, 2.1], [186, 62, 5.2], [218, 34, 0.9]];
}

function buildSprites() {
  // Body Sprite (56x62)
  bodyPg = createGraphics(56, 62);
  bodyPg.pixelDensity(1); bodyPg.noSmooth();
  let bc = 28;
  bodyPg.stroke(65, 68, 74); bodyPg.fill(134, 138, 146);
  bodyPg.ellipse(bc, 28, 36, 44);
  bodyPg.noStroke(); bodyPg.fill(224, 224, 228);
  bodyPg.ellipse(bc, 30, 18, 32);
  bodyPg.stroke(78, 82, 90); bodyPg.strokeWeight(2);
for (let sy of new Array(18, 26, 34, 41)) {
    bodyPg.line(bc - 16, sy, bc - 10, sy + 2);
    bodyPg.line(bc + 16, sy, bc + 10, sy + 2);
  }
  bodyPg.noStroke(); bodyPg.fill(148, 152, 160);
  bodyPg.rect(bc - 12, 22, 8, 26); bodyPg.rect(bc + 4, 22, 8, 26);
  bodyPg.stroke(90, 92, 98); bodyPg.strokeWeight(1); bodyPg.fill(238, 238, 242);
  bodyPg.ellipse(bc - 8, 48, 10, 7); bodyPg.ellipse(bc + 8, 48, 10, 7);
  bodyPg.stroke(196, 28, 36); bodyPg.strokeWeight(2); bodyPg.line(bc - 12, 9, bc + 12, 9);
  bodyPg.stroke(120, 16, 22); bodyPg.strokeWeight(1); bodyPg.fill(216, 32, 42);
  bodyPg.triangle(bc, 11, bc - 10, 6, bc - 10, 16);
  bodyPg.triangle(bc, 11, bc + 10, 6, bc + 10, 16);
  bodyPg.noStroke(); bodyPg.fill(245, 48, 56); bodyPg.ellipse(bc, 11, 6, 5);

  // Head Sprite (54x48)
  headPg = createGraphics(54, 48);
  headPg.pixelDensity(1); headPg.noSmooth();
  let hc = 27;
  for (let sd of [-1, 1]) {
    headPg.stroke(65, 68, 74); headPg.fill(138, 142, 150);
    headPg.triangle(hc + sd * 6, 18, hc + sd * 17, 2, hc + sd * 17, 24);
    headPg.noStroke(); headPg.fill(226, 138, 158);
    headPg.triangle(hc + sd * 9, 17, hc + sd * 15, 7, hc + sd * 15, 22);
  }
  headPg.stroke(65, 68, 74); headPg.fill(156, 160, 168);
  headPg.ellipse(hc, 27, 36, 31);
  headPg.stroke(80, 84, 92); headPg.strokeWeight(2);
  for (let sxt of [-4, 0, 4]) headPg.line(hc + sxt, 14, hc + sxt, 21);
  headPg.noStroke(); headPg.fill(242, 242, 246); headPg.ellipse(hc, 35, 18, 11);
  headPg.fill(242, 132, 152); headPg.triangle(hc - 2, 31, hc + 2, 31, hc, 34);
  headPg.stroke(235, 238, 245, 220); headPg.strokeWeight(1);
  for (let sd of [-1, 1]) {
for (let wy of new Array(31, 34, 37)) headPg.line(hc + sd * 8, wy, hc + sd * 24, wy + (wy - 34));
  }

  // Title Banner
  titlePg = createGraphics(PW, PH);
  titlePg.pixelDensity(1); titlePg.noSmooth();
  titlePg.textAlign(CENTER, TOP);
  titlePg.textFont('Georgia');
  titlePg.textStyle(BOLD);
  titlePg.fill(255, 175, 45, 90);
  titlePg.textSize(21); titlePg.text("Merry", PW / 2 + 1, 17);
  titlePg.textSize(20); titlePg.text("Christmas", PW / 2 + 1, 41);
  titlePg.fill(255, 222, 110);
  titlePg.textSize(21); titlePg.text("Merry", PW / 2, 16);
  titlePg.textSize(20); titlePg.text("Christmas", PW / 2, 40);
}

function drawSparkle(g, x, y, r, col) {
  x = round(x); y = round(y);
  g.noStroke();
  let alpha = col[3] !== undefined ? col[3] : 255;
  g.fill(col[0], col[1], col[2], alpha);
  g.rect(x, y, 1, 1);
  for (let ds = 1; ds <= r; ds++) {
    let a = (1 - ds / (r + 1)) * alpha;
    g.fill(col[0], col[1], col[2], a);
    g.rect(x + ds, y, 1, 1); g.rect(x - ds, y, 1, 1);
    g.rect(x, y + ds, 1, 1); g.rect(x, y - ds, 1, 1);
  }
}

function burstParticles(x, y, n, speed, life) {
  const cols = [[255, 230, 90], [255, 140, 200], [140, 235, 255], [255, 255, 215]];
  for (let k = 0; k < n; k++) {
    let ang = random(TWO_PI), spd = random(speed * 0.3, speed);
    particles.push({
      x: x, y: y, vx: cos(ang) * spd, vy: sin(ang) * spd - 6,
      col: cols[k % 4], life: random(life * 0.6, life), maxLife: life, grav: 22
    });
  }
}

function hypot(a, b) { return sqrt(a * a + b * b); }

function draw() {
  let now = millis();
  let dt = min((now - lastMs) / 1000.0, 0.05);
  lastMs = now;

  if (!paused) {
    prevT = tAccum;
    tAccum += dt;
    if (tAccum >= LOOP_DUR) {
      tAccum %= LOOP_DUR;
      nextNoteIdx = 0;
    }
    if (prevT < T_STAR && tAccum >= T_STAR) {
      playChime();
      burstParticles(TX, 17, 45, 42, 1.1);
    }
    if (prevT < 3.4 && tAccum >= 3.4) playMeow();
    if (prevT < T_HIT && tAccum >= T_HIT) {
      playBell(); playMeow();
      burstParticles(224, 138, 32, 34, 0.85);
    }
    while (nextNoteIdx < musicNotes.length && tAccum >= musicNotes[nextNoteIdx][0]) {
      let f = musicNotes[nextNoteIdx][1];
      let d = musicNotes[nextNoteIdx][2];
      nextNoteIdx++;
      playCelesta(f, d, 0.10);
    }
  }

  let t = tAccum;
  pg.image(bgPg, 0, 0);
  pg.noStroke();

  // 1. Warm tree halo
  if (t >= T_STAR) {
    let k = sm((t - T_STAR) / 0.8) * (0.85 + 0.15 * sin(t * 2.5));
    pg.blendMode(ADD);
    pg.fill(255, 200, 75, 28 * k);
    pg.ellipse(TX, 95, 110, 136);
    pg.blendMode(BLEND);
  }

  // 2. Room stars
  for (let [sx, sy, sp, sf] of roomStars) {
    let b = (0.35 + 0.65 * (0.5 + 0.5 * sin(t * sf + sp))) * 215;
    pg.fill(b, b, b + 20); pg.rect(sx, sy, 1, 1);
  }

  // 3. Chimney smoke & village windows
  for (let i = 0; i < chimneys.length; i++) {
    let [cxc, cyc] = chimneys[i];
    for (let p = 0; p < 3; p++) {
      let age = (t * 0.45 + p * 0.33 + i * 0.17) % 1.0;
      let sxs = round(cxc + sin(age * 5 + i) * 2.5);
      let sys = round(cyc - age * 14);
      if (sys >= 18 && sys < 126 && sxs >= 22 && sxs < 96) {
        pg.fill(210, 220, 240, (1 - age) * 90);
        pg.rect(sxs, sys, 1, 1);
      }
    }
  }
  for (let [wx, wy, wp] of villageWins) {
    let gw = 0.5 + 0.5 * sin(t * 0.9 + sin(t * 1.3 + wp));
    pg.fill(lerp(61, 250, gw), lerp(61, 209, gw), lerp(92, 102, gw));
    pg.rect(wx, wy, 3, 3);
  }

  // 4. Window snow
  pg.fill(220, 230, 255, 190);
  for (let ws of winSnow) {
    let wyi = floor(18 + ((ws[1] - 18 + t * ws[2]) % 108));
    let wxi = floor(22 + (((ws[0] - 22 + 2.5 * sin(t * 0.7 + ws[3])) % 74 + 74) % 74));
    pg.rect(wxi, wyi, 1, 1);
  }

  // 5. Merry Christmas Banner
  let tk = sm((t - 0.8) / 1.2);
  if (tk > 0) {
    pg.tint(255, 255 * tk);
    pg.image(titlePg, 0, 0);
    pg.noTint();
  }

  // 6. Comet
  let p0 = cometPos(t);
  if (p0) {
    const pastel = [[255, 224, 115], [255, 140, 200], [140, 235, 255], [190, 255, 165]];
    if (t < T_STAR && !paused) {
      particles.push({
        x: p0[0], y: p0[1], vx: random(-12, 12), vy: random(-12, 12),
        col: pastel[floor(t * 20) % 4], life: 0.65, maxLife: 0.65, grav: 14
      });
    }
    for (let k = 14; k >= 1; k--) {
      let q = cometPos(t - k * 0.018);
      if (q) {
        let a = (1 - k / 15) * 215;
        let c = pastel[k % 4];
        drawSparkle(pg, q[0], q[1], 2, [c[0], c[1], c[2], a]);
      }
    }
    drawSparkle(pg, p0[0], p0[1], 4, [255, 250, 200, 255]);
  }

  // 7. Treetop Star & Fairy Lights
  let starK = t >= T_STAR ? sm((t - T_STAR) / 0.45) : 0.35;
  let twk = 0.82 + 0.18 * sin(t * 4.5);
  drawSparkle(pg, TX, 17, floor(6 * starK) + 2, [255, 230 * twk, 102, 255 * starK]);
  pg.fill(242, 198, 64, 255 * starK);
  for (let [dx, dy] of [[-3,-3],[3,-3],[-3,3],[3,3],[-2,-2],[2,-2],[-2,2],[2,2]]) {
    pg.rect(TX + dx, 17 + dy, 1, 1);
  }

  for (let [lx, ly, lcol, lp, lf] of fairyLights) {
    let tOn = t - T_STAR - (ly - 24) / 110.0;
    let b = (t < T_STAR || tOn <= 0) ? 0.2 : (0.4 + 0.6 * pow(sin(t * lf + lp), 2));
    pg.fill(lcol[0] * (0.3 + 0.95 * b), lcol[1] * (0.3 + 0.95 * b), lcol[2] * (0.3 + 0.95 * b));
    pg.rect(lx, ly, 1, 1);
  }

  // Swinging Bauble
  let ang = baubleAngle(t);
  let bx = round(224 + sin(ang) * 12), by = round(128 + cos(ang) * 12);
  pg.stroke(204, 209, 219); pg.line(224, 126, bx, by); pg.noStroke();
  pg.fill(224, 36, 46); pg.ellipse(bx, by, 9, 9);
  pg.fill(242, 209, 82); pg.rect(bx - 4, by, 9, 1);
  pg.fill(255, 240, 204); pg.rect(bx - 2, by - 2, 1, 1);

  // 8. S-wave Tail
  for (let i = 0; i < 20; i++) {
    let u = i / 19.0;
    let wave = sin(t * 2.6 - u * 3.4) * (1.2 + 2.2 * u);
    let txp = round(CX + 14 + u * 30);
    let typ = round(160 + 5 * sin(u * 2.8) + wave);
    pg.fill(i % 3 === 0 ? 92 : 158, i % 3 === 0 ? 97 : 163, i % 3 === 0 ? 107 : 173);
    pg.ellipse(txp, typ, 5, 5);
  }

  // 9. Cat Body, Bell, Head, Arm & Eyes
  let breath = sin(t * 2.4) * 0.8 + bump(t, T_HIT, 0.18) * 1.2;
  let bodyY = round(118 - breath * 0.5);
  pg.image(bodyPg, CX - 28, bodyY);

  let bellDx = round(sin(t * 6.0) * (1.5 * bump(t, T_HIT, 0.6) + 0.3));
  let bxj = CX + bellDx, byj = bodyY + 18;
  pg.fill(245, 198, 72); pg.ellipse(bxj, byj, 7, 7);
  pg.fill(220, 36, 40); pg.ellipse(bxj, byj, 5, 5);
  pg.fill(255, 245, 204); pg.rect(bxj - 1, byj - 1, 1, 1);

  let tilt = 3.5 * sin(t * 1.2) + 5.0 * sm((t - 5.2) / 0.8) * (1.0 - sm((t - 8.6) / 0.8));
  let headY = round(81 - breath);
  pg.push();
  pg.translate(CX, headY + 24);
  pg.rotate(radians(tilt));
  pg.image(headPg, -27, -24);
  pg.pop();

  // Reaching Paw
  let [pdx, pdy] = pawOffset(t);
  if (abs(pdx) > 1 || abs(pdy) > 1) {
    let pxEnd = CX + 8 + pdx, pyEnd = 164 + pdy;
    pg.fill(148, 153, 163);
    for (let s = 0; s < 10; s++) {
      let u = s / 9.0;
      pg.ellipse(round(CX + 10 + (pxEnd - (CX + 10)) * u), round(138 + (pyEnd - 138) * u), 5, 5);
    }
    let pxi = round(pxEnd), pyi = round(pyEnd);
    pg.fill(240, 240, 245); pg.ellipse(pxi, pyi, 9, 9);
    pg.fill(245, 140, 166); pg.rect(pxi - 1, pyi - 1, 3, 2);
  }

  // Emerald Eyes
  let blink = (t > 3.75 && t < 3.92) || (t > 10.5 && t < 10.65);
  let wink = (t > 7.4 && t < 7.85);
  let gazeX = (t > 5.4 && t < 8.4) ? 1 : ((t > 0.5 && t < 2.2) ? -1 : 0);
  let ey = headY + 27;
  let eyeXs = [CX - 8, CX + 8];
  for (let idx = 0; idx < 2; idx++) {
    let ex = eyeXs[idx];
    if (blink || (wink && idx === 1)) {
      pg.fill(56, 61, 71); pg.rect(ex - 3, ey, 7, 1);
    } else {
      pg.fill(30, 173, 82); pg.rect(ex - 3, ey - 2, 7, 5);
      pg.fill(46, 230, 112); pg.rect(ex - 2, ey - 1, 5, 3);
      pg.fill(20, 25, 23); pg.rect(ex - 3, ey - 2, 7, 1);
      pg.fill(10, 15, 13); pg.rect(ex + gazeX, ey - 1, 1, 3);
      pg.fill(255); pg.rect(ex + 1, ey - 1, 1, 1);
    }
  }

  // 10. Floating Hearts
  if (t > 8.4) {
    let hk = sm((t - 8.4) / 0.8);
    pg.fill(255, 117, 173, 216 * hk);
    let hPts = [-1,-1, 1,-1, -2,0, -1,0, 0,0, 1,0, 2,0, -1,1, 0,1, 1,1, 0,2];
    for (let i = 0; i < hearts.length; i++) {
      let hx = hearts[i][0], hy = hearts[i][1], hp = hearts[i][2];
      let cyh = round(hy - (t - 8.4) * 5.0);
      let cxh = round(hx + 3.0 * sin(t * 2.2 + hp));
      if (cyh >= 4 && cyh < PH - 4) {
        for (let j = 0; j < hPts.length; j += 2) {
          pg.rect(cxh + hPts[j], cyh + hPts[j + 1], 1, 1);
        }
      }
    }
  }

  // 11. Title Sparkles
  for (let i = 0; i < titleSparkles.length; i++) {
    let sx = titleSparkles[i][0], sy = titleSparkles[i][1], sp = titleSparkles[i][2];
    let b = 0.4 + 0.6 * (0.5 + 0.5 * sin(t * 3.6 + sp));
    drawSparkle(pg, sx, sy, 3, [255, 220, 90, 255 * b]);
  }

  // 12. Foreground Snow & Particles
  pg.fill(255, 255, 255, 215);
  let wind = 4.5 * sin(t * 0.55);
  for (let i = 0; i < roomSnow.length; i++) {
    let rs = roomSnow[i];
    let ryi = floor((rs[1] + t * rs[2]) % PH);
    let rxi = floor((((rs[0] + wind + 3.0 * sin(t * 0.6 + rs[3])) % PW) + PW) % PW);
    pg.rect(rxi, ryi, 1, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    if (!paused) {
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    let a = constrain(p.life / p.maxLife, 0, 1) * 255;
    pg.fill(p.col[0], p.col[1], p.col[2], a);
    pg.rect(round(p.x), round(p.y), 1, 1);
  }

  // Scale crisp pixel-art canvas to full screen
  image(pg, 0, 0, width, height);
}
