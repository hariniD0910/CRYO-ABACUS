/**
 * EnvironmentRenderer
 * Renders the dreamy, mysterious, magical frozen fantasy forest atmosphere
 * for CRYO ABACUS - FROZEN DIMENSION.
 *
 * Layers (back to front):
 * 1. Twilight sky & warm golden sunbeams
 * 2. Distant ancient ruins & misty mountain silhouettes
 * 3. Cascading waterfall & misty basin
 * 4. Midground snow banks, wooden bridge, glowing blue crystals & magical flowers
 * 5. Giant framing trees with frost-laden branches
 * 6. Drifting mist & floating light particles
 */
export class EnvironmentRenderer {
  constructor() {
    this.time = 0;
    this.realmId = 1;
    this.particlesEnabled = true;
    this.particles = this._createParticles(85);
    this.mistBands = this._createMistBands(5);
    this.waterfallDrops = this._createWaterfallDrops(60);
  }

  setRealm(realmId) {
    this.realmId = Number(realmId) || 1;
  }

  _createParticles(count) {
    const items = [];
    for (let i = 0; i < count; i++) {
      items.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.008 - Math.random() * 0.018,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.35, // Mix of warm sunlight motes & cryo-cyan motes
      });
    }
    return items;
  }

  _createMistBands(count) {
    const bands = [];
    for (let i = 0; i < count; i++) {
      bands.push({
        x: Math.random(),
        y: 0.55 + i * 0.08,
        width: 0.45 + Math.random() * 0.35,
        height: 0.08 + Math.random() * 0.06,
        speed: 0.006 + Math.random() * 0.008,
        alpha: 0.06 + Math.random() * 0.06,
      });
    }
    return bands;
  }

  _createWaterfallDrops(count) {
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        offset: Math.random(),
        xJitter: (Math.random() - 0.5) * 0.035,
        speed: 0.35 + Math.random() * 0.25,
        len: 8 + Math.random() * 14,
      });
    }
    return drops;
  }

  update(dt) {
    this.time += dt;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 2.2;
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = Math.random();
      }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
    }

    for (const m of this.mistBands) {
      m.x += m.speed * dt;
      if (m.x > 1.3) m.x = -0.4;
    }

    for (const d of this.waterfallDrops) {
      d.offset = (d.offset + d.speed * dt) % 1;
    }
  }

  render(ctx, width, height) {
    switch (this.realmId) {
      case 2:
        this._renderCrystalRuins(ctx, width, height);
        break;
      case 3:
        this._renderWhisperingWood(ctx, width, height);
        break;
      case 4:
        this._renderFloatingGardens(ctx, width, height);
        break;
      case 5:
        this._renderAncientSanctuary(ctx, width, height);
        break;
      case 1:
      default:
        this._drawSkyAndSunbeams(ctx, width, height);
        this._drawDistantRuins(ctx, width, height);
        this._drawWaterfallAndCliff(ctx, width, height);
        this._drawTerrainAndStream(ctx, width, height);
        this._drawWoodenBridge(ctx, width, height);
        this._drawGlowingCrystals(ctx, width, height);
        this._drawMagicalFlowers(ctx, width, height);
        this._drawFramingTrees(ctx, width, height);
        break;
    }
    this._drawMist(ctx, width, height);
    if (this.particlesEnabled) {
      this._drawParticles(ctx, width, height);
    }
  }

  _drawSkyAndSunbeams(ctx, w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    sky.addColorStop(0, '#071122');
    sky.addColorStop(0.45, '#0e243d');
    sky.addColorStop(0.8, '#1a3b57');
    sky.addColorStop(1, '#27536b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Warm golden sun glow breaking through upper-left canopy
    const sunX = w * 0.24;
    const sunY = h * 0.14;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, w * 0.45);
    sunGlow.addColorStop(0, 'rgba(255, 224, 150, 0.42)');
    sunGlow.addColorStop(0.25, 'rgba(255, 193, 112, 0.18)');
    sunGlow.addColorStop(0.6, 'rgba(110, 195, 230, 0.06)');
    sunGlow.addColorStop(1, 'rgba(7, 17, 34, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    // Volumetric warm sunbeams
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const beams = [
      { angle: 0.36, width: 0.11, alpha: 0.08 },
      { angle: 0.48, width: 0.16, alpha: 0.06 },
      { angle: 0.62, width: 0.09, alpha: 0.07 },
    ];
    for (const b of beams) {
      const shimmer = 0.85 + Math.sin(this.time * 0.7 + b.angle * 10) * 0.15;
      const grad = ctx.createLinearGradient(sunX, sunY, sunX + w * 0.55, h * 0.9);
      grad.addColorStop(0, `rgba(255, 218, 145, ${b.alpha * shimmer})`);
      grad.addColorStop(1, 'rgba(255, 218, 145, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX + Math.cos(b.angle - b.width) * w, sunY + Math.sin(b.angle - b.width) * w);
      ctx.lineTo(sunX + Math.cos(b.angle + b.width) * w, sunY + Math.sin(b.angle + b.width) * w);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawDistantRuins(ctx, w, h) {
    // Misty distant ridge
    ctx.fillStyle = '#10283e';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.25, h * 0.5, w * 0.5, h * 0.58);
    ctx.quadraticCurveTo(w * 0.75, h * 0.48, w, h * 0.6);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Ancient stone temple / archways on the left-center ridge
    const rx = w * 0.34;
    const ry = h * 0.53;
    ctx.fillStyle = 'rgba(22, 46, 70, 0.88)';
    const pillars = [
      { x: -58, h: 72, w: 14 },
      { x: -24, h: 86, w: 15 },
      { x: 14, h: 84, w: 15 },
      { x: 48, h: 64, w: 14 },
    ];
    for (const p of pillars) {
      ctx.fillRect(rx + p.x, ry - p.h, p.w, p.h);
      // Snow cap on pillar
      ctx.fillStyle = 'rgba(195, 232, 255, 0.35)';
      ctx.fillRect(rx + p.x - 1, ry - p.h - 3, p.w + 2, 5);
      ctx.fillStyle = 'rgba(22, 46, 70, 0.88)';
    }

    // Broken lintel & arch
    ctx.fillRect(rx - 62, ry - 78, 56, 10);
    ctx.beginPath();
    ctx.arc(rx + 2, ry - 82, 24, Math.PI, 0);
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(22, 46, 70, 0.88)';
    ctx.stroke();

    // Subtle glowing rune on central pillar
    const runePulse = 0.45 + Math.sin(this.time * 1.8) * 0.25;
    ctx.fillStyle = `rgba(110, 235, 255, ${runePulse})`;
    ctx.fillRect(rx - 18, ry - 48, 3, 12);
    ctx.fillRect(rx + 20, ry - 52, 3, 10);
  }

  _drawWaterfallAndCliff(ctx, w, h) {
    // Rocky cliff on right-center
    const cx = w * 0.68;
    const cy = h * 0.42;
    ctx.fillStyle = '#0d2034';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.12, h * 0.72);
    ctx.lineTo(cx - w * 0.06, cy);
    ctx.lineTo(cx + w * 0.14, cy + h * 0.04);
    ctx.lineTo(cx + w * 0.22, h * 0.75);
    ctx.closePath();
    ctx.fill();

    // Waterfall column
    const wfX = cx + w * 0.01;
    const wfW = w * 0.055;
    const wfTop = cy + h * 0.02;
    const wfBottom = h * 0.72;

    const wfGrad = ctx.createLinearGradient(wfX, wfTop, wfX, wfBottom);
    wfGrad.addColorStop(0, 'rgba(165, 238, 255, 0.75)');
    wfGrad.addColorStop(0.6, 'rgba(96, 205, 245, 0.55)');
    wfGrad.addColorStop(1, 'rgba(210, 245, 255, 0.8)');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(wfX, wfTop, wfW, wfBottom - wfTop);

    // Animated falling water streaks
    ctx.strokeStyle = 'rgba(235, 252, 255, 0.65)';
    ctx.lineWidth = 1.6;
    for (const d of this.waterfallDrops) {
      const y = wfTop + d.offset * (wfBottom - wfTop);
      const x = wfX + wfW * 0.5 + d.xJitter * w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(y + d.len, wfBottom));
      ctx.stroke();
    }

    // Waterfall splash mist at base
    const splash = ctx.createRadialGradient(
      wfX + wfW * 0.5,
      wfBottom,
      4,
      wfX + wfW * 0.5,
      wfBottom,
      wfW * 1.9
    );
    splash.addColorStop(0, 'rgba(210, 245, 255, 0.45)');
    splash.addColorStop(1, 'rgba(210, 245, 255, 0)');
    ctx.fillStyle = splash;
    ctx.beginPath();
    ctx.arc(wfX + wfW * 0.5, wfBottom, wfW * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawTerrainAndStream(ctx, w, h) {
    // Frozen stream winding from waterfall to foreground
    const streamGrad = ctx.createLinearGradient(0, h * 0.68, 0, h);
    streamGrad.addColorStop(0, '#164666');
    streamGrad.addColorStop(0.5, '#1d5c7a');
    streamGrad.addColorStop(1, '#0e3047');
    ctx.fillStyle = streamGrad;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    // Left snow bank
    const leftBank = ctx.createLinearGradient(0, h * 0.64, 0, h);
    leftBank.addColorStop(0, '#b9dcf0');
    leftBank.addColorStop(0.35, '#6fa0c2');
    leftBank.addColorStop(1, '#1b354d');
    ctx.fillStyle = leftBank;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    ctx.quadraticCurveTo(w * 0.24, h * 0.68, w * 0.42, h * 0.82);
    ctx.lineTo(w * 0.32, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Right snow bank
    ctx.fillStyle = leftBank;
    ctx.beginPath();
    ctx.moveTo(w, h * 0.66);
    ctx.quadraticCurveTo(w * 0.76, h * 0.69, w * 0.58, h * 0.83);
    ctx.lineTo(w * 0.68, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  _drawWoodenBridge(ctx, w, h) {
    const startX = w * 0.32;
    const endX = w * 0.68;
    const baseY = h * 0.76;
    const arch = h * 0.045;

    // Bridge shadow on water
    ctx.fillStyle = 'rgba(5, 14, 26, 0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, baseY + 26, (endX - startX) * 0.48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Timber posts
    ctx.strokeStyle = '#3b261d';
    ctx.lineWidth = 6;
    const postCount = 6;
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const px = startX + (endX - startX) * t;
      const py = baseY - Math.sin(t * Math.PI) * arch;
      ctx.beginPath();
      ctx.moveTo(px, py + 8);
      ctx.lineTo(px, py - 26);
      ctx.stroke();
    }

    // Handrail rope/beam
    ctx.strokeStyle = '#6b4735';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(startX, baseY - 24);
    ctx.quadraticCurveTo(w * 0.5, baseY - arch - 28, endX, baseY - 24);
    ctx.stroke();

    // Arched wooden deck
    ctx.strokeStyle = '#4e3326';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.quadraticCurveTo(w * 0.5, baseY - arch, endX, baseY);
    ctx.stroke();

    // Snow dusting on top of bridge deck
    ctx.strokeStyle = 'rgba(215, 240, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX + 4, baseY - 5);
    ctx.quadraticCurveTo(w * 0.5, baseY - arch - 5, endX - 4, baseY - 5);
    ctx.stroke();
  }

  _drawGlowingCrystals(ctx, w, h) {
    const clusters = [
      { x: w * 0.16, y: h * 0.78, scale: 1.1 },
      { x: w * 0.28, y: h * 0.86, scale: 0.85 },
      { x: w * 0.75, y: h * 0.82, scale: 1.0 },
      { x: w * 0.86, y: h * 0.74, scale: 0.75 },
    ];

    const pulse = 0.8 + Math.sin(this.time * 2.1) * 0.2;

    for (const c of clusters) {
      // Radial cyan glow
      const glow = ctx.createRadialGradient(c.x, c.y - 14, 2, c.x, c.y - 14, 65 * c.scale);
      glow.addColorStop(0, `rgba(100, 240, 255, ${0.42 * pulse})`);
      glow.addColorStop(1, 'rgba(100, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(c.x, c.y - 14, 65 * c.scale, 0, Math.PI * 2);
      ctx.fill();

      // Crystal shards
      const shards = [
        { dx: -10, h: 28, w: 9, tilt: -0.2 },
        { dx: 0, h: 42, w: 12, tilt: 0.05 },
        { dx: 11, h: 24, w: 8, tilt: 0.25 },
      ];
      for (const s of shards) {
        ctx.save();
        ctx.translate(c.x + s.dx * c.scale, c.y);
        ctx.rotate(s.tilt);
        ctx.fillStyle = 'rgba(125, 249, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-s.w * 0.5 * c.scale, 0);
        ctx.lineTo(0, -s.h * c.scale);
        ctx.lineTo(s.w * 0.5 * c.scale, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  _drawMagicalFlowers(ctx, w, h) {
    const flowers = [
      { x: w * 0.12, y: h * 0.85, color: '#7df9ff' },
      { x: w * 0.22, y: h * 0.79, color: '#ffd88a' },
      { x: w * 0.34, y: h * 0.89, color: '#c4b5fd' },
      { x: w * 0.69, y: h * 0.88, color: '#7df9ff' },
      { x: w * 0.81, y: h * 0.83, color: '#ffd88a' },
      { x: w * 0.89, y: h * 0.79, color: '#c4b5fd' },
    ];

    for (const f of flowers) {
      // Stem
      ctx.strokeStyle = '#2d6a6e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x, f.y - 12);
      ctx.stroke();

      // Glowing blossom
      const glow = ctx.createRadialGradient(f.x, f.y - 13, 1, f.x, f.y - 13, 14);
      glow.addColorStop(0, f.color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(f.x, f.y - 13, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(f.x, f.y - 13, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawFramingTrees(ctx, w, h) {
    // Left giant framing tree
    this._drawTreeSilhouette(ctx, 0, h, w * 0.11, h * 0.95, 1);
    // Right giant framing tree
    this._drawTreeSilhouette(ctx, w, h, w * 0.11, h * 0.95, -1);
  }

  _drawTreeSilhouette(ctx, baseX, baseY, trunkW, height, dir) {
    ctx.fillStyle = '#071320';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX + dir * trunkW, baseY);
    ctx.quadraticCurveTo(baseX + dir * trunkW * 0.65, baseY - height * 0.5, baseX + dir * trunkW * 0.4, 0);
    ctx.lineTo(baseX, 0);
    ctx.closePath();
    ctx.fill();

    // Overhanging frost-laden boughs
    ctx.strokeStyle = '#071320';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX + dir * trunkW * 0.35, height * 0.22);
    ctx.quadraticCurveTo(baseX + dir * trunkW * 1.4, height * 0.16, baseX + dir * trunkW * 2.1, height * 0.28);
    ctx.stroke();

    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(baseX + dir * trunkW * 0.45, height * 0.42);
    ctx.quadraticCurveTo(baseX + dir * trunkW * 1.2, height * 0.36, baseX + dir * trunkW * 1.7, height * 0.46);
    ctx.stroke();
  }

  _drawMist(ctx, w, h) {
    for (const m of this.mistBands) {
      const cx = m.x * w;
      const cy = m.y * h;
      const rx = m.width * w * 0.5;
      const ry = m.height * h * 0.5;

      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      grad.addColorStop(0, `rgba(190, 232, 255, ${m.alpha})`);
      grad.addColorStop(1, 'rgba(190, 232, 255, 0)');
      ctx.fillStyle = grad;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawParticles(ctx, w, h) {
    for (const p of this.particles) {
      const alpha = 0.35 + Math.sin(p.phase) * 0.35;
      const px = p.x * w;
      const py = p.y * h;

      ctx.fillStyle = p.warm
        ? `rgba(255, 224, 150, ${alpha})`
        : `rgba(145, 245, 255, ${alpha})`;

      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle snowfall
    ctx.fillStyle = 'rgba(235, 248, 255, 0.45)';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 97 + this.time * (14 + (i % 5) * 3)) % w);
      const sy = ((i * 61 + this.time * (26 + (i % 4) * 5)) % h);
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderCrystalRuins(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050b1a');
    bg.addColorStop(0.55, '#0c1f3d');
    bg.addColorStop(1, '#123456');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Refracted cyan/violet cavern light
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.35, w * 0.55);
    glow.addColorStop(0, 'rgba(125, 249, 255, 0.28)');
    glow.addColorStop(0.5, 'rgba(139, 92, 246, 0.14)');
    glow.addColorStop(1, 'rgba(5, 11, 26, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Towering crystal spires
    const spires = [
      { x: w * 0.15, y: h * 0.9, w: 60, h: h * 0.55 },
      { x: w * 0.32, y: h * 0.92, w: 45, h: h * 0.42 },
      { x: w * 0.72, y: h * 0.9, w: 68, h: h * 0.6 },
      { x: w * 0.86, y: h * 0.95, w: 50, h: h * 0.48 },
    ];
    for (const s of spires) {
      ctx.fillStyle = 'rgba(90, 220, 255, 0.26)';
      ctx.beginPath();
      ctx.moveTo(s.x - s.w * 0.5, s.y);
      ctx.lineTo(s.x, s.y - s.h);
      ctx.lineTo(s.x + s.w * 0.5, s.y);
      ctx.closePath();
      ctx.fill();
    }
    this._drawDistantRuins(ctx, w, h);
    this._drawGlowingCrystals(ctx, w, h);
  }

  _renderWhisperingWood(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#04121c');
    bg.addColorStop(0.5, '#0b2938');
    bg.addColorStop(1, '#123e4a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Mystic emerald-cyan canopy glow
    const canopy = ctx.createRadialGradient(w * 0.5, h * 0.2, 10, w * 0.5, h * 0.2, w * 0.6);
    canopy.addColorStop(0, 'rgba(94, 234, 212, 0.22)');
    canopy.addColorStop(1, 'rgba(4, 18, 28, 0)');
    ctx.fillStyle = canopy;
    ctx.fillRect(0, 0, w, h);

    this._drawTerrainAndStream(ctx, w, h);
    this._drawMagicalFlowers(ctx, w, h);
    this._drawFramingTrees(ctx, w, h);
  }

  _renderFloatingGardens(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a1833');
    bg.addColorStop(0.5, '#1b3f63');
    bg.addColorStop(1, '#2b617a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm golden-aurora sky glow
    const aurora = ctx.createRadialGradient(w * 0.65, h * 0.2, 20, w * 0.65, h * 0.2, w * 0.55);
    aurora.addColorStop(0, 'rgba(255, 216, 138, 0.3)');
    aurora.addColorStop(0.5, 'rgba(125, 249, 255, 0.14)');
    aurora.addColorStop(1, 'rgba(10, 24, 51, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, w, h);

    // Floating sky islands
    const islands = [
      { x: w * 0.24, y: h * 0.62, rx: 110, ry: 26 },
      { x: w * 0.54, y: h * 0.48, rx: 140, ry: 32 },
      { x: w * 0.78, y: h * 0.66, rx: 95, ry: 22 },
    ];
    for (const isl of islands) {
      ctx.fillStyle = '#142f47';
      ctx.beginPath();
      ctx.moveTo(isl.x - isl.rx, isl.y);
      ctx.lineTo(isl.x + isl.rx, isl.y);
      ctx.lineTo(isl.x, isl.y + isl.ry * 2.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#b9dcf0';
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    this._drawMagicalFlowers(ctx, w, h);
  }

  _renderAncientSanctuary(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050914');
    bg.addColorStop(0.5, '#0e1f3a');
    bg.addColorStop(1, '#1a3656');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Central Abacus energy core
    const pulse = 0.85 + Math.sin(this.time * 2.2) * 0.15;
    const core = ctx.createRadialGradient(w * 0.5, h * 0.45, 8, w * 0.5, h * 0.45, w * 0.35);
    core.addColorStop(0, `rgba(255, 224, 150, ${0.48 * pulse})`);
    core.addColorStop(0.35, `rgba(125, 249, 255, ${0.26 * pulse})`);
    core.addColorStop(1, 'rgba(5, 9, 20, 0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);

    this._drawDistantRuins(ctx, w, h);
    this._drawGlowingCrystals(ctx, w, h);
  }
}
