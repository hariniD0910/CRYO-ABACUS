(() => {
  'use strict';
  /*
 * CRYO ABACUS – FROZEN DIMENSION
 * Game Engine
 * Handles game initialization, rendering, controls,
 * level progression, collision detection and gameplay.
 */

  /**
   * Core configuration for CRYO_ABACUS – FROZEN DIMENSION.
   * Logical coordinate space is locked to 16:9 (1280x720).
   */
  const GAME_CONFIG = Object.freeze({
    TITLE: 'CRYO ABACUS',
    VERSION: '1.0.0',
    DEVELOPER: 'CRYO ABACUS DEVELOPMENT TEAM',
    SUBTITLE: 'FROZEN DIMENSION',
    PHASE: 'PHASE 18 - HUD, SETTINGS & RESPONSIVE INTERFACE',
    VIRTUAL_WIDTH: 1280,
    VIRTUAL_HEIGHT: 720,
    TOTAL_LEVELS: 10,
    MAX_DELTA_SECONDS: 0.05,
    FIXED_PHYSICS_STEP: 1 / 120,
    ASSET_PATHS: Object.freeze({
      images: 'assets/images/',
      sounds: 'assets/sounds/',
      sprites: 'assets/sprites/'
    }),
    MENU_BG_FILE: 'forest_menu_bg.png',
    LEVEL_SELECT_BG_FILE: 'forest_level_select_bg.png',
    STORAGE_KEYS: Object.freeze({
      settings: 'cryo_abacus_settings_v1',
      achievements: 'cryo_abacus_achievements_v1',
      progress: 'cryo_abacus_progress_v1'
    }),
    THEME: Object.freeze({
      bgTop: '#081c14',
      bgBottom: '#123828',
      gridLine: 'rgba(134, 245, 176, 0.08)',
      accent: '#52e5d8',
      accentSoft: 'rgba(82, 229, 216, 0.24)',
      accentBright: '#bafaf3',
      sapphire: '#48b8ff',
      gold: '#f6df9d',
      goldBorder: 'rgba(232, 196, 112, 0.62)',
      woodDark: '#3b2415',
      woodLight: '#6b452a',
      moss: '#28523d',
      warning: '#ffd778',
      danger: '#ff949e',
      success: '#86f5b0',
      textPrimary: '#f7f3e6',
      textMuted: '#c6d7c7',
      panelBg: 'rgba(14, 34, 26, 0.88)',
      panelBorder: 'rgba(232, 196, 112, 0.62)'
    })
  });

  const GAME_STATES = Object.freeze({
    BOOT: 'BOOT',
    MENU: 'MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    HOW_TO_PLAY: 'HOW_TO_PLAY',
    ACHIEVEMENTS: 'ACHIEVEMENTS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
    EXITED: 'EXITED'
  });

  /**
   * Reusable collision detection utilities (AABB, Circle, Point, Bounds).
   */
  const Collision = Object.freeze({
    pointInRect(px, py, rect) {
      return (
        px >= rect.x &&
        px <= rect.x + rect.width &&
        py >= rect.y &&
        py <= rect.y + rect.height
      );
    },

    pointInCircle(px, py, circle) {
      const dx = px - circle.x;
      const dy = py - circle.y;
      return dx * dx + dy * dy <= circle.radius * circle.radius;
    },

    rectsIntersect(a, b) {
      return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      );
    },

    circlesIntersect(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      return dx * dx + dy * dy <= minDist * minDist;
    },

    circleRectIntersect(circle, rect) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      return dx * dx + dy * dy <= circle.radius * circle.radius;
    },

    getRectOverlap(a, b) {
      if (!Collision.rectsIntersect(a, b)) {
        return null;
      }
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      return { x: overlapX, y: overlapY };
    },

    clampRectToBounds(rect, bounds) {
      const clampedX = Math.max(
        bounds.x,
        Math.min(rect.x, bounds.x + bounds.width - rect.width)
      );
      const clampedY = Math.max(
        bounds.y,
        Math.min(rect.y, bounds.y + bounds.height - rect.height)
      );
      return { x: clampedX, y: clampedY };
    },

    findCollisions(entities, filterFn = null) {
      const pairs = [];
      for (let i = 0; i < entities.length; i += 1) {
        const a = entities[i];
        if (!a.active || !a.collidable) {
          continue;
        }
        for (let j = i + 1; j < entities.length; j += 1) {
          const b = entities[j];
          if (!b.active || !b.collidable) {
            continue;
          }
          if (filterFn && !filterFn(a, b)) {
            continue;
          }
          if (a.intersects(b)) {
            pairs.push([a, b]);
          }
        }
      }
      return pairs;
    }
  });

  /**
   * Reusable frame-rate-independent 2D physics helpers.
   */
  const Physics = Object.freeze({
    integrateMotion(body, dt, options = {}) {
      const gravity = options.gravity ?? 0;
      const damping = options.damping ?? 0;
      const maxSpeed = options.maxSpeed ?? 1200;

      const ax = body.ax ?? 0;
      const ay = (body.ay ?? 0) + gravity;

      body.vx += ax * dt;
      body.vy += ay * dt;

      if (damping > 0) {
        const factor = Math.max(0, 1 - damping * dt);
        body.vx *= factor;
        body.vy *= factor;
      }

      const speed = Math.hypot(body.vx, body.vy);
      if (speed > maxSpeed && speed > 0) {
        const scale = maxSpeed / speed;
        body.vx *= scale;
        body.vy *= scale;
      }

      body.x += body.vx * dt;
      body.y += body.vy * dt;
    },

    stepFixed(accumulator, dt, fixedStep, stepFn) {
      let remaining = accumulator + dt;
      let steps = 0;
      const maxSubSteps = 10;

      while (remaining >= fixedStep && steps < maxSubSteps) {
        stepFn(fixedStep);
        remaining -= fixedStep;
        steps += 1;
      }
      return remaining;
    },

    resolveCircleBounds(body, bounds, restitution = 0.92, padding = 8) {
      const minX = bounds.x + padding;
      const maxX = bounds.x + bounds.width - body.width - padding;
      const minY = bounds.y + padding;
      const maxY = bounds.y + bounds.height - body.height - padding;
      let hit = false;

      if (body.x < minX) {
        body.x = minX;
        body.vx = Math.abs(body.vx) * restitution;
        hit = true;
      } else if (body.x > maxX) {
        body.x = maxX;
        body.vx = -Math.abs(body.vx) * restitution;
        hit = true;
      }

      if (body.y < minY) {
        body.y = minY;
        body.vy = Math.abs(body.vy) * restitution;
        hit = true;
      } else if (body.y > maxY) {
        body.y = maxY;
        body.vy = -Math.abs(body.vy) * restitution;
        hit = true;
      }

      return hit;
    },

    resolveCircleOverlap(a, b, restitution = 0.9, staticB = false) {
      const ca = a.getCircle();
      const cb = b.getCircle();
      const dx = cb.x - ca.x;
      const dy = cb.y - ca.y;
      const minDist = ca.radius + cb.radius;
      const distSq = dx * dx + dy * dy;

      if (distSq >= minDist * minDist) {
        return false;
      }

      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;

      if (staticB) {
        a.x -= nx * overlap;
        a.y -= ny * overlap;
      } else {
        const half = overlap * 0.5;
        a.x -= nx * half;
        a.y -= ny * half;
        b.x += nx * half;
        b.y += ny * half;
      }

      const rvx = (b.vx ?? 0) - a.vx;
      const rvy = (b.vy ?? 0) - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;

      if (velAlongNormal > 0) {
        return true;
      }

      const j = -(1 + restitution) * velAlongNormal / (staticB ? 1 : 2);
      const impulseX = j * nx;
      const impulseY = j * ny;

      a.vx -= impulseX;
      a.vy -= impulseY;
      if (!staticB) {
        b.vx += impulseX;
        b.vy += impulseY;
      }

      return true;
    },

    resolveSegmentCollision(body, x1, y1, x2, y2, restitution = 0.96, minExitSpeed = 240) {
      const circle = body.getCircle();
      const segDx = x2 - x1;
      const segDy = y2 - y1;
      const segLenSq = segDx * segDx + segDy * segDy;
      if (segLenSq === 0) {
        return null;
      }

      const t = Math.max(
        0,
        Math.min(
          1,
          ((circle.x - x1) * segDx + (circle.y - y1) * segDy) / segLenSq
        )
      );
      const closestX = x1 + t * segDx;
      const closestY = y1 + t * segDy;
      const distX = circle.x - closestX;
      const distY = circle.y - closestY;
      const distSq = distX * distX + distY * distY;

      if (distSq > circle.radius * circle.radius) {
        return null;
      }

      const dist = Math.sqrt(distSq) || 0.001;
      const nx = distX / dist;
      const ny = distY / dist;
      const dot = body.vx * nx + body.vy * ny;

      if (dot < 0) {
        body.vx = (body.vx - 2 * dot * nx) * restitution;
        body.vy = (body.vy - 2 * dot * ny) * restitution;

        // Prevent low-energy stalling on angled surfaces
        const speed = Math.hypot(body.vx, body.vy);
        if (speed > 0 && speed < minExitSpeed) {
          const scale = minExitSpeed / speed;
          body.vx *= scale;
          body.vy *= scale;
        }

        const push = circle.radius - dist + 1.5;
        body.x += nx * push;
        body.y += ny * push;
        return { x: closestX, y: closestY, nx, ny };
      }

      // Separate if overlapping without inward velocity so beads never stick
      const push = circle.radius - dist + 1;
      body.x += nx * push;
      body.y += ny * push;
      return null;
    },

    smoothMove(current, target, speed, dt) {
      const factor = 1 - Math.exp(-speed * dt);
      return current + (target - current) * factor;
    }
  });

  /**
   * Reusable base class for all game entities.
   */
  class GameObject {
    constructor(options = {}) {
      this.id = options.id || `obj_${Math.random().toString(36).slice(2, 9)}`;
      this.tag = options.tag || 'entity';
      this.x = options.x ?? 0;
      this.y = options.y ?? 0;
      this.width = options.width ?? 32;
      this.height = options.height ?? 32;
      this.radius = options.radius ?? null;
      this.vx = options.vx ?? 0;
      this.vy = options.vy ?? 0;
      this.active = options.active ?? true;
      this.visible = options.visible ?? true;
      this.collidable = options.collidable ?? true;
      this.color = options.color || GAME_CONFIG.THEME.accent;
    }

    getBounds() {
      return {
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height
      };
    }

    getCenter() {
      return {
        x: this.x + this.width / 2,
        y: this.y + this.height / 2
      };
    }

    getCircle() {
      const center = this.getCenter();
      return {
        x: center.x,
        y: center.y,
        radius: this.radius !== null ? this.radius : Math.min(this.width, this.height) / 2
      };
    }

    setPosition(x, y) {
      this.x = x;
      this.y = y;
    }

    setVelocity(vx, vy) {
      this.vx = vx;
      this.vy = vy;
    }

    move(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }

    intersects(other) {
      if (this.radius !== null && other.radius !== null) {
        return Collision.circlesIntersect(this.getCircle(), other.getCircle());
      }
      if (this.radius !== null) {
        return Collision.circleRectIntersect(this.getCircle(), other.getBounds());
      }
      if (other.radius !== null) {
        return Collision.circleRectIntersect(other.getCircle(), this.getBounds());
      }
      return Collision.rectsIntersect(this.getBounds(), other.getBounds());
    }

    update(dt, _context) {
      if (!this.active) {
        return;
      }
      this.move(dt);
    }

    onCollision(_other) {}

    destroy() {
      this.active = false;
      this.visible = false;
    }
  }

  /**
   * Tracks player score, multipliers, high score, and per-level scores.
   */
  class ScoreManager {
    constructor() {
      this.score = 0;
      this.highScore = 0;
      this.multiplier = 1;
      this.levelScores = new Map();
    }

    add(points) {
      if (!Number.isFinite(points)) {
        return this.score;
      }
      const delta = Math.round(points * this.multiplier);
      this.score = Math.max(0, this.score + delta);
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
      return this.score;
    }

    setMultiplier(value) {
      this.multiplier = Math.max(1, Number(value) || 1);
      return this.multiplier;
    }

    commitLevelScore(levelId) {
      const prevBest = this.levelScores.get(levelId) || 0;
      if (this.score > prevBest) {
        this.levelScores.set(levelId, this.score);
      }
    }

    getLevelScore(levelId) {
      return this.levelScores.get(levelId) || 0;
    }

    resetCurrent() {
      this.score = 0;
      this.multiplier = 1;
    }

    resetAll() {
      this.resetCurrent();
      this.levelScores.clear();
    }
  }

  /**
   * Tracks unlocked/completed levels, completion records, and loss count in localStorage.
   */
  class ProgressManager {
    constructor(totalLevels, storageKey) {
      this.totalLevels = totalLevels;
      this.storageKey = storageKey;
      this.unlocked = new Set([1]);
      this.completed = new Set();
      this.records = {};
      this.losses = 0;
      this.highScore = 0;
      this._load();
    }

    _load() {
      try {
        const raw = window.localStorage.getItem(this.storageKey);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.unlocked)) {
          this.unlocked = new Set(
            parsed.unlocked.filter((id) => id >= 1 && id <= this.totalLevels)
          );
        }
        if (Array.isArray(parsed.completed)) {
          this.completed = new Set(
            parsed.completed.filter((id) => id >= 1 && id <= this.totalLevels)
          );
        }
        if (parsed.records && typeof parsed.records === 'object') {
          this.records = parsed.records;
        }
        if (Number.isFinite(parsed.losses)) {
          this.losses = Math.max(0, parsed.losses);
        }
        if (Number.isFinite(parsed.highScore)) {
          this.highScore = Math.max(0, parsed.highScore);
        }
        this.unlocked.add(1);
      } catch {
        this.unlocked = new Set([1]);
        this.completed = new Set();
        this.records = {};
        this.losses = 0;
        this.highScore = 0;
      }
    }

    _save() {
      try {
        window.localStorage.setItem(
          this.storageKey,
          JSON.stringify({
            unlocked: Array.from(this.unlocked).sort((a, b) => a - b),
            completed: Array.from(this.completed).sort((a, b) => a - b),
            records: this.records,
            losses: this.losses,
            highScore: this.highScore
          })
        );
      } catch {
        // Ignore storage errors in restricted environments.
      }
    }

    isUnlocked(levelId) {
      return this.unlocked.has(levelId);
    }

    isCompleted(levelId) {
      return this.completed.has(levelId);
    }

    getLevelRecord(levelId) {
      return this.records[levelId] || null;
    }

    recordLoss() {
      this.losses += 1;
      this._save();
    }

    completeLevel(levelId, score = 0, timeRemaining = 0) {
      this.unlocked.add(levelId);
      this.completed.add(levelId);

      const prev = this.records[levelId] || {
        bestScore: 0,
        bestTimeRemaining: 0,
        completions: 0
      };
      this.records[levelId] = {
        bestScore: Math.max(prev.bestScore, score),
        bestTimeRemaining: Math.max(prev.bestTimeRemaining, Math.ceil(timeRemaining)),
        completions: prev.completions + 1,
        lastCompletedAt: new Date().toISOString()
      };

      if (score > this.highScore) {
        this.highScore = score;
      }

      let newlyUnlockedId = null;
      if (levelId + 1 <= this.totalLevels && !this.unlocked.has(levelId + 1)) {
        this.unlocked.add(levelId + 1);
        newlyUnlockedId = levelId + 1;
      } else if (levelId + 1 <= this.totalLevels) {
        this.unlocked.add(levelId + 1);
      }
      this._save();
      return newlyUnlockedId;
    }

    getUnlockedCount() {
      return this.unlocked.size;
    }

    getCompletedCount() {
      return this.completed.size;
    }

    getHighestUnlockedIndex() {
      let highest = 1;
      for (const id of this.unlocked) {
        if (id > highest) {
          highest = id;
        }
      }
      return highest - 1;
    }

    reset() {
      this.unlocked = new Set([1]);
      this.completed = new Set();
      this.records = {};
      this.losses = 0;
      this.highScore = 0;
      this._save();
    }
  }

  /**
   * Manages countdown and stopwatch timers using delta-time updates.
   */
  class TimerManager {
    constructor() {
      this.mode = 'countdown';
      this.duration = 0;
      this.elapsed = 0;
      this.remaining = 0;
      this.running = false;
      this.expired = false;
    }

    start(durationSeconds = 60, mode = 'countdown') {
      this.mode = mode;
      this.duration = Math.max(0, durationSeconds);
      this.elapsed = 0;
      this.remaining = this.duration;
      this.running = true;
      this.expired = false;
    }

    pause() {
      this.running = false;
    }

    resume() {
      if (!this.expired) {
        this.running = true;
      }
    }

    reset() {
      this.elapsed = 0;
      this.remaining = this.duration;
      this.running = false;
      this.expired = false;
    }

    update(dt) {
      if (!this.running || this.expired) {
        return;
      }
      this.elapsed += dt;
      if (this.mode === 'countdown') {
        this.remaining = Math.max(0, this.duration - this.elapsed);
        if (this.remaining <= 0) {
          this.running = false;
          this.expired = true;
        }
      }
    }

    applyPenalty(seconds) {
      if (!this.running || this.expired || this.mode !== 'countdown') {
        return;
      }
      this.elapsed += Math.max(0, seconds);
      this.remaining = Math.max(0, this.duration - this.elapsed);
      if (this.remaining <= 0) {
        this.running = false;
        this.expired = true;
      }
    }

    getDisplaySeconds() {
      return this.mode === 'countdown' ? this.remaining : this.elapsed;
    }

    getFormatted() {
      const total = Math.ceil(this.getDisplaySeconds());
      const mins = Math.floor(total / 60);
      const secs = total % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
  }

  /**
   * Manages valid game state transitions and state-change observers.
   */
  class GameStateManager {
    constructor(initialState = GAME_STATES.BOOT) {
      this.current = initialState;
      this.previous = null;
      this.listeners = [];
      this.transitions = Object.freeze({
        [GAME_STATES.BOOT]: [GAME_STATES.MENU],
        [GAME_STATES.MENU]: [
          GAME_STATES.PLAYING,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.HOW_TO_PLAY,
          GAME_STATES.ACHIEVEMENTS,
          GAME_STATES.EXITED
        ],
        [GAME_STATES.LEVEL_SELECT]: [
          GAME_STATES.MENU,
          GAME_STATES.PLAYING
        ],
        [GAME_STATES.HOW_TO_PLAY]: [
          GAME_STATES.MENU,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.PLAYING
        ],
        [GAME_STATES.ACHIEVEMENTS]: [
          GAME_STATES.MENU
        ],
        [GAME_STATES.PLAYING]: [
          GAME_STATES.PAUSED,
          GAME_STATES.LEVEL_COMPLETE,
          GAME_STATES.GAME_OVER,
          GAME_STATES.VICTORY,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.MENU
        ],
        [GAME_STATES.PAUSED]: [
          GAME_STATES.PLAYING,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.MENU
        ],
        [GAME_STATES.LEVEL_COMPLETE]: [
          GAME_STATES.PLAYING,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.VICTORY,
          GAME_STATES.MENU
        ],
        [GAME_STATES.GAME_OVER]: [
          GAME_STATES.PLAYING,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.MENU
        ],
        [GAME_STATES.VICTORY]: [
          GAME_STATES.MENU,
          GAME_STATES.LEVEL_SELECT,
          GAME_STATES.PLAYING
        ],
        [GAME_STATES.EXITED]: [GAME_STATES.MENU]
      });
    }

    is(state) {
      return this.current === state;
    }

    isAny(...states) {
      return states.includes(this.current);
    }

    canTransition(nextState) {
      const allowed = this.transitions[this.current] || [];
      return allowed.includes(nextState);
    }

    setState(nextState) {
      if (this.current === nextState || !this.canTransition(nextState)) {
        return false;
      }
      this.previous = this.current;
      this.current = nextState;
      for (const listener of this.listeners) {
        listener(this.current, this.previous);
      }
      return true;
    }

    onChange(callback) {
      this.listeners.push(callback);
    }
  }

  /**
   * Synthesizes original frozen-ambient background music and crystalline SFX via Web Audio API.
   * Respects browser autoplay policies and separate Music / SFX volume levels.
   */
  class CryoAudio {
    constructor() {
      this.enabled = true;
      this.musicVolume = 0.35;
      this.sfxVolume = 0.7;
      this.ctx = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicStarted = false;
    }

    _ensureContext() {
      if (!this.enabled || typeof window === 'undefined') {
        return null;
      }
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.musicGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.musicGain.gain.value = this.musicVolume * 0.25;
          this.sfxGain.gain.value = this.sfxVolume;
          this.musicGain.connect(this.ctx.destination);
          this.sfxGain.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.musicStarted && this.musicVolume > 0) {
        this.startMusic();
      }
      return this.ctx;
    }

    setMusicVolume(vol) {
      this.musicVolume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(
          this.enabled ? this.musicVolume * 0.25 : 0,
          this.ctx.currentTime,
          0.05
        );
      }
      if (this.musicVolume > 0 && this.enabled && this.ctx && !this.musicStarted) {
        this.startMusic();
      }
    }

    setSfxVolume(vol) {
      this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(
          this.enabled ? this.sfxVolume : 0,
          this.ctx.currentTime,
          0.05
        );
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(
          this.enabled ? this.musicVolume * 0.25 : 0,
          this.ctx.currentTime,
          0.05
        );
      }
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(
          this.enabled ? this.sfxVolume : 0,
          this.ctx.currentTime,
          0.05
        );
      }
    }

    startMusic() {
      if (this.musicStarted || typeof window === 'undefined') {
        return;
      }
      this.musicStarted = true;
      const scale = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63];

      this.musicTimer = window.setInterval(() => {
        if (!this.enabled || this.musicVolume <= 0 || !this.ctx || !this.musicGain) {
          return;
        }
        if (this.ctx.state !== 'running') {
          return;
        }
        const now = this.ctx.currentTime;
        const freq = scale[this.musicStep % scale.length];
        this.musicStep += 1;

        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.18, now + 0.18);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

        osc.connect(env);
        env.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 1.0);
      }, 850);
    }

    stopMusic() {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.musicStarted = false;
    }

    playChime(frequency = 660, duration = 0.08, gainPeak = 0.05, type = 'sine') {
      const ctx = this._ensureContext();
      if (!ctx || !this.sfxGain || this.sfxVolume <= 0) {
        return;
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, frequency * 1.15), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playBeadLaunch() {
      this.playChime(740, 0.09, 0.06, 'sine');
    }

    playBeadEject() {
      this.playChime(480, 0.08, 0.05, 'triangle');
    }

    playBumperHit(combo = 1) {
      this.playChime(540 + Math.min(6, combo) * 85, 0.07, 0.055, 'sine');
    }

    playHazardWarning() {
      this.playChime(380, 0.09, 0.035, 'triangle');
    }

    playFractureHit() {
      this.playChime(190, 0.18, 0.07, 'sawtooth');
    }

    playColumnBalanced() {
      this.playChime(659.25, 0.12, 0.06, 'sine');
      window.setTimeout(() => this.playChime(880, 0.16, 0.06, 'sine'), 75);
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((f, idx) => {
        window.setTimeout(() => this.playChime(f, 0.18, 0.065, 'sine'), idx * 95);
      });
    }

    playFailure() {
      const notes = [329.63, 261.63, 196.0];
      notes.forEach((f, idx) => {
        window.setTimeout(() => this.playChime(f, 0.22, 0.06, 'triangle'), idx * 120);
      });
    }

    playVictoryFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        window.setTimeout(() => {
          this.playChime(freq, 0.24, 0.07, 'sine');
        }, idx * 110);
      });
    }
  }

  /**
   * Asset registry prepared for images, sprites, and sounds in assets/.
   */
  class AssetManager {
    constructor(paths) {
      this.paths = paths;
      this.images = new Map();
      this.sounds = new Map();
    }

    loadImage(key, filename) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(key, img);
          resolve(img);
        };
        img.onerror = () => reject(new Error(`Failed to load image: ${filename}`));
        img.src = `${this.paths.images}${filename}`;
      });
    }

    loadSprite(key, filename) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(key, img);
          resolve(img);
        };
        img.onerror = () => reject(new Error(`Failed to load sprite: ${filename}`));
        img.src = `${this.paths.sprites}${filename}`;
      });
    }

    loadSound(key, filename) {
      const audio = new Audio(`${this.paths.sounds}${filename}`);
      this.sounds.set(key, audio);
      return audio;
    }

    getImage(key) {
      return this.images.get(key) || null;
    }

    getSound(key) {
      return this.sounds.get(key) || null;
    }
  }

  /**
   * Input manager tracking keyboard and mouse state in 1280x720 virtual space.
   */
  class InputManager {
    constructor(canvas, virtualWidth, virtualHeight) {
      this.canvas = canvas;
      this.virtualWidth = virtualWidth;
      this.virtualHeight = virtualHeight;

      this.keysDown = new Set();
      this.keysPressed = new Set();
      this.keysReleased = new Set();

      this.pointer = {
        x: virtualWidth / 2,
        y: virtualHeight / 2,
        isDown: false,
        wasPressed: false,
        wasReleased: false,
        button: 0
      };

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      if (this.canvas) {
        this.canvas.addEventListener('pointermove', this._onPointerMove);
        this.canvas.addEventListener('pointerdown', this._onPointerDown);
      }
      window.addEventListener('pointerup', this._onPointerUp);
    }

    isKeyDown(key) {
      return this.keysDown.has(key);
    }

    wasKeyPressed(key) {
      return this.keysPressed.has(key);
    }

    wasKeyReleased(key) {
      return this.keysReleased.has(key);
    }

    getPointer() {
      return { ...this.pointer };
    }

    isPointerInRect(rect) {
      return Collision.pointInRect(this.pointer.x, this.pointer.y, rect);
    }

    wasPointerClickedInRect(rect) {
      return this.pointer.wasPressed && this.isPointerInRect(rect);
    }

    endFrame() {
      this.keysPressed.clear();
      this.keysReleased.clear();
      this.pointer.wasPressed = false;
      this.pointer.wasReleased = false;
    }

    _toVirtualCoords(clientX, clientY) {
      if (!this.canvas) {
        return { x: this.virtualWidth / 2, y: this.virtualHeight / 2 };
      }
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return { x: this.virtualWidth / 2, y: this.virtualHeight / 2 };
      }
      return {
        x: ((clientX - rect.left) / rect.width) * this.virtualWidth,
        y: ((clientY - rect.top) / rect.height) * this.virtualHeight
      };
    }

    _handleKeyDown(event) {
      if (!this.keysDown.has(event.key)) {
        this.keysPressed.add(event.key);
      }
      this.keysDown.add(event.key);
    }

    _handleKeyUp(event) {
      this.keysDown.delete(event.key);
      this.keysReleased.add(event.key);
    }

    _handlePointerMove(event) {
      const coords = this._toVirtualCoords(event.clientX, event.clientY);
      this.pointer.x = coords.x;
      this.pointer.y = coords.y;
    }

    _handlePointerDown(event) {
      const coords = this._toVirtualCoords(event.clientX, event.clientY);
      this.pointer.x = coords.x;
      this.pointer.y = coords.y;
      this.pointer.isDown = true;
      this.pointer.wasPressed = true;
      this.pointer.button = event.button;
    }

    _handlePointerUp(event) {
      this.pointer.isDown = false;
      this.pointer.wasReleased = true;
      this.pointer.button = event.button;
    }

    destroy() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      if (this.canvas) {
        this.canvas.removeEventListener('pointermove', this._onPointerMove);
        this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      }
      window.removeEventListener('pointerup', this._onPointerUp);
    }
  }

  /**
   * Crystal bead entity with numerical value, acceleration, gravity, and track physics.
   */
  class AbacusBead extends GameObject {
    constructor(options = {}) {
      const value = options.value ?? 1;
      const colorMap = {
        1: '#48b8ff',
        2: '#52e5d8',
        3: '#9d9eff',
        5: '#ffd778'
      };
      super({
        ...options,
        tag: 'bead',
        width: 32,
        height: 32,
        radius: 16,
        color: options.color || colorMap[value] || '#72e6ff'
      });
      this.value = value;
      this.state = options.state || 'seated'; // 'seated' | 'launched'
      this.columnIndex = options.columnIndex ?? -1;
      this.targetX = this.x;
      this.targetY = this.y;
      this.ax = options.ax ?? 0;
      this.ay = options.ay ?? 0;
      this.gravity = options.gravity ?? 150;
      this.damping = options.damping ?? 0.08;
      this.bounces = 0;
      this.bumperRebounds = 0;
      this.maxBounces = options.maxBounces ?? 8;
      this.portalCooldown = 0;
      this.trail = [];
      this.stuckTimer = 0;
    }

    setSeatTarget(x, y) {
      this.targetX = x;
      this.targetY = y;
    }

    update(dt, _context) {
      if (!this.active) {
        return;
      }
      if (this.state === 'launched') {
        if (this.portalCooldown > 0) {
          this.portalCooldown = Math.max(0, this.portalCooldown - dt);
        }
        const c = this.getCenter();
        this.trail.push({ x: c.x, y: c.y, alpha: 0.7 });
        if (this.trail.length > 10) {
          this.trail.shift();
        }
        for (const t of this.trail) {
          t.alpha = Math.max(0, t.alpha - dt * 3.5);
        }

        Physics.integrateMotion(this, dt, {
          gravity: this.gravity,
          damping: this.damping,
          maxSpeed: 900
        });

        const speed = Math.hypot(this.vx, this.vy);
        if (speed < 75) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 0.35) {
            this.vy -= 260;
            this.vx += (this.vx >= 0 ? 1 : -1) * 180;
            this.stuckTimer = 0;
          }
        } else {
          this.stuckTimer = 0;
        }
      } else if (this.state === 'seated') {
        this.x = Physics.smoothMove(this.x, this.targetX, 16, dt);
        this.y = Physics.smoothMove(this.y, this.targetY, 16, dt);
      }
    }
  }

  /**
   * Single vertical abacus column holding seated crystal beads and target sum.
   */
  class AbacusColumn {
    constructor(index, config) {
      this.index = index;
      this.x = config.x;
      this.trackTop = config.trackTop;
      this.trackBottom = config.trackBottom;
      this.trackWidth = config.trackWidth ?? 76;
      this.targetSum = config.targetSum;
      this.beads = [];
      this.maxBeads = config.maxBeads ?? 6;
      this.balanceFlash = 0;
    }

    update(dt) {
      if (this.balanceFlash > 0) {
        this.balanceFlash = Math.max(0, this.balanceFlash - dt * 2.2);
      }
    }

    get currentSum() {
      return this.beads.reduce((sum, bead) => sum + bead.value, 0);
    }

    getDelta() {
      return this.currentSum - this.targetSum;
    }

    getBalanceState() {
      const delta = this.getDelta();
      if (delta === 0) return 'balanced';
      return delta > 0 ? 'over' : 'under';
    }

    get isMatched() {
      return this.currentSum === this.targetSum;
    }

    get isOvershot() {
      return this.currentSum > this.targetSum;
    }

    getCaptureZone() {
      return {
        x: this.x - this.trackWidth / 2,
        y: this.trackTop,
        width: this.trackWidth,
        height: this.trackBottom - this.trackTop
      };
    }

    canAcceptBead() {
      return this.beads.length < this.maxBeads;
    }

    addBead(bead) {
      if (!this.canAcceptBead()) {
        return false;
      }
      bead.state = 'seated';
      bead.vx = 0;
      bead.vy = 0;
      bead.columnIndex = this.index;
      this.beads.push(bead);
      this._layoutBeads();
      return true;
    }

    removeTopBead() {
      if (this.beads.length === 0) {
        return null;
      }
      const removed = this.beads.pop();
      this._layoutBeads();
      return removed;
    }

    removeBeadAtPoint(px, py) {
      for (let i = this.beads.length - 1; i >= 0; i -= 1) {
        const bead = this.beads[i];
        if (Collision.pointInCircle(px, py, bead.getCircle())) {
          this.beads.splice(i, 1);
          this._layoutBeads();
          return bead;
        }
      }
      return null;
    }

    _layoutBeads() {
      const spacing = 36;
      const startY = this.trackTop + 26;
      for (let i = 0; i < this.beads.length; i += 1) {
        const bead = this.beads[i];
        bead.setSeatTarget(
          this.x - bead.width / 2,
          startY + i * spacing - bead.height / 2
        );
      }
    }
  }

  /**
   * Angled crystal bumper supporting fixed, moving, and rotating modes.
   */
  class AbacusBumper {
    constructor(x1, y1, x2, y2, options = {}) {
      this.baseX1 = x1;
      this.baseY1 = y1;
      this.baseX2 = x2;
      this.baseY2 = y2;
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
      this.motion = options.motion || 'fixed';
      this.moveRange = options.moveRange ?? 0;
      this.moveSpeed = options.moveSpeed ?? 1.4;
      this.phaseOffset = options.phaseOffset ?? 0;
      this.rotateSpeed = options.rotateSpeed ?? 0;
      this.elapsed = 0;
      this.baseCx = (x1 + x2) / 2;
      this.baseCy = (y1 + y2) / 2;
      this.cx = this.baseCx;
      this.cy = this.baseCy;
      this.halfLen = Math.hypot(x2 - x1, y2 - y1) / 2;
      this.baseAngle = Math.atan2(y2 - y1, x2 - x1);
      this.angle = this.baseAngle;
      this.hitFlash = 0;
      this._recomputeNormal();
    }

    _recomputeNormal() {
      const dx = this.x2 - this.x1;
      const dy = this.y2 - this.y1;
      const len = Math.hypot(dx, dy) || 1;
      this.nx = -dy / len;
      this.ny = dx / len;
    }

    update(dt) {
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 3);
      }
      if (this.motion !== 'fixed' || this.rotateSpeed !== 0) {
        this.elapsed += dt;
        const offset = Math.sin(this.elapsed * this.moveSpeed + this.phaseOffset) * this.moveRange;
        const dxMove = this.motion === 'horizontal' ? offset : 0;
        const dyMove = this.motion === 'vertical' ? offset : 0;
        this.cx = this.baseCx + dxMove;
        this.cy = this.baseCy + dyMove;
        this.angle = this.baseAngle + this.elapsed * this.rotateSpeed;
        const cosA = Math.cos(this.angle);
        const sinA = Math.sin(this.angle);
        this.x1 = this.cx - cosA * this.halfLen;
        this.y1 = this.cy - sinA * this.halfLen;
        this.x2 = this.cx + cosA * this.halfLen;
        this.y2 = this.cy + sinA * this.halfLen;
        this._recomputeNormal();
      }
    }

    collideWithBead(bead) {
      const contact = Physics.resolveSegmentCollision(
        bead,
        this.x1,
        this.y1,
        this.x2,
        this.y2,
        0.98,
        280
      );
      if (contact) {
        bead.bounces += 1;
        bead.bumperRebounds += 1;
        this.hitFlash = 1;
      }
      return contact;
    }
  }

  /**
   * Paired magical crystal portal that teleports launched beads between A and B.
   */
  class CrystalPortalPair {
    constructor(config) {
      this.id = config.id || 'portal';
      this.ax = config.ax;
      this.ay = config.ay;
      this.bx = config.bx;
      this.by = config.by;
      this.radius = config.radius ?? 20;
      this.color = config.color || '#52e5d8';
      this.elapsed = 0;
      this.flashA = 0;
      this.flashB = 0;
    }

    update(dt) {
      this.elapsed += dt;
      if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 2.5);
      if (this.flashB > 0) this.flashB = Math.max(0, this.flashB - dt * 2.5);
    }

    tryTeleport(bead, context) {
      if (!bead.active || bead.portalCooldown > 0) {
        return null;
      }
      const c = bead.getCenter();
      const triggerR = this.radius + bead.radius * 0.45;
      const distA = Math.hypot(c.x - this.ax, c.y - this.ay);
      const distB = Math.hypot(c.x - this.bx, c.y - this.by);

      let destX = null;
      let destY = null;
      let srcX = null;
      let srcY = null;

      if (distA <= triggerR) {
        srcX = this.ax;
        srcY = this.ay;
        destX = this.bx;
        destY = this.by;
      } else if (distB <= triggerR) {
        srcX = this.bx;
        srcY = this.by;
        destX = this.ax;
        destY = this.ay;
      } else {
        return null;
      }

      bead.x = destX - bead.width / 2;
      bead.y = destY - bead.height / 2;
      if (bead.vy > -120) {
        bead.vy = -Math.max(240, Math.abs(bead.vy));
      }
      bead.portalCooldown = 0.42;
      bead.bounces += 1;
      this.flashA = 1;
      this.flashB = 1;
      if (context && context.audio) {
        context.audio.playChime(980, 0.11, 0.045);
      }
      return { srcX, srcY, destX, destY };
    }
  }

  /**
   * Crystal switch activated by launched beads to open linked Crystal Gates.
   */
  class CrystalSwitch {
    constructor(config) {
      this.id = config.id;
      this.x = config.x;
      this.y = config.y;
      this.radius = config.radius ?? 17;
      this.color = config.color || '#ffd778';
      this.active = false;
      this.hitFlash = 0;
      this.elapsed = 0;
    }

    update(dt) {
      this.elapsed += dt;
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 2.5);
      }
    }

    checkHit(bead, gates, context) {
      if (!bead.active) {
        return false;
      }
      const c = bead.getCenter();
      const dx = c.x - this.x;
      const dy = c.y - this.y;
      const minDist = this.radius + bead.radius;
      if (dx * dx + dy * dy > minDist * minDist) {
        return false;
      }

      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const dot = bead.vx * nx + bead.vy * ny;
      if (dot < 0) {
        bead.vx = (bead.vx - 2 * dot * nx) * 0.94;
        bead.vy = (bead.vy - 2 * dot * ny) * 0.94;
      }
      const push = minDist - dist + 2;
      bead.x += nx * push;
      bead.y += ny * push;
      bead.bounces += 1;
      this.hitFlash = 1;

      const wasActive = this.active;
      this.active = true;
      for (const gate of gates) {
        if (gate.switchId === this.id) {
          gate.open = true;
        }
      }
      if (!wasActive && context && context.score) {
        context.score.add(40);
      }
      if (context && context.audio) {
        context.audio.playChime(wasActive ? 740 : 1040, 0.12, 0.05);
      }
      return true;
    }
  }

  /**
   * Translucent crystal barrier gate opened by a linked CrystalSwitch.
   */
  class CrystalGate {
    constructor(config) {
      this.id = config.id || 'gate';
      this.switchId = config.switchId;
      this.x = config.x;
      this.y = config.y;
      this.width = config.width;
      this.height = config.height;
      this.open = Boolean(config.open);
      this.hitFlash = 0;
    }

    update(dt) {
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 3);
      }
    }

    collideWithBead(bead, context) {
      if (this.open || !bead.active) {
        return false;
      }
      const circle = bead.getCircle();
      if (!Collision.circleRectIntersect(circle, this)) {
        return false;
      }
      const closestX = Math.max(this.x, Math.min(circle.x, this.x + this.width));
      const closestY = Math.max(this.y, Math.min(circle.y, this.y + this.height));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const dist = Math.hypot(dx, dy) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const dot = bead.vx * nx + bead.vy * ny;
      if (dot < 0) {
        bead.vx = (bead.vx - 2 * dot * nx) * 0.92;
        bead.vy = (bead.vy - 2 * dot * ny) * 0.92;
      }
      const push = circle.radius - dist + 2;
      bead.x += nx * push;
      bead.y += ny * push;
      bead.bounces += 1;
      this.hitFlash = 1;
      if (context && context.audio) {
        context.audio.playChime(320, 0.08, 0.03);
      }
      return { x: closestX, y: closestY, nx, ny };
    }
  }

  /**
   * Bonus crystal target that awards points and boosts bead bounce resonance.
   */
  class CrystalTarget {
    constructor(config) {
      this.x = config.x;
      this.y = config.y;
      this.radius = config.radius ?? 16;
      this.bonusPoints = config.bonusPoints ?? 75;
      this.activated = false;
      this.hitFlash = 0;
      this.elapsed = 0;
    }

    update(dt) {
      this.elapsed += dt;
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 2.5);
      }
    }

    checkHit(bead, context) {
      if (!bead.active) {
        return false;
      }
      const c = bead.getCenter();
      const dx = c.x - this.x;
      const dy = c.y - this.y;
      const minDist = this.radius + bead.radius;
      if (dx * dx + dy * dy > minDist * minDist) {
        return false;
      }

      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const dot = bead.vx * nx + bead.vy * ny;
      if (dot < 0) {
        bead.vx = (bead.vx - 2 * dot * nx) * 0.96;
        bead.vy = (bead.vy - 2 * dot * ny) * 0.96;
      }
      const push = minDist - dist + 2;
      bead.x += nx * push;
      bead.y += ny * push;
      bead.bounces += 1;
      this.hitFlash = 1;

      if (!this.activated) {
        this.activated = true;
        if (context && context.score) {
          context.score.add(this.bonusPoints);
        }
        if (context && context.audio) {
          context.audio.playChime(1120, 0.14, 0.05);
        }
      } else if (context && context.audio) {
        context.audio.playChime(880, 0.07, 0.03);
      }
      return true;
    }
  }

  const HAZARD_STATES = Object.freeze({
    INACTIVE: 'inactive',
    WARNING: 'warning',
    ACTIVE: 'active'
  });

  /**
   * Reusable brittle frost fracture hazard supporting fixed/moving zones
   * and timed inactive -> warning -> active state cycles.
   */
  class FrostFractureHazard extends GameObject {
    constructor(options = {}) {
      super({
        ...options,
        tag: 'hazard',
        width: options.width ?? 110,
        height: options.height ?? 26,
        color: '#ff8e9e'
      });

      this.originX = this.x;
      this.originY = this.y;
      this.motion = options.motion || 'fixed'; // 'fixed' | 'horizontal' | 'vertical'
      this.moveRange = options.moveRange ?? 0;
      this.moveSpeed = options.moveSpeed ?? 1.4;
      this.phaseOffset = options.phaseOffset ?? 0;

      this.inactiveDuration = options.inactiveDuration ?? 3.0;
      this.warningDuration = options.warningDuration ?? 1.4;
      this.activeDuration = options.activeDuration ?? 2.2;
      this.cycleTimer = options.initialDelay ?? 0;

      this.hazardState = HAZARD_STATES.INACTIVE;
      this.collidable = false;
      this.motionClock = 0;
      this.pulse = 0;
      this.hitFlash = 0;
    }

    isActive() {
      return this.hazardState === HAZARD_STATES.ACTIVE;
    }

    isWarning() {
      return this.hazardState === HAZARD_STATES.WARNING;
    }

    getWarningProgress() {
      if (!this.isWarning() || this.warningDuration <= 0) {
        return 0;
      }
      const inWarning = this.cycleTimer - this.inactiveDuration;
      return Math.max(0, Math.min(1, inWarning / this.warningDuration));
    }

    update(dt, context) {
      if (!this.active) {
        return;
      }

      const prevState = this.hazardState;
      this.motionClock += dt;
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 3);
      }

      if (this.motion === 'horizontal' && this.moveRange !== 0) {
        this.x = this.originX + Math.sin(this.motionClock * this.moveSpeed + this.phaseOffset) * this.moveRange;
      } else if (this.motion === 'vertical' && this.moveRange !== 0) {
        this.y = this.originY + Math.sin(this.motionClock * this.moveSpeed + this.phaseOffset) * this.moveRange;
      }

      const totalCycle = this.inactiveDuration + this.warningDuration + this.activeDuration;
      if (totalCycle <= 0) {
        this.hazardState = HAZARD_STATES.ACTIVE;
        this.collidable = true;
        return;
      }

      this.cycleTimer = (this.cycleTimer + dt) % totalCycle;
      if (this.cycleTimer < this.inactiveDuration) {
        this.hazardState = HAZARD_STATES.INACTIVE;
        this.collidable = false;
        this.pulse = 0;
      } else if (this.cycleTimer < this.inactiveDuration + this.warningDuration) {
        this.hazardState = HAZARD_STATES.WARNING;
        this.collidable = false;
        this.pulse = 0.5 + 0.5 * Math.sin(this.motionClock * 16);
        if (prevState !== HAZARD_STATES.WARNING && context && context.audio) {
          context.audio.playHazardWarning();
        }
      } else {
        this.hazardState = HAZARD_STATES.ACTIVE;
        this.collidable = true;
        this.pulse = 0.5 + 0.5 * Math.sin(this.motionClock * 8);
      }
    }
  }

  /**
   * Reusable frost-valve abacus puzzle mechanism supporting custom 5-level layouts.
   */
  class AbacusMechanism {
    constructor(config) {
      this.bounds = {
        x: 180,
        y: 86,
        width: 920,
        height: 530
      };
      this.trackTop = 148;
      this.trackBottom = 382;
      this.launcherY = 574;
      this.launcherX = 640;
      this.launcherVx = 0;
      this.launcherAccel = 2200;
      this.launcherMaxSpeed = 480;
      this.aimAngle = -Math.PI / 2;
      this.aimTargetX = 640;
      this.aimTargetY = 440;
      this.targetTrail = [];
      this.beadPalette = config.beadPalette || [1, 2, 5];
      this.selectedValueIndex = 0;
      this.launchSpeed = 640;
      this.minRebounds = config.minRebounds ?? 1;
      this.physicsAccumulator = 0;

      this.columns = this._buildColumns(config.targets || [4, 6, 3]);
      this.bumpers = (config.bumpers || []).map(
        (b) => new AbacusBumper(b.x1, b.y1, b.x2, b.y2, b)
      );
      this.portals = (config.portals || []).map((p) => new CrystalPortalPair(p));
      this.switches = (config.switches || []).map((s) => new CrystalSwitch(s));
      this.gates = (config.gates || []).map((g) => new CrystalGate(g));
      this.crystalTargets = (config.crystalTargets || []).map((t) => new CrystalTarget(t));
      this.hazards = (config.hazards || []).map(
        (h) => new FrostFractureHazard(h)
      );
      this.directShotShield = {
        x: 248,
        y: 394,
        width: 784,
        height: 12,
        flash: 0
      };
      this.impactSparks = [];
      this.reboundNoticeTimer = 0;
      this.hazardNoticeTimer = 0;
      this.ejectCount = 0;
      this.hazardHitCount = 0;
      this.launchedBeads = [];
      this.locked = false;
      this.solved = false;

      if (Array.isArray(config.initialBeads)) {
        for (const preset of config.initialBeads) {
          const col = this.columns[preset.column];
          if (col) {
            const bead = new AbacusBead({
              value: preset.value,
              x: col.x - 16,
              y: this.trackTop
            });
            col.addBead(bead);
          }
        }
      }
    }

    _buildColumns(targets) {
      const count = targets.length;
      const usableWidth = this.bounds.width - 180;
      const startX = this.bounds.x + 90;
      const spacing = count > 1 ? usableWidth / (count - 1) : 0;

      return targets.map((targetSum, idx) => {
        const colX = count === 1 ? this.bounds.x + this.bounds.width / 2 : startX + idx * spacing;
        return new AbacusColumn(idx, {
          x: colX,
          trackTop: this.trackTop,
          trackBottom: this.trackBottom,
          targetSum
        });
      });
    }

    getActiveBeadValue() {
      return this.beadPalette[this.selectedValueIndex] ?? 1;
    }

    cycleBeadValue(dir = 1) {
      const len = this.beadPalette.length;
      this.selectedValueIndex = (this.selectedValueIndex + dir + len) % len;
      return this.getActiveBeadValue();
    }

    getTotalCurrentSum() {
      return this.columns.reduce((sum, col) => sum + col.currentSum, 0);
    }

    getTotalTargetSum() {
      return this.columns.reduce((sum, col) => sum + col.targetSum, 0);
    }

    getCompletionProgress() {
      const total = this.columns.length;
      const matched = this.columns.filter((col) => col.isMatched).length;
      return {
        matched,
        total,
        ratio: total > 0 ? matched / total : 0,
        solved: !this.locked && total > 0 && matched === total
      };
    }

    lock() {
      this.locked = true;
      this.launcherVx = 0;
    }

    unlock() {
      this.locked = false;
    }

    isSolved() {
      return !this.locked && this.columns.length > 0 && this.columns.every((col) => col.isMatched);
    }

    setLauncherPosition(x) {
      const pad = 44;
      this.launcherX = Math.max(
        this.bounds.x + pad,
        Math.min(x, this.bounds.x + this.bounds.width - pad)
      );
    }

    updateLauncher(moveDir, aimDir, dt) {
      if (this.locked) {
        return;
      }
      if (moveDir !== 0) {
        this.launcherVx += moveDir * this.launcherAccel * dt;
        this.launcherVx = Math.max(
          -this.launcherMaxSpeed,
          Math.min(this.launcherMaxSpeed, this.launcherVx)
        );
      } else {
        this.launcherVx *= Math.max(0, 1 - 12 * dt);
        if (Math.abs(this.launcherVx) < 4) {
          this.launcherVx = 0;
        }
      }
      this.setLauncherPosition(this.launcherX + this.launcherVx * dt);

      if (aimDir !== 0) {
        this.aimAngle = Math.max(
          -Math.PI + 0.24,
          Math.min(-0.24, this.aimAngle + aimDir * 1.9 * dt)
        );
      }
      if (moveDir !== 0 || aimDir !== 0) {
        const tx = this.launcherX + Math.cos(this.aimAngle) * 145;
        const ty = this.launcherY - 12 + Math.sin(this.aimAngle) * 145;
        this._recordTargetPoint(tx, ty);
      }
    }

    _recordTargetPoint(tx, ty) {
      const clampedX = Math.max(this.bounds.x + 16, Math.min(this.bounds.x + this.bounds.width - 16, tx));
      const clampedY = Math.max(this.bounds.y + 16, Math.min(this.launcherY - 24, ty));
      const dist = Math.hypot(clampedX - this.aimTargetX, clampedY - this.aimTargetY);
      if (dist >= 3) {
        this.targetTrail.push({ x: this.aimTargetX, y: this.aimTargetY, alpha: 0.78 });
        if (this.targetTrail.length > 14) {
          this.targetTrail.shift();
        }
      }
      this.aimTargetX = clampedX;
      this.aimTargetY = clampedY;
    }

    aimAt(targetX, targetY) {
      if (this.locked) {
        return;
      }
      const dx = targetX - this.launcherX;
      const dy = Math.min(-24, targetY - this.launcherY);
      const angle = Math.atan2(dy, dx);
      this.aimAngle = Math.max(-Math.PI + 0.24, Math.min(-0.24, angle));
      this._recordTargetPoint(targetX, targetY);
    }

    launchBead() {
      if (this.locked || this.launchedBeads.length >= 2) {
        return null;
      }
      const value = this.getActiveBeadValue();
      const bead = new AbacusBead({
        value,
        x: this.launcherX - 16,
        y: this.launcherY - 28,
        vx: Math.cos(this.aimAngle) * this.launchSpeed,
        vy: Math.sin(this.aimAngle) * this.launchSpeed,
        state: 'launched'
      });
      this.launchedBeads.push(bead);
      return bead;
    }

    handlePointerClick(px, py) {
      if (this.locked) {
        return null;
      }
      for (const col of this.columns) {
        const removed = col.removeBeadAtPoint(px, py);
        if (removed) {
          this.ejectCount += 1;
          this.solved = this.isSolved();
          return { action: 'removed', bead: removed, column: col };
        }
      }
      if (Collision.pointInRect(px, py, this.bounds)) {
        this.aimAt(px, py);
        const launched = this.launchBead();
        if (launched) {
          return { action: 'launched', bead: launched };
        }
      }
      return null;
    }

    update(dt, context) {
      for (const bumper of this.bumpers) {
        bumper.update(dt);
      }
      for (const portal of this.portals) {
        portal.update(dt);
      }
      for (const sw of this.switches) {
        sw.update(dt);
      }
      for (const gate of this.gates) {
        gate.update(dt);
      }
      for (const target of this.crystalTargets) {
        target.update(dt);
      }

      for (const hazard of this.hazards) {
        hazard.update(dt, context);
      }
      for (const col of this.columns) {
        col.update(dt);
      }

      if (this.directShotShield.flash > 0) {
        this.directShotShield.flash = Math.max(0, this.directShotShield.flash - dt * 3);
      }
      if (this.reboundNoticeTimer > 0) {
        this.reboundNoticeTimer = Math.max(0, this.reboundNoticeTimer - dt);
      }
      if (this.hazardNoticeTimer > 0) {
        this.hazardNoticeTimer = Math.max(0, this.hazardNoticeTimer - dt);
      }

      for (const t of this.targetTrail) {
        t.alpha = Math.max(0, t.alpha - dt * 3.6);
      }
      this.targetTrail = this.targetTrail.filter((t) => t.alpha > 0.02);

      for (const spark of this.impactSparks) {
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.life -= dt;
      }
      this.impactSparks = this.impactSparks.filter((s) => s.life > 0);

      this.physicsAccumulator = Physics.stepFixed(
        this.physicsAccumulator,
        dt,
        GAME_CONFIG.FIXED_PHYSICS_STEP,
        (fixedDt) => this._stepPhysics(fixedDt, context)
      );

      this.solved = this.isSolved();
    }

    _spawnImpactSparks(x, y, nx, ny, color = '#bdf4ff') {
      for (let i = 0; i < 8; i += 1) {
        const spread = (Math.random() - 0.5) * 1.4;
        const baseAngle = Math.atan2(ny, nx) + spread;
        const speed = 90 + Math.random() * 160;
        this.impactSparks.push({
          x,
          y,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed,
          radius: 1.6 + Math.random() * 2,
          life: 0.28 + Math.random() * 0.18,
          maxLife: 0.46,
          color
        });
      }
    }

    _resolveDirectShotShield(bead, context) {
      const shield = this.directShotShield;
      const circle = bead.getCircle();
      if (!Collision.circleRectIntersect(circle, shield)) {
        return false;
      }

      const closestX = Math.max(shield.x, Math.min(circle.x, shield.x + shield.width));
      const closestY = Math.max(shield.y, Math.min(circle.y, shield.y + shield.height));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const dist = Math.hypot(dx, dy) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;

      const dot = bead.vx * nx + bead.vy * ny;
      if (dot < 0) {
        bead.vx = (bead.vx - 2 * dot * nx) * 0.9;
        bead.vy = (bead.vy - 2 * dot * ny) * 0.9;
      }
      const push = circle.radius - dist + 2;
      bead.x += nx * push;
      bead.y += ny * push;

      if (bead.bounces === 0) {
        shield.flash = 1;
        this.reboundNoticeTimer = 1.4;
        this._spawnImpactSparks(closestX, closestY, nx, ny, '#ffd166');
        if (context && context.audio) {
          context.audio.playChime(280, 0.08, 0.03);
        }
      }
      bead.bounces += 1;
      return true;
    }

    _stepPhysics(dt, context) {
      for (const col of this.columns) {
        for (const bead of col.beads) {
          bead.update(dt, context);
        }
      }

      for (const bead of this.launchedBeads) {
        bead.update(dt, context);

        if (Physics.resolveCircleBounds(bead, this.bounds, 0.92, 8)) {
          bead.bounces += 1;
          const c = bead.getCenter();
          this._spawnImpactSparks(c.x, c.y, 0, 1, '#72e6ff');
          if (bead.y + bead.height >= this.bounds.y + this.bounds.height - 10 && bead.bounces > 1) {
            bead.destroy();
          }
        }

        this._resolveDirectShotShield(bead, context);

        for (const bumper of this.bumpers) {
          const contact = bumper.collideWithBead(bead);
          if (contact) {
            this._spawnImpactSparks(contact.x, contact.y, contact.nx, contact.ny, '#ccf7ff');
            if (context && context.audio) {
              context.audio.playBumperHit(bead.bumperRebounds);
            }
          }
        }

        for (const gate of this.gates) {
          const gateContact = gate.collideWithBead(bead, context);
          if (gateContact) {
            this._spawnImpactSparks(gateContact.x, gateContact.y, gateContact.nx, gateContact.ny, '#ffd778');
          }
        }

        for (const sw of this.switches) {
          if (sw.checkHit(bead, this.gates, context)) {
            this._spawnImpactSparks(sw.x, sw.y, 0, -1, '#86f5b0');
          }
        }

        for (const target of this.crystalTargets) {
          if (target.checkHit(bead, context)) {
            this._spawnImpactSparks(target.x, target.y, 0, -1, '#fde08d');
          }
        }

        for (const portal of this.portals) {
          const tp = portal.tryTeleport(bead, context);
          if (tp) {
            this._spawnImpactSparks(tp.srcX, tp.srcY, 0, -1, portal.color);
            this._spawnImpactSparks(tp.destX, tp.destY, 0, -1, portal.color);
            break;
          }
        }

        this._checkHazardCollisions(bead, context);

        if (!bead.active) {
          continue;
        }

        for (const col of this.columns) {
          for (const seated of col.beads) {
            if (!col.canAcceptBead()) {
              Physics.resolveCircleOverlap(bead, seated, 0.88, true);
            }
          }
        }

        this._checkColumnCapture(bead, context);

        if (bead.bounces > bead.maxBounces) {
          bead.destroy();
        }
      }

      for (let i = 0; i < this.launchedBeads.length; i += 1) {
        const a = this.launchedBeads[i];
        if (!a.active) continue;
        for (let j = i + 1; j < this.launchedBeads.length; j += 1) {
          const b = this.launchedBeads[j];
          if (!b.active) continue;
          Physics.resolveCircleOverlap(a, b, 0.92, false);
        }
      }

      this.launchedBeads = this.launchedBeads.filter((b) => b.active);
    }

    _checkHazardCollisions(bead, context) {
      if (!bead.active) {
        return false;
      }
      const circle = bead.getCircle();
      for (const hazard of this.hazards) {
        if (!hazard.isActive()) {
          continue;
        }
        if (Collision.circleRectIntersect(circle, hazard.getBounds())) {
          hazard.hitFlash = 1;
          this.hazardHitCount += 1;
          this.hazardNoticeTimer = 1.6;
          this._spawnImpactSparks(circle.x, circle.y, 0, 1, '#ff8e9e');
          bead.destroy();

          if (context && context.score) {
            context.score.add(-30);
          }
          if (context && context.timer) {
            context.timer.applyPenalty(5);
          }
          if (context && context.audio) {
            context.audio.playFractureHit();
          }
          return true;
        }
      }
      return false;
    }

    _checkColumnCapture(bead, context) {
      const center = bead.getCenter();
      for (const col of this.columns) {
        const zone = col.getCaptureZone();
        if (Collision.pointInRect(center.x, center.y, zone) && col.canAcceptBead()) {
          // Indirect rebound requirement: beads must meet level's minimum rebound count
          if (bead.bounces < this.minRebounds) {
            if (bead.bounces >= 1) {
              this.reboundNoticeTimer = 1.2;
            }
            return;
          }
          const wasMatched = col.isMatched;
          col.addBead(bead);
          bead.active = false;
          if (col.isMatched && !wasMatched) {
            col.balanceFlash = 1;
            this._spawnImpactSparks(col.x, center.y, 0, -1, '#79f2be');
          }
          if (context && context.score) {
            const reboundBonus = bead.bumperRebounds * 25;
            context.score.add((col.isMatched ? 100 : 25) + reboundBonus);
          }
          if (context && context.audio) {
            if (col.isMatched) {
              context.audio.playColumnBalanced();
            } else {
              context.audio.playChime(700, 0.08, 0.04);
            }
          }
          break;
        }
      }
    }
  }

  /**
   * Base blueprint for five-level puzzle implementations.
   */
  class BaseLevel {
    constructor(definition) {
      this.id = definition.id;
      this.code = definition.code;
      this.name = definition.name;
      this.difficulty = definition.difficulty;
      this.description = definition.description;
      this.previewImage = definition.previewImage;
      this.bgKey = definition.bgKey;
      this.timeLimit = definition.timeLimit;
      this.targetScore = definition.targetScore;
      this.abacusConfig = definition.abacusConfig;
      this.abacus = null;
      this.elapsed = 0;
      this.entities = [];
      this.collisionCount = 0;
      this.context = null;
    }

    init(context) {
      this.elapsed = 0;
      this.collisionCount = 0;
      this.entities = [];
      this.context = context;
      this.abacus = new AbacusMechanism(this.abacusConfig || {});
      this.tutorial = this.id === 1
        ? {
            step: 0,
            completed: false,
            cycledBead: false,
            hadRebound: false,
            steps: [
              'STEP 1/3: Aim at a glowing side angled bumper & Click (or Space) to bank a bead!',
              'STEP 2/3: Press [Q/E] to switch +1 / +2 beads and match each column TARGET sum!',
              'STEP 3/3: Watch for amber Frost Fracture warnings. Click any seated bead to eject. Balance all 3 columns!'
            ]
          }
        : null;
    }

    _updateTutorialProgress() {
      if (!this.tutorial || this.tutorial.completed || !this.abacus) {
        return;
      }
      if (this.tutorial.step === 0) {
        const rebounding = this.abacus.launchedBeads.some((b) => b.bumperRebounds >= 1);
        const totalBeads = this.abacus.columns.reduce((s, c) => s + c.beads.length, 0);
        if (rebounding || totalBeads > 1) {
          this.tutorial.hadRebound = true;
          this.tutorial.step = 1;
        }
      } else if (this.tutorial.step === 1) {
        const matchedAny = this.abacus.columns.some((c) => c.isMatched);
        if (matchedAny || this.tutorial.cycledBead) {
          this.tutorial.step = 2;
        }
      }
      if (this.abacus.isSolved()) {
        this.tutorial.completed = true;
      }
    }

    spawnEntity(entity) {
      this.entities.push(entity);
      return entity;
    }

    removeInactiveEntities() {
      this.entities = this.entities.filter((entity) => entity.active);
    }

    update(dt, context) {
      this.elapsed += dt;

      if (this.abacus) {
        this.abacus.update(dt, context);
        this._updateTutorialProgress();
      }

      for (const entity of this.entities) {
        entity.update(dt, context);
      }

      const pairs = Collision.findCollisions(this.entities);
      this.collisionCount = pairs.length;
      for (const [a, b] of pairs) {
        a.onCollision(b);
        b.onCollision(a);
      }

      this.removeInactiveEntities();
    }

    cleanup() {
      for (const entity of this.entities) {
        entity.destroy();
      }
      this.entities = [];
      this.abacus = null;
      this.context = null;
    }
  }

  /**
   * Registry of the five planned game levels with distinct abacus configurations.
   */
  const LEVEL_DEFINITIONS = Object.freeze([
    {
      id: 1,
      code: 'LEVEL 01',
      name: 'Enchanted Forest',
      difficulty: 'NOVICE',
      difficultyClass: 'diff-novice',
      description: 'Peaceful woodland glade of giant trees, wildflowers, and glowing sapphire crystals.',
      previewFile: 'level_01_enchanted_forest.png',
      previewImage: 'assets/images/level_01_enchanted_forest.png',
      bgKey: 'levelBg1',
      timeLimit: 90,
      targetScore: 500,
      abacusConfig: {
        targets: [3, 4, 2],
        beadPalette: [1, 2],
        initialBeads: [{ column: 1, value: 1 }],
        bumpers: [
          { x1: 192, y1: 318, x2: 244, y2: 248 },
          { x1: 1088, y1: 318, x2: 1036, y2: 248 }
        ],
        hazards: [
          {
            x: 585,
            y: 472,
            width: 110,
            height: 24,
            motion: 'fixed',
            inactiveDuration: 7.0,
            warningDuration: 2.2,
            activeDuration: 1.8,
            initialDelay: 0
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 2,
      code: 'LEVEL 02',
      name: 'Crystal Ruins',
      difficulty: 'ADEPT',
      difficultyClass: 'diff-adept',
      description: 'Ancient mossy temple hidden in the woods with turquoise crystal pillars and waterfalls.',
      previewFile: 'level_02_crystal_ruins.png',
      previewImage: 'assets/images/level_02_crystal_ruins.png',
      bgKey: 'levelBg2',
      timeLimit: 120,
      targetScore: 1000,
      abacusConfig: {
        targets: [7, 5, 9, 6],
        beadPalette: [1, 2, 5],
        minRebounds: 2,
        initialBeads: [
          { column: 0, value: 2 },
          { column: 2, value: 1 },
          { column: 3, value: 1 }
        ],
        bumpers: [
          { x1: 192, y1: 328, x2: 244, y2: 256 },
          { x1: 1088, y1: 328, x2: 1036, y2: 256 },
          { x1: 240, y1: 486, x2: 310, y2: 432 },
          { x1: 600, y1: 454, x2: 680, y2: 454, motion: 'horizontal', moveRange: 110, moveSpeed: 1.15 },
          { x1: 1040, y1: 486, x2: 970, y2: 432 }
        ],
        hazards: [
          {
            x: 580,
            y: 498,
            width: 120,
            height: 24,
            motion: 'horizontal',
            moveRange: 150,
            moveSpeed: 1.25,
            inactiveDuration: 3.0,
            warningDuration: 1.5,
            activeDuration: 2.2,
            initialDelay: 0.4
          },
          {
            x: 590,
            y: 418,
            width: 100,
            height: 22,
            motion: 'fixed',
            inactiveDuration: 3.6,
            warningDuration: 1.5,
            activeDuration: 2.0,
            initialDelay: 2.8
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 3,
      code: 'LEVEL 03',
      name: 'Whispering Woods',
      difficulty: 'HARD',
      difficultyClass: 'diff-hard',
      description: 'Dreamy deep forest lit by glowing mushrooms, hanging vines, and drifting fireflies.',
      previewFile: 'level_03_whispering_woods.png',
      previewImage: 'assets/images/level_03_whispering_woods.png',
      bgKey: 'levelBg3',
      timeLimit: 135,
      targetScore: 1500,
      abacusConfig: {
        targets: [8, 10, 6, 12, 9],
        beadPalette: [1, 3, 5],
        minRebounds: 2,
        initialBeads: [
          { column: 0, value: 3 },
          { column: 2, value: 1 },
          { column: 4, value: 3 }
        ],
        bumpers: [
          { x1: 192, y1: 328, x2: 244, y2: 254 },
          { x1: 1088, y1: 328, x2: 1036, y2: 254 },
          { x1: 230, y1: 492, x2: 300, y2: 438 },
          { x1: 420, y1: 468, x2: 478, y2: 426 },
          { x1: 600, y1: 454, x2: 680, y2: 454, motion: 'horizontal', moveRange: 120, moveSpeed: 1.25 },
          { x1: 860, y1: 468, x2: 802, y2: 426 },
          { x1: 1050, y1: 492, x2: 980, y2: 438 }
        ],
        portals: [
          { id: 'w3', ax: 265, ay: 420, bx: 1015, by: 230, color: '#52e5d8' }
        ],
        hazards: [
          {
            x: 580,
            y: 424,
            width: 116,
            height: 22,
            motion: 'horizontal',
            moveRange: 175,
            moveSpeed: 1.4,
            phaseOffset: 0,
            inactiveDuration: 2.8,
            warningDuration: 1.4,
            activeDuration: 2.3,
            initialDelay: 0.3
          },
          {
            x: 580,
            y: 500,
            width: 116,
            height: 22,
            motion: 'horizontal',
            moveRange: 175,
            moveSpeed: 1.4,
            phaseOffset: Math.PI,
            inactiveDuration: 2.8,
            warningDuration: 1.4,
            activeDuration: 2.3,
            initialDelay: 2.2
          },
          {
            x: 345,
            y: 458,
            width: 68,
            height: 22,
            motion: 'vertical',
            moveRange: 24,
            moveSpeed: 1.6,
            inactiveDuration: 3.2,
            warningDuration: 1.4,
            activeDuration: 2.0,
            initialDelay: 1.1
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 4,
      code: 'LEVEL 04',
      name: 'Floating Gardens',
      difficulty: 'EXPERT',
      difficultyClass: 'diff-expert',
      description: 'Skyborne mossy islands linked by cascading waterfalls, giant blooms, and stone bridges.',
      previewFile: 'level_04_floating_gardens.png',
      previewImage: 'assets/images/level_04_floating_gardens.png',
      bgKey: 'levelBg4',
      timeLimit: 150,
      targetScore: 2200,
      abacusConfig: {
        targets: [11, 14, 9, 16, 12],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 2,
        initialBeads: [
          { column: 0, value: 5 },
          { column: 2, value: 3 },
          { column: 4, value: 2 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 230, y1: 495, x2: 305, y2: 438 },
          { x1: 440, y1: 472, x2: 505, y2: 428, rotateSpeed: 0.7 },
          { x1: 598, y1: 454, x2: 640, y2: 424 },
          { x1: 682, y1: 454, x2: 640, y2: 424 },
          { x1: 840, y1: 472, x2: 775, y2: 428, rotateSpeed: -0.7 },
          { x1: 1050, y1: 495, x2: 975, y2: 438 }
        ],
        portals: [
          { id: 'fg4', ax: 308, ay: 428, bx: 972, by: 228, color: '#a5b4fc' }
        ],
        hazards: [
          {
            x: 580,
            y: 436,
            width: 120,
            height: 22,
            motion: 'horizontal',
            moveRange: 195,
            moveSpeed: 1.85,
            phaseOffset: 0,
            inactiveDuration: 2.4,
            warningDuration: 1.25,
            activeDuration: 2.3,
            initialDelay: 0
          },
          {
            x: 580,
            y: 506,
            width: 120,
            height: 22,
            motion: 'horizontal',
            moveRange: 195,
            moveSpeed: 1.85,
            phaseOffset: Math.PI,
            inactiveDuration: 2.4,
            warningDuration: 1.25,
            activeDuration: 2.3,
            initialDelay: 2.0
          },
          {
            x: 342,
            y: 458,
            width: 70,
            height: 22,
            motion: 'vertical',
            moveRange: 30,
            moveSpeed: 2.0,
            inactiveDuration: 2.6,
            warningDuration: 1.25,
            activeDuration: 2.1,
            initialDelay: 1.0
          },
          {
            x: 868,
            y: 458,
            width: 70,
            height: 22,
            motion: 'vertical',
            moveRange: 30,
            moveSpeed: 2.0,
            phaseOffset: Math.PI,
            inactiveDuration: 2.6,
            warningDuration: 1.25,
            activeDuration: 2.1,
            initialDelay: 2.8
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 5,
      code: 'LEVEL 05',
      name: 'Ancient Sanctuary',
      difficulty: 'MASTER',
      difficultyClass: 'diff-master',
      description: 'Grand overgrown forest sanctum of crystal fountains, radiant runes, and golden mist.',
      previewFile: 'level_05_ancient_sanctuary.png',
      previewImage: 'assets/images/level_05_ancient_sanctuary.png',
      bgKey: 'levelBg5',
      timeLimit: 180,
      targetScore: 3000,
      abacusConfig: {
        targets: [15, 19, 13, 21, 17],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 3,
        initialBeads: [
          { column: 0, value: 5 },
          { column: 2, value: 3 },
          { column: 4, value: 5 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 194, y1: 196, x2: 228, y2: 152 },
          { x1: 1086, y1: 196, x2: 1052, y2: 152 },
          { x1: 220, y1: 495, x2: 295, y2: 438 },
          { x1: 420, y1: 472, x2: 480, y2: 432, rotateSpeed: 0.75 },
          { x1: 605, y1: 462, x2: 675, y2: 462, motion: 'horizontal', moveRange: 130, moveSpeed: 1.35 },
          { x1: 860, y1: 472, x2: 800, y2: 432 },
          { x1: 1060, y1: 495, x2: 985, y2: 438 }
        ],
        switches: [
          { id: 's5', x: 470, y: 518, color: '#fde08d' }
        ],
        gates: [
          { id: 'g5', switchId: 's5', x: 595, y: 374, width: 90, height: 14 }
        ],
        hazards: [
          {
            x: 580,
            y: 436,
            width: 116,
            height: 22,
            motion: 'horizontal',
            moveRange: 210,
            moveSpeed: 1.95,
            phaseOffset: 0,
            inactiveDuration: 2.2,
            warningDuration: 1.2,
            activeDuration: 2.3,
            initialDelay: 0
          },
          {
            x: 580,
            y: 506,
            width: 116,
            height: 22,
            motion: 'horizontal',
            moveRange: 210,
            moveSpeed: 1.95,
            phaseOffset: Math.PI,
            inactiveDuration: 2.2,
            warningDuration: 1.2,
            activeDuration: 2.3,
            initialDelay: 1.8
          },
          {
            x: 342,
            y: 455,
            width: 72,
            height: 22,
            motion: 'vertical',
            moveRange: 30,
            moveSpeed: 2.1,
            inactiveDuration: 2.4,
            warningDuration: 1.2,
            activeDuration: 2.1,
            initialDelay: 0.9
          },
          {
            x: 866,
            y: 455,
            width: 72,
            height: 22,
            motion: 'vertical',
            moveRange: 30,
            moveSpeed: 2.1,
            phaseOffset: Math.PI,
            inactiveDuration: 2.4,
            warningDuration: 1.2,
            activeDuration: 2.1,
            initialDelay: 2.6
          },
          {
            x: 590,
            y: 472,
            width: 100,
            height: 20,
            motion: 'fixed',
            inactiveDuration: 3.0,
            warningDuration: 1.2,
            activeDuration: 1.8,
            initialDelay: 1.4
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 6,
      code: 'LEVEL 06',
      name: 'Frostfall Valley',
      difficulty: 'HARD',
      difficultyClass: 'diff-hard',
      description: 'Enchanted green forest with frozen waterfalls, icy pathways, and sapphire crystals.',
      previewFile: 'level_06_frostfall_valley.png',
      previewImage: 'assets/images/level_06_frostfall_valley.png',
      bgKey: 'levelBg6',
      timeLimit: 195,
      targetScore: 3600,
      abacusConfig: {
        targets: [16, 20, 14, 22, 18],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 3,
        initialBeads: [
          { column: 0, value: 5 },
          { column: 2, value: 2 },
          { column: 4, value: 3 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 194, y1: 196, x2: 228, y2: 152 },
          { x1: 1086, y1: 196, x2: 1052, y2: 152 },
          { x1: 220, y1: 495, x2: 295, y2: 438 },
          { x1: 415, y1: 472, x2: 478, y2: 430, motion: 'vertical', moveRange: 26, moveSpeed: 1.4 },
          { x1: 602, y1: 460, x2: 678, y2: 460, motion: 'horizontal', moveRange: 135, moveSpeed: 1.45 },
          { x1: 865, y1: 472, x2: 802, y2: 430 },
          { x1: 1060, y1: 495, x2: 985, y2: 438 }
        ],
        portals: [
          { id: 'fv6', ax: 268, ay: 424, bx: 1012, by: 228, color: '#67e8f9' }
        ],
        hazards: [
          {
            x: 576,
            y: 434,
            width: 120,
            height: 22,
            motion: 'horizontal',
            moveRange: 215,
            moveSpeed: 2.0,
            phaseOffset: 0,
            inactiveDuration: 2.1,
            warningDuration: 1.15,
            activeDuration: 2.35,
            initialDelay: 0
          },
          {
            x: 576,
            y: 506,
            width: 120,
            height: 22,
            motion: 'horizontal',
            moveRange: 215,
            moveSpeed: 2.0,
            phaseOffset: Math.PI,
            inactiveDuration: 2.1,
            warningDuration: 1.15,
            activeDuration: 2.35,
            initialDelay: 1.6
          },
          {
            x: 338,
            y: 454,
            width: 74,
            height: 22,
            motion: 'vertical',
            moveRange: 32,
            moveSpeed: 2.15,
            inactiveDuration: 2.3,
            warningDuration: 1.15,
            activeDuration: 2.15,
            initialDelay: 0.8
          },
          {
            x: 868,
            y: 454,
            width: 74,
            height: 22,
            motion: 'vertical',
            moveRange: 32,
            moveSpeed: 2.15,
            phaseOffset: Math.PI,
            inactiveDuration: 2.3,
            warningDuration: 1.15,
            activeDuration: 2.15,
            initialDelay: 2.4
          },
          {
            x: 588,
            y: 470,
            width: 104,
            height: 20,
            motion: 'fixed',
            inactiveDuration: 2.8,
            warningDuration: 1.15,
            activeDuration: 1.9,
            initialDelay: 1.2
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 7,
      code: 'LEVEL 07',
      name: 'Crystal Caverns',
      difficulty: 'HARD',
      difficultyClass: 'diff-hard',
      description: 'Magical underground caves with turquoise crystal formations and mossy stone ruins.',
      previewFile: 'level_07_crystal_caverns.png',
      previewImage: 'assets/images/level_07_crystal_caverns.png',
      bgKey: 'levelBg7',
      timeLimit: 210,
      targetScore: 4200,
      abacusConfig: {
        targets: [18, 23, 15, 25, 19],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 3,
        initialBeads: [
          { column: 1, value: 5 },
          { column: 3, value: 5 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 194, y1: 196, x2: 228, y2: 152 },
          { x1: 1086, y1: 196, x2: 1052, y2: 152 },
          { x1: 220, y1: 496, x2: 292, y2: 438 },
          { x1: 392, y1: 474, x2: 452, y2: 432, rotateSpeed: 0.85 },
          { x1: 598, y1: 454, x2: 640, y2: 424 },
          { x1: 682, y1: 454, x2: 640, y2: 424 },
          { x1: 888, y1: 474, x2: 828, y2: 432, rotateSpeed: -0.85 },
          { x1: 1060, y1: 496, x2: 988, y2: 438 }
        ],
        switches: [
          { id: 's7', x: 810, y: 518, color: '#2dd4bf' }
        ],
        gates: [
          { id: 'g7', switchId: 's7', x: 595, y: 374, width: 90, height: 14 }
        ],
        crystalTargets: [
          { x: 640, y: 245, bonusPoints: 75 }
        ],
        hazards: [
          {
            x: 572,
            y: 432,
            width: 124,
            height: 22,
            motion: 'horizontal',
            moveRange: 225,
            moveSpeed: 2.15,
            phaseOffset: 0,
            inactiveDuration: 2.0,
            warningDuration: 1.1,
            activeDuration: 2.4,
            initialDelay: 0
          },
          {
            x: 572,
            y: 506,
            width: 124,
            height: 22,
            motion: 'horizontal',
            moveRange: 225,
            moveSpeed: 2.15,
            phaseOffset: Math.PI,
            inactiveDuration: 2.0,
            warningDuration: 1.1,
            activeDuration: 2.4,
            initialDelay: 1.5
          },
          {
            x: 334,
            y: 454,
            width: 76,
            height: 22,
            motion: 'vertical',
            moveRange: 34,
            moveSpeed: 2.25,
            inactiveDuration: 2.2,
            warningDuration: 1.1,
            activeDuration: 2.2,
            initialDelay: 0.7
          },
          {
            x: 870,
            y: 454,
            width: 76,
            height: 22,
            motion: 'vertical',
            moveRange: 34,
            moveSpeed: 2.25,
            phaseOffset: Math.PI,
            inactiveDuration: 2.2,
            warningDuration: 1.1,
            activeDuration: 2.2,
            initialDelay: 2.2
          },
          {
            x: 586,
            y: 470,
            width: 108,
            height: 20,
            motion: 'fixed',
            inactiveDuration: 2.6,
            warningDuration: 1.1,
            activeDuration: 2.0,
            initialDelay: 1.1
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 8,
      code: 'LEVEL 08',
      name: 'Moonlit Frostwood',
      difficulty: 'VERY HARD',
      difficultyClass: 'diff-very-hard',
      description: 'Enchanted forest under silver moonlight with frozen trees and glowing blue wards.',
      previewFile: 'level_08_moonlit_frostwood.png',
      previewImage: 'assets/images/level_08_moonlit_frostwood.png',
      bgKey: 'levelBg8',
      timeLimit: 225,
      targetScore: 4800,
      abacusConfig: {
        targets: [14, 19, 12, 22, 16, 15],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 3,
        initialBeads: [
          { column: 0, value: 3 },
          { column: 3, value: 5 },
          { column: 5, value: 2 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 194, y1: 196, x2: 228, y2: 152 },
          { x1: 1086, y1: 196, x2: 1052, y2: 152 },
          { x1: 220, y1: 496, x2: 292, y2: 438 },
          { x1: 392, y1: 474, x2: 452, y2: 432, rotateSpeed: 0.9 },
          { x1: 598, y1: 454, x2: 640, y2: 424 },
          { x1: 682, y1: 454, x2: 640, y2: 424 },
          { x1: 888, y1: 474, x2: 828, y2: 432, motion: 'vertical', moveRange: 28, moveSpeed: 1.5 },
          { x1: 1060, y1: 496, x2: 988, y2: 438 }
        ],
        portals: [
          { id: 'm8a', ax: 262, ay: 424, bx: 1018, by: 226, color: '#93c5fd' },
          { id: 'm8b', ax: 1018, ay: 424, bx: 262, by: 226, color: '#52e5d8' }
        ],
        hazards: [
          {
            x: 572,
            y: 430,
            width: 124,
            height: 22,
            motion: 'horizontal',
            moveRange: 235,
            moveSpeed: 2.25,
            phaseOffset: 0,
            inactiveDuration: 1.9,
            warningDuration: 1.05,
            activeDuration: 2.4,
            initialDelay: 0
          },
          {
            x: 572,
            y: 506,
            width: 124,
            height: 22,
            motion: 'horizontal',
            moveRange: 235,
            moveSpeed: 2.25,
            phaseOffset: Math.PI,
            inactiveDuration: 1.9,
            warningDuration: 1.05,
            activeDuration: 2.4,
            initialDelay: 1.4
          },
          {
            x: 330,
            y: 452,
            width: 76,
            height: 22,
            motion: 'vertical',
            moveRange: 36,
            moveSpeed: 2.3,
            inactiveDuration: 2.1,
            warningDuration: 1.05,
            activeDuration: 2.25,
            initialDelay: 0.6
          },
          {
            x: 874,
            y: 452,
            width: 76,
            height: 22,
            motion: 'vertical',
            moveRange: 36,
            moveSpeed: 2.3,
            phaseOffset: Math.PI,
            inactiveDuration: 2.1,
            warningDuration: 1.05,
            activeDuration: 2.25,
            initialDelay: 2.1
          },
          {
            x: 586,
            y: 468,
            width: 108,
            height: 20,
            motion: 'fixed',
            inactiveDuration: 2.4,
            warningDuration: 1.05,
            activeDuration: 2.0,
            initialDelay: 1.0
          },
          {
            x: 472,
            y: 494,
            width: 76,
            height: 20,
            motion: 'vertical',
            moveRange: 24,
            moveSpeed: 2.1,
            inactiveDuration: 2.5,
            warningDuration: 1.05,
            activeDuration: 1.9,
            initialDelay: 1.8
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 9,
      code: 'LEVEL 09',
      name: 'Frozen Sky Kingdom',
      difficulty: 'VERY HARD',
      difficultyClass: 'diff-very-hard',
      description: 'Floating sky islands linked by crystal bridges, waterfalls, and celestial gardens.',
      previewFile: 'level_09_frozen_sky_kingdom.png',
      previewImage: 'assets/images/level_09_frozen_sky_kingdom.png',
      bgKey: 'levelBg9',
      timeLimit: 240,
      targetScore: 5500,
      abacusConfig: {
        targets: [17, 24, 15, 26, 20, 18],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 4,
        initialBeads: [
          { column: 1, value: 5 },
          { column: 4, value: 3 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 194, y1: 196, x2: 228, y2: 152 },
          { x1: 1086, y1: 196, x2: 1052, y2: 152 },
          { x1: 220, y1: 496, x2: 292, y2: 438 },
          { x1: 392, y1: 474, x2: 452, y2: 432, motion: 'vertical', moveRange: 28, moveSpeed: 1.55 },
          { x1: 598, y1: 454, x2: 640, y2: 424 },
          { x1: 682, y1: 454, x2: 640, y2: 424 },
          { x1: 602, y1: 492, x2: 678, y2: 492, motion: 'horizontal', moveRange: 140, moveSpeed: 1.55 },
          { x1: 888, y1: 474, x2: 828, y2: 432, rotateSpeed: -0.95 },
          { x1: 1060, y1: 496, x2: 988, y2: 438 }
        ],
        portals: [
          { id: 'f9', ax: 274, ay: 426, bx: 1006, by: 228, color: '#c4b5fd' }
        ],
        switches: [
          { id: 's9', x: 472, y: 522, color: '#fde08d' }
        ],
        gates: [
          { id: 'g9', switchId: 's9', x: 595, y: 374, width: 90, height: 14 }
        ],
        hazards: [
          {
            x: 570,
            y: 428,
            width: 128,
            height: 22,
            motion: 'horizontal',
            moveRange: 245,
            moveSpeed: 2.35,
            phaseOffset: 0,
            inactiveDuration: 1.85,
            warningDuration: 1.0,
            activeDuration: 2.45,
            initialDelay: 0
          },
          {
            x: 570,
            y: 508,
            width: 128,
            height: 22,
            motion: 'horizontal',
            moveRange: 245,
            moveSpeed: 2.35,
            phaseOffset: Math.PI,
            inactiveDuration: 1.85,
            warningDuration: 1.0,
            activeDuration: 2.45,
            initialDelay: 1.3
          },
          {
            x: 326,
            y: 450,
            width: 78,
            height: 22,
            motion: 'vertical',
            moveRange: 38,
            moveSpeed: 2.4,
            inactiveDuration: 2.0,
            warningDuration: 1.0,
            activeDuration: 2.3,
            initialDelay: 0.5
          },
          {
            x: 876,
            y: 450,
            width: 78,
            height: 22,
            motion: 'vertical',
            moveRange: 38,
            moveSpeed: 2.4,
            phaseOffset: Math.PI,
            inactiveDuration: 2.0,
            warningDuration: 1.0,
            activeDuration: 2.3,
            initialDelay: 2.0
          },
          {
            x: 470,
            y: 492,
            width: 80,
            height: 20,
            motion: 'vertical',
            moveRange: 26,
            moveSpeed: 2.2,
            inactiveDuration: 2.3,
            warningDuration: 1.0,
            activeDuration: 2.0,
            initialDelay: 1.5
          },
          {
            x: 730,
            y: 492,
            width: 80,
            height: 20,
            motion: 'vertical',
            moveRange: 26,
            moveSpeed: 2.2,
            phaseOffset: Math.PI,
            inactiveDuration: 2.3,
            warningDuration: 1.0,
            activeDuration: 2.0,
            initialDelay: 2.7
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    },
    {
      id: 10,
      code: 'LEVEL 10',
      name: 'Eternal Crystal Sanctuary',
      difficulty: 'EXPERT',
      difficultyClass: 'diff-master',
      description: 'Grand ancient temple of giant sapphire crystals and magical frozen waterfalls.',
      previewFile: 'level_10_eternal_crystal_sanctuary.png',
      previewImage: 'assets/images/level_10_eternal_crystal_sanctuary.png',
      bgKey: 'levelBg10',
      timeLimit: 270,
      targetScore: 6500,
      abacusConfig: {
        targets: [21, 28, 19, 30, 24, 22],
        beadPalette: [1, 2, 3, 5],
        minRebounds: 4,
        initialBeads: [
          { column: 0, value: 5 },
          { column: 2, value: 3 },
          { column: 5, value: 5 }
        ],
        bumpers: [
          { x1: 192, y1: 326, x2: 244, y2: 250 },
          { x1: 1088, y1: 326, x2: 1036, y2: 250 },
          { x1: 194, y1: 196, x2: 228, y2: 152 },
          { x1: 1086, y1: 196, x2: 1052, y2: 152 },
          { x1: 220, y1: 496, x2: 292, y2: 438 },
          { x1: 386, y1: 474, x2: 446, y2: 432, rotateSpeed: 1.0 },
          { x1: 598, y1: 454, x2: 640, y2: 424 },
          { x1: 682, y1: 454, x2: 640, y2: 424 },
          { x1: 596, y1: 492, x2: 684, y2: 492, motion: 'horizontal', moveRange: 145, moveSpeed: 1.6 },
          { x1: 894, y1: 474, x2: 834, y2: 432, rotateSpeed: -1.0 },
          { x1: 1060, y1: 496, x2: 988, y2: 438 },
          { x1: 510, y1: 442, x2: 554, y2: 418, motion: 'vertical', moveRange: 24, moveSpeed: 1.5 }
        ],
        portals: [
          { id: 'e10a', ax: 262, ay: 424, bx: 1018, by: 226, color: '#52e5d8' },
          { id: 'e10b', ax: 1018, ay: 424, bx: 262, by: 226, color: '#fcd34d' }
        ],
        switches: [
          { id: 's10', x: 808, y: 522, color: '#fcd34d' }
        ],
        gates: [
          { id: 'g10', switchId: 's10', x: 595, y: 374, width: 90, height: 14 }
        ],
        crystalTargets: [
          { x: 460, y: 245, bonusPoints: 75 },
          { x: 820, y: 245, bonusPoints: 75 }
        ],
        hazards: [
          {
            x: 568,
            y: 428,
            width: 132,
            height: 22,
            motion: 'horizontal',
            moveRange: 250,
            moveSpeed: 2.45,
            phaseOffset: 0,
            inactiveDuration: 1.75,
            warningDuration: 0.95,
            activeDuration: 2.5,
            initialDelay: 0
          },
          {
            x: 568,
            y: 508,
            width: 132,
            height: 22,
            motion: 'horizontal',
            moveRange: 250,
            moveSpeed: 2.45,
            phaseOffset: Math.PI,
            inactiveDuration: 1.75,
            warningDuration: 0.95,
            activeDuration: 2.5,
            initialDelay: 1.2
          },
          {
            x: 324,
            y: 450,
            width: 80,
            height: 22,
            motion: 'vertical',
            moveRange: 38,
            moveSpeed: 2.45,
            inactiveDuration: 1.9,
            warningDuration: 0.95,
            activeDuration: 2.35,
            initialDelay: 0.5
          },
          {
            x: 876,
            y: 450,
            width: 80,
            height: 22,
            motion: 'vertical',
            moveRange: 38,
            moveSpeed: 2.45,
            phaseOffset: Math.PI,
            inactiveDuration: 1.9,
            warningDuration: 0.95,
            activeDuration: 2.35,
            initialDelay: 1.9
          },
          {
            x: 468,
            y: 492,
            width: 82,
            height: 20,
            motion: 'vertical',
            moveRange: 28,
            moveSpeed: 2.3,
            inactiveDuration: 2.1,
            warningDuration: 0.95,
            activeDuration: 2.1,
            initialDelay: 1.4
          },
          {
            x: 730,
            y: 492,
            width: 82,
            height: 20,
            motion: 'vertical',
            moveRange: 28,
            moveSpeed: 2.3,
            phaseOffset: Math.PI,
            inactiveDuration: 2.1,
            warningDuration: 0.95,
            activeDuration: 2.1,
            initialDelay: 2.6
          },
          {
            x: 586,
            y: 468,
            width: 108,
            height: 20,
            motion: 'fixed',
            inactiveDuration: 2.3,
            warningDuration: 0.95,
            activeDuration: 2.0,
            initialDelay: 0.9
          }
        ]
      },
      create: (def) => new BaseLevel(def)
    }
  ]);

  /**
   * Coordinates level loading, progression, and restarts across 5 levels.
   */
  class LevelManager {
    constructor(definitions) {
      this.definitions = definitions;
      this.currentIndex = 0;
      this.currentLevel = null;
    }

    get totalLevels() {
      return this.definitions.length;
    }

    hasNextLevel() {
      return this.currentIndex + 1 < this.definitions.length;
    }

    loadLevel(index, context) {
      if (index < 0 || index >= this.definitions.length) {
        return null;
      }
      if (this.currentLevel) {
        this.currentLevel.cleanup();
      }
      this.currentIndex = index;
      const def = this.definitions[index];
      this.currentLevel = def.create(def);
      this.currentLevel.init(context);
      return this.currentLevel;
    }

    nextLevel(context) {
      if (!this.hasNextLevel()) {
        return null;
      }
      return this.loadLevel(this.currentIndex + 1, context);
    }

    restartLevel(context) {
      return this.loadLevel(this.currentIndex, context);
    }

    update(dt, context) {
      if (this.currentLevel) {
        this.currentLevel.update(dt, context);
      }
    }
  }

  /**
   * Pure Canvas 2D renderer separated from game logic and state mutation.
   */
  class GameRenderer {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) {
        throw new Error('Unable to acquire 2D rendering context from canvas.');
      }
      this.config = config;
    }

    render(game) {
      const ctx = this.ctx;
      const { VIRTUAL_WIDTH, VIRTUAL_HEIGHT } = this.config;

      ctx.save();
      ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
      ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      this._renderEnvironmentBackdrop(ctx, game);
      this._renderForestAtmosphere(ctx, game);
      this._renderCryoMotes(ctx, game.motes);

      const state = game.stateManager.current;
      if (state === GAME_STATES.MENU) {
        this._renderFrostValveAbacus(ctx, game);
      } else if (state === GAME_STATES.EXITED) {
        this._renderExitedOverlay(ctx);
      } else if (
        state === GAME_STATES.PLAYING ||
        state === GAME_STATES.PAUSED ||
        state === GAME_STATES.LEVEL_COMPLETE ||
        state === GAME_STATES.GAME_OVER ||
        state === GAME_STATES.VICTORY
      ) {
        this._renderPlayingHUD(ctx, game);
        if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED || state === GAME_STATES.GAME_OVER) {
          this._renderPlayingStage(ctx, game.levelManager.currentLevel, game);
          this._renderEntities(ctx, game.levelManager.currentLevel);
        }
        if (state === GAME_STATES.PAUSED) {
          this._renderPauseOverlay(ctx);
        }
      }

      ctx.restore();
    }

    _renderEnvironmentBackdrop(ctx, game) {
      const { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, THEME } = this.config;
      const state = game.stateManager.current;
      const activeLevel = game.levelManager.currentLevel;

      let bgImg = game.assets.getImage('menuBg');
      if (
        state === GAME_STATES.LEVEL_SELECT ||
        state === GAME_STATES.HOW_TO_PLAY ||
        state === GAME_STATES.ACHIEVEMENTS
      ) {
        bgImg = game.assets.getImage('levelSelectBg') || bgImg;
      } else if (
        (state === GAME_STATES.PLAYING ||
          state === GAME_STATES.PAUSED ||
          state === GAME_STATES.LEVEL_COMPLETE ||
          state === GAME_STATES.GAME_OVER ||
          state === GAME_STATES.VICTORY) &&
        activeLevel
      ) {
        bgImg = game.assets.getImage(activeLevel.bgKey) || bgImg;
      }

      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
        bgGrad.addColorStop(0, THEME.bgTop);
        bgGrad.addColorStop(1, THEME.bgBottom);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      }

      // Soft golden canopy sunlight glow
      const sunGlow = ctx.createRadialGradient(
        VIRTUAL_WIDTH * 0.5,
        -40,
        40,
        VIRTUAL_WIDTH * 0.5,
        140,
        VIRTUAL_WIDTH * 0.62
      );
      sunGlow.addColorStop(0, 'rgba(255, 232, 162, 0.16)');
      sunGlow.addColorStop(0.55, 'rgba(134, 245, 176, 0.06)');
      sunGlow.addColorStop(1, 'rgba(10, 28, 20, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      // Gentle animated waterfall shimmer ribbons on outer flanks
      const shimmerShift = (game.elapsedTime * 38) % 56;
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 250, 243, 0.14)';
      ctx.lineWidth = 2;
      for (const wx of [62, 74, VIRTUAL_WIDTH - 74, VIRTUAL_WIDTH - 62]) {
        for (let wy = -40 + shimmerShift; wy < VIRTUAL_HEIGHT; wy += 56) {
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx, wy + 22);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Atmospheric emerald forest vignette
      const vignette = ctx.createRadialGradient(
        VIRTUAL_WIDTH / 2,
        VIRTUAL_HEIGHT * 0.46,
        VIRTUAL_WIDTH * 0.22,
        VIRTUAL_WIDTH / 2,
        VIRTUAL_HEIGHT * 0.5,
        VIRTUAL_WIDTH * 0.74
      );
      vignette.addColorStop(0, 'rgba(8, 24, 17, 0.08)');
      vignette.addColorStop(1, 'rgba(4, 12, 9, 0.56)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    _renderForestAtmosphere(ctx, game) {
      const t = game.elapsedTime;

      // Falling enchanted leaves
      ctx.save();
      for (const l of game.leaves) {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        ctx.globalAlpha = l.alpha;
        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, l.size, l.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Floating fireflies
      ctx.save();
      for (const f of game.fireflies) {
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.2 + f.phase));
        const grad = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.radius * 4.5);
        grad.addColorStop(0, `rgba(255, 248, 200, ${(0.85 * pulse).toFixed(2)})`);
        grad.addColorStop(0.45, f.hue === '#fde08d'
          ? `rgba(253, 224, 141, ${(0.45 * pulse).toFixed(2)})`
          : `rgba(127, 255, 232, ${(0.45 * pulse).toFixed(2)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Gentle fluttering butterflies
      ctx.save();
      for (const b of game.butterflies) {
        const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * b.wingSpeed + b.phase));
        const dir = b.speedX >= 0 ? 1 : -1;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(dir * b.scale, b.scale);
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(-3, -2 * flap, 5.5, 3.8 * flap, -0.4, 0, Math.PI * 2);
        ctx.ellipse(-2.5, 2.5 * flap, 4.2, 2.8 * flap, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-1, -3, 2, 6);
        ctx.restore();
      }
      ctx.restore();
    }

    _renderFrostValveAbacus(ctx, game) {
      const { THEME } = this.config;
      const abacus = game.abacus;
      const t = game.elapsedTime;
      const cx = abacus.x;
      const cy = abacus.y + Math.sin(t * 1.8) * 4;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      const scale = 1 + (abacus.hovered ? 0.06 : 0) + abacus.pulseBoost * 0.12;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Soft, airy turquoise & golden aura (no rectangular panel)
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
      aura.addColorStop(0, `rgba(82, 229, 216, ${(0.28 + pulse * 0.08 + abacus.pulseBoost * 0.25).toFixed(2)})`);
      aura.addColorStop(0.5, 'rgba(232, 196, 112, 0.12)');
      aura.addColorStop(1, 'rgba(82, 229, 216, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();

      // Delicate golden filigree outer halo
      ctx.save();
      ctx.rotate(t * 0.18);
      ctx.strokeStyle = abacus.hovered ? '#fff3c4' : 'rgba(246, 223, 157, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(127, 255, 232, 0.42)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Four delicate golden cardinal finials
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        const fx = Math.cos(a) * 44;
        const fy = Math.sin(a) * 44;
        ctx.fillStyle = THEME.gold;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Subtle abacus-inspired symbol: three delicate golden threads with tiny gliding crystal pearls
      const threadOffsets = [-16, 0, 16];
      for (let i = 0; i < threadOffsets.length; i += 1) {
        const ty = threadOffsets[i];
        const halfSpan = i === 1 ? 36 : 30;
        ctx.strokeStyle = 'rgba(246, 223, 157, 0.58)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-halfSpan, ty);
        ctx.lineTo(halfSpan, ty);
        ctx.stroke();

        // Tiny ornamental abacus bead gliding gently on each thread
        const bx = Math.sin(t * 1.35 + i * 2.1) * (halfSpan - 8);
        ctx.fillStyle = i === 1 ? '#fde08d' : '#7fffe8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(bx, ty, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Central faceted sapphire-blue crystal artefact
      const crysW = 19;
      const crysH = 32;
      const gemGrad = ctx.createLinearGradient(0, -crysH, 0, crysH);
      gemGrad.addColorStop(0, '#a6ecff');
      gemGrad.addColorStop(0.45, '#2b8ef7');
      gemGrad.addColorStop(1, '#1c3ea8');

      ctx.shadowColor = '#52e5d8';
      ctx.shadowBlur = 16 + abacus.pulseBoost * 10;
      ctx.fillStyle = gemGrad;
      ctx.strokeStyle = '#7fffe8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -crysH);
      ctx.lineTo(crysW, 0);
      ctx.lineTo(0, crysH);
      ctx.lineTo(-crysW, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal facet gleam
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(235, 253, 255, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, -crysH * 0.78);
      ctx.lineTo(crysW * 0.52, -crysH * 0.08);
      ctx.lineTo(0, crysH * 0.22);
      ctx.lineTo(-crysW * 0.52, -crysH * 0.08);
      ctx.closePath();
      ctx.fill();

      // Delicate golden apex & base crystal caps
      ctx.fillStyle = THEME.gold;
      ctx.beginPath();
      ctx.moveTo(0, -crysH - 4);
      ctx.lineTo(4.5, -crysH + 3);
      ctx.lineTo(-4.5, -crysH + 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, crysH + 4);
      ctx.lineTo(4.5, crysH - 3);
      ctx.lineTo(-4.5, crysH - 3);
      ctx.closePath();
      ctx.fill();

      // Tiny floating magical particles orbiting the artefact
      for (let i = 0; i < 6; i += 1) {
        const a = t * 0.9 + (i * Math.PI) / 3;
        const orbitR = 56 + Math.sin(t * 2.1 + i) * 5;
        const px = Math.cos(a) * orbitR;
        const py = Math.sin(a) * orbitR * 0.72;
        const alpha = 0.45 + 0.45 * Math.sin(t * 3 + i * 1.4);
        ctx.fillStyle = i % 2 === 0
          ? `rgba(127, 255, 232, ${alpha.toFixed(2)})`
          : `rgba(253, 224, 141, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawFrostValveGear(ctx, x, y, radius, angle, theme) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      ctx.fillStyle = 'rgba(30, 58, 44, 0.94)';
      ctx.strokeStyle = theme.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = theme.accent;
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (radius * 0.35), Math.sin(a) * (radius * 0.35));
        ctx.lineTo(Math.cos(a) * (radius * 1.12), Math.sin(a) * (radius * 1.12));
        ctx.stroke();
      }

      ctx.fillStyle = theme.accentBright;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawCrystalBead(ctx, x, y, r, highlighted, pulse) {
      ctx.save();
      ctx.translate(x, y);

      ctx.shadowColor = highlighted ? '#52e5d8' : '#48b8ff';
      ctx.shadowBlur = highlighted ? 12 : 6;
      ctx.fillStyle = highlighted
        ? `rgba(120, 244, 232, ${(0.84 + pulse * 0.16).toFixed(2)})`
        : 'rgba(72, 184, 255, 0.88)';
      ctx.strokeStyle = highlighted ? '#fef3c7' : '#bafaf3';
      ctx.lineWidth = 1.4;

      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    _renderSnowfall(ctx, snowflakes) {
      ctx.save();
      for (const s of snowflakes) {
        ctx.fillStyle = `rgba(232, 248, 255, ${s.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _renderCryoMotes(ctx, motes) {
      ctx.save();
      for (const m of motes) {
        ctx.fillStyle = `rgba(127, 255, 232, ${m.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _renderPlayingHUD(ctx, game) {
      const { VIRTUAL_WIDTH, THEME } = this.config;
      const level = game.levelManager.currentLevel;
      const progress = level && level.abacus
        ? level.abacus.getCompletionProgress()
        : { matched: 0, total: 0, ratio: 0 };
      const timerRatio = game.timerManager.duration > 0
        ? Math.max(0, Math.min(1, game.timerManager.remaining / game.timerManager.duration))
        : 0;

      ctx.save();
      // Carved mossy stone & wood HUD plaque
      const hudGrad = ctx.createLinearGradient(0, 12, 0, 68);
      hudGrad.addColorStop(0, 'rgba(22, 48, 36, 0.92)');
      hudGrad.addColorStop(1, 'rgba(12, 28, 21, 0.95)');
      ctx.fillStyle = hudGrad;
      ctx.strokeStyle = THEME.goldBorder;
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, 24, 14, VIRTUAL_WIDTH - 48, 54, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 14px "Cinzel", Georgia, serif';
      ctx.textBaseline = 'middle';

      ctx.textAlign = 'left';
      ctx.fillStyle = THEME.gold;
      ctx.fillText(
        `REALM ${String(level ? level.id : 1).padStart(2, '0')}: ${level ? level.name.toUpperCase() : 'N/A'}`,
        42,
        34
      );

      ctx.font = '700 14px "Quicksand", "Segoe UI", sans-serif';
      ctx.fillStyle = THEME.textPrimary;
      ctx.fillText(
        `SCORE: ${String(game.scoreManager.score).padStart(5, '0')}`,
        395,
        34
      );

      ctx.fillStyle = progress.matched === progress.total && progress.total > 0
        ? THEME.success
        : THEME.accentBright;
      ctx.fillText(
        `BALANCED: ${progress.matched}/${progress.total}`,
        565,
        34
      );

      ctx.textAlign = 'center';
      ctx.fillStyle = game.timerManager.remaining <= 15 && game.timerManager.running
        ? THEME.danger
        : THEME.gold;
      ctx.fillText(`LEDGER: ${game.timerManager.getFormatted()}`, 830, 34);

      ctx.textAlign = 'right';
      ctx.fillStyle = THEME.textMuted;
      ctx.fillText(
        `${level ? level.difficulty : ''} • ${game.stateManager.current}`,
        VIRTUAL_WIDTH - 42,
        34
      );

      // Enchanted Ledger countdown bar
      const barX = 42;
      const barY = 53;
      const barW = VIRTUAL_WIDTH - 84;
      const barH = 6;
      ctx.fillStyle = 'rgba(10, 22, 17, 0.9)';
      this._roundRect(ctx, barX, barY, barW, barH, 3);
      ctx.fill();

      if (timerRatio > 0) {
        ctx.fillStyle = timerRatio <= 0.2
          ? THEME.danger
          : timerRatio <= 0.45
            ? THEME.warning
            : THEME.accent;
        this._roundRect(ctx, barX, barY, Math.max(6, barW * timerRatio), barH, 3);
        ctx.fill();
      }

      ctx.restore();
    }

    _renderPlayingStage(ctx, level, game) {
      if (!level || !level.abacus) {
        return;
      }
      const { THEME } = this.config;
      const abacus = level.abacus;
      const b = abacus.bounds;
      const elapsed = game ? game.elapsedTime : 0;

      ctx.save();

      // Carved wooden & mossy stone arena frame
      const arenaGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.height);
      arenaGrad.addColorStop(0, 'rgba(12, 30, 22, 0.72)');
      arenaGrad.addColorStop(1, 'rgba(8, 22, 16, 0.80)');
      ctx.fillStyle = arenaGrad;
      ctx.strokeStyle = THEME.goldBorder;
      ctx.lineWidth = 3;
      this._roundRect(ctx, b.x, b.y, b.width, b.height, 16);
      ctx.fill();
      ctx.stroke();

      // Inner carved wood & turquoise rune border
      ctx.strokeStyle = 'rgba(82, 229, 216, 0.28)';
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, b.x + 8, b.y + 8, b.width - 16, b.height - 16, 11);
      ctx.stroke();

      // Corner mossy stone & golden leaf medallions
      const cornerCoords = [
        [b.x + 14, b.y + 14],
        [b.x + b.width - 14, b.y + 14],
        [b.x + 14, b.y + b.height - 14],
        [b.x + b.width - 14, b.y + b.height - 14]
      ];
      for (const [cx, cy] of cornerCoords) {
        ctx.fillStyle = 'rgba(42, 84, 58, 0.85)';
        ctx.strokeStyle = THEME.gold;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Vertical abacus columns, mossy capture zones, wooden pillars, and sums
      for (const col of abacus.columns) {
        const zone = col.getCaptureZone();
        const flashGlow = col.balanceFlash > 0 ? col.balanceFlash * 0.28 : 0;
        ctx.fillStyle = col.isMatched
          ? `rgba(134, 245, 176, ${(0.16 + flashGlow).toFixed(2)})`
          : col.isOvershot
            ? 'rgba(255, 148, 158, 0.14)'
            : 'rgba(18, 46, 35, 0.48)';
        ctx.strokeStyle = col.isMatched
          ? THEME.success
          : col.isOvershot
            ? THEME.danger
            : 'rgba(232, 196, 112, 0.34)';
        ctx.lineWidth = col.isMatched ? 2.2 + col.balanceFlash * 2 : 1.4;
        this._roundRect(ctx, zone.x, zone.y, zone.width, zone.height, 10);
        ctx.fill();
        ctx.stroke();

        // Carved wooden backing rod + glowing turquoise energy core
        ctx.strokeStyle = 'rgba(84, 54, 32, 0.9)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(col.x, col.trackTop + 10);
        ctx.lineTo(col.x, col.trackBottom - 10);
        ctx.stroke();

        ctx.strokeStyle = col.isMatched ? THEME.success : 'rgba(82, 229, 216, 0.78)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(col.x, col.trackTop + 10);
        ctx.lineTo(col.x, col.trackBottom - 10);
        ctx.stroke();

        // Mossy stone & gold Target column sum plaque
        ctx.fillStyle = 'rgba(16, 38, 28, 0.94)';
        ctx.strokeStyle = col.isMatched ? THEME.success : THEME.gold;
        ctx.lineWidth = 1.6;
        this._roundRect(ctx, col.x - 42, col.trackTop - 44, 84, 34, 8);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = THEME.textMuted;
        ctx.font = '700 10px "Cinzel", Georgia, serif';
        ctx.fillText('TARGET', col.x, col.trackTop - 34);

        ctx.fillStyle = THEME.gold;
        ctx.font = '700 15px "Quicksand", "Segoe UI", sans-serif';
        ctx.fillText(String(col.targetSum), col.x, col.trackTop - 19);

        // Current column sum & balance status below track
        const balanceState = col.getBalanceState();
        const delta = col.getDelta();
        ctx.fillStyle = balanceState === 'balanced'
          ? THEME.success
          : balanceState === 'over'
            ? THEME.danger
            : THEME.textPrimary;
        ctx.font = '700 14px "Quicksand", "Segoe UI", sans-serif';
        const statusText = balanceState === 'balanced'
          ? `SUM: ${col.currentSum} ✓`
          : balanceState === 'over'
            ? `SUM: ${col.currentSum} (+${delta})`
            : `SUM: ${col.currentSum} (${delta})`;
        ctx.fillText(statusText, col.x, col.trackBottom + 18);

        for (const bead of col.beads) {
          this._renderAbacusBead(ctx, bead);
        }
      }

      // Direct-shot rune barrier (carved wood & mossy stone ward)
      const shield = abacus.directShotShield;
      if (shield) {
        ctx.save();
        ctx.fillStyle = shield.flash > 0
          ? `rgba(255, 215, 120, ${(0.4 + shield.flash * 0.5).toFixed(2)})`
          : 'rgba(56, 38, 24, 0.86)';
        ctx.strokeStyle = shield.flash > 0 ? THEME.warning : 'rgba(82, 229, 216, 0.65)';
        ctx.lineWidth = shield.flash > 0 ? 2.4 : 1.6;
        this._roundRect(ctx, shield.x, shield.y, shield.width, shield.height, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (abacus.reboundNoticeTimer > 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = THEME.warning;
        ctx.font = '700 13px "Quicksand", "Segoe UI", sans-serif';
        const noticeMsg = abacus.minRebounds > 1
          ? `INDIRECT REBOUND REQUIRED (${abacus.minRebounds}x BOUNCES) — BANK OFF RUNE BUMPERS`
          : 'DIRECT SHOT WARDED — BANK OFF ANGLED RUNE BUMPERS TO ENTER COLUMNS';
        ctx.fillText(
          noticeMsg,
          b.x + b.width / 2,
          shield.y + 28
        );
        ctx.restore();
      }

      // Frost fracture hazards (inactive, warning, active)
      for (const hazard of abacus.hazards) {
        this._renderFrostFractureHazard(ctx, hazard);
      }

      if (abacus.hazardNoticeTimer > 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = THEME.danger;
        ctx.font = '700 13px "Quicksand", "Segoe UI", sans-serif';
        ctx.fillText(
          'CRYSTAL RIFT HIT — BEAD SHATTERED (-5s LEDGER, -30 SCORE)',
          b.x + b.width / 2,
          b.y + b.height - 40
        );
        ctx.restore();
      }

      // Crystal Gates (linked to Crystal Switches)
      for (const gate of abacus.gates) {
        ctx.save();
        if (!gate.open) {
          ctx.fillStyle = gate.hitFlash > 0 ? 'rgba(255, 224, 130, 0.75)' : 'rgba(232, 196, 112, 0.34)';
          ctx.strokeStyle = gate.hitFlash > 0 ? '#ffffff' : THEME.gold;
          ctx.lineWidth = 2;
          this._roundRect(ctx, gate.x, gate.y, gate.width, gate.height, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff3c4';
          ctx.font = '700 9px "Cinzel", Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('SEALED GATE', gate.x + gate.width / 2, gate.y + gate.height / 2);
        } else {
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(134, 245, 176, 0.35)';
          ctx.lineWidth = 1.2;
          this._roundRect(ctx, gate.x, gate.y, gate.width, gate.height, 6);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Paired Crystal Portals
      for (const portal of abacus.portals) {
        ctx.save();
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = portal.color;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(portal.ax, portal.ay);
        ctx.lineTo(portal.bx, portal.by);
        ctx.stroke();
        ctx.restore();

        for (const [px, py, flash] of [
          [portal.ax, portal.ay, portal.flashA],
          [portal.bx, portal.by, portal.flashB]
        ]) {
          const r = portal.radius * (1 + flash * 0.25);
          ctx.save();
          ctx.translate(px, py);
          const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.6);
          aura.addColorStop(0, '#ffffff');
          aura.addColorStop(0.4, portal.color);
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.45 + flash * 0.4;
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 0.95;
          ctx.rotate(portal.elapsed * 2.2);
          ctx.strokeStyle = portal.color;
          ctx.lineWidth = 2.4;
          ctx.setLineDash([8, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-portal.elapsed * 4.0);
          ctx.strokeStyle = '#fef9e7';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Crystal Switches
      for (const sw of abacus.switches) {
        const r = sw.radius;
        ctx.save();
        ctx.translate(sw.x, sw.y);
        ctx.shadowColor = sw.active ? THEME.success : sw.color;
        ctx.shadowBlur = sw.active ? 14 : 10;
        ctx.fillStyle = sw.active ? '#86f5b0' : sw.color;
        ctx.strokeStyle = sw.hitFlash > 0 ? '#ffffff' : '#fef9e7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.85, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0a1f16';
        ctx.font = '800 9px "Quicksand", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sw.active ? 'OPEN' : 'KEY', 0, 0.5);
        ctx.restore();
      }

      // Bonus Crystal Targets
      for (const tgt of abacus.crystalTargets) {
        const r = tgt.radius;
        ctx.save();
        ctx.translate(tgt.x, tgt.y);
        ctx.rotate(tgt.elapsed * 1.1);
        ctx.shadowColor = tgt.activated ? '#86f5b0' : '#fde08d';
        ctx.shadowBlur = 12;
        ctx.fillStyle = tgt.activated ? 'rgba(134, 245, 176, 0.9)' : 'rgba(253, 224, 141, 0.92)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.75, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Angled mossy stone & turquoise crystal bumpers (fixed, moving, rotating)
      for (const bumper of abacus.bumpers) {
        ctx.save();
        if (bumper.motion !== 'fixed' && bumper.moveRange > 0) {
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = 'rgba(232, 196, 112, 0.28)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          if (bumper.motion === 'horizontal') {
            ctx.moveTo(bumper.baseCx - bumper.moveRange, bumper.baseCy);
            ctx.lineTo(bumper.baseCx + bumper.moveRange, bumper.baseCy);
          } else {
            ctx.moveTo(bumper.baseCx, bumper.baseCy - bumper.moveRange);
            ctx.lineTo(bumper.baseCx, bumper.baseCy + bumper.moveRange);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (level.tutorial && !level.tutorial.completed && level.tutorial.step === 0) {
          const pulse = 0.5 + 0.5 * Math.sin(level.elapsed * 5);
          ctx.strokeStyle = `rgba(134, 245, 176, ${(0.35 + pulse * 0.45).toFixed(2)})`;
          ctx.lineWidth = 15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bumper.x1, bumper.y1);
          ctx.lineTo(bumper.x2, bumper.y2);
          ctx.stroke();
        }
        // Mossy stone base
        ctx.strokeStyle = 'rgba(42, 74, 54, 0.95)';
        ctx.lineWidth = bumper.hitFlash > 0 ? 11 : 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bumper.x1, bumper.y1);
        ctx.lineTo(bumper.x2, bumper.y2);
        ctx.stroke();

        // Glowing turquoise crystal edge (amber-gold highlight for rotating bumpers)
        ctx.strokeStyle = bumper.hitFlash > 0
          ? '#fffbeb'
          : bumper.rotateSpeed !== 0
            ? '#fde08d'
            : THEME.accentBright;
        ctx.lineWidth = bumper.hitFlash > 0 ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(bumper.x1, bumper.y1);
        ctx.lineTo(bumper.x2, bumper.y2);
        ctx.stroke();

        if (bumper.rotateSpeed !== 0) {
          ctx.fillStyle = THEME.gold;
          ctx.strokeStyle = '#1b382a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bumper.cx, bumper.cy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Level 1 interactive tutorial banner
      if (level.tutorial && !level.tutorial.completed) {
        const msg = level.tutorial.steps[level.tutorial.step] || '';
        ctx.save();
        ctx.fillStyle = 'rgba(14, 38, 28, 0.94)';
        ctx.strokeStyle = THEME.gold;
        ctx.lineWidth = 1.6;
        this._roundRect(ctx, b.x + 24, 414, b.width - 48, 30, 8);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#e7ffef';
        ctx.font = '700 12px "Quicksand", "Segoe UI", sans-serif';
        ctx.fillText(msg, b.x + b.width / 2, 429);
        ctx.restore();
      }

      // Impact sparks
      for (const spark of abacus.impactSparks) {
        const alpha = Math.max(0, spark.life / spark.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = spark.color;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Carved wooden launcher rail with turquoise rune glow
      ctx.strokeStyle = 'rgba(86, 54, 32, 0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(b.x + 30, abacus.launcherY);
      ctx.lineTo(b.x + b.width - 30, abacus.launcherY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(82, 229, 216, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x + 30, abacus.launcherY);
      ctx.lineTo(b.x + b.width - 30, abacus.launcherY);
      ctx.stroke();

      // Subtle luminous dotted trajectory sightline
      const dirEndX = abacus.launcherX + Math.cos(abacus.aimAngle) * 145;
      const dirEndY = abacus.launcherY - 12 + Math.sin(abacus.aimAngle) * 145;
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(186, 250, 243, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(abacus.launcherX, abacus.launcherY - 12);
      ctx.lineTo(dirEndX, dirEndY);
      ctx.stroke();
      ctx.restore();

      // NEW TARGETING CRYSTAL GEM (sapphire diamond + turquoise aura + trail)
      this._renderTargetingCrystalGem(ctx, abacus, elapsed);

      // Carved wooden & mossy stone launcher carriage
      ctx.fillStyle = '#4e311d';
      ctx.strokeStyle = THEME.gold;
      ctx.lineWidth = 2;
      this._roundRect(ctx, abacus.launcherX - 32, abacus.launcherY - 12, 64, 22, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME.accent;
      ctx.beginPath();
      ctx.arc(abacus.launcherX, abacus.launcherY - 1, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Queued bead preview on launcher
      const queuedBead = new AbacusBead({
        value: abacus.getActiveBeadValue(),
        x: abacus.launcherX - 16,
        y: abacus.launcherY - 34
      });
      this._renderAbacusBead(ctx, queuedBead);

      // Launched beads in flight
      for (const bead of abacus.launchedBeads) {
        this._renderAbacusBead(ctx, bead);
      }

      // Controls hint at bottom of arena
      ctx.textAlign = 'left';
      ctx.fillStyle = THEME.textMuted;
      ctx.font = '700 12px "Quicksand", "Segoe UI", sans-serif';
      ctx.fillText(
        `BEAD: +${abacus.getActiveBeadValue()} [Q/E CYCLE]  •  MIN REBOUNDS: ${abacus.minRebounds}x  •  CLICK SEATED BEAD TO EJECT`,
        b.x + 18,
        b.y + b.height - 16
      );

      ctx.restore();
    }

    _renderTargetingCrystalGem(ctx, abacus, elapsed) {
      const tx = abacus.aimTargetX;
      const ty = abacus.aimTargetY;
      if (!Number.isFinite(tx) || !Number.isFinite(ty)) {
        return;
      }

      // Light trail following target movement
      if (abacus.targetTrail && abacus.targetTrail.length > 0) {
        ctx.save();
        for (let i = 0; i < abacus.targetTrail.length; i += 1) {
          const p = abacus.targetTrail[i];
          const ratio = (i + 1) / abacus.targetTrail.length;
          ctx.fillStyle = `rgba(82, 229, 216, ${(p.alpha * 0.45).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8 + ratio * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const pulse = 1 + 0.1 * Math.sin(elapsed * 4.2);
      const rot = Math.sin(elapsed * 1.6) * 0.14;
      const r = 13 * pulse;

      ctx.save();
      ctx.translate(tx, ty);

      // Soft magical turquoise-sapphire aura
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.5);
      aura.addColorStop(0, 'rgba(186, 250, 243, 0.55)');
      aura.addColorStop(0.45, 'rgba(72, 184, 255, 0.28)');
      aura.addColorStop(1, 'rgba(72, 184, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny orbiting sparkle motes
      for (let i = 0; i < 4; i += 1) {
        const a = elapsed * 2.2 + (i * Math.PI) / 2;
        const ox = Math.cos(a) * (r * 1.45);
        const oy = Math.sin(a) * (r * 1.45);
        ctx.fillStyle = i % 2 === 0 ? '#bafaf3' : '#fde08d';
        ctx.beginPath();
        ctx.arc(ox, oy, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating diamond crystal gem
      ctx.rotate(rot);
      const gemGrad = ctx.createLinearGradient(0, -r, 0, r);
      gemGrad.addColorStop(0, '#93e6ff');
      gemGrad.addColorStop(0.5, '#2589f5');
      gemGrad.addColorStop(1, '#1e40af');

      ctx.shadowColor = '#52e5d8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = gemGrad;
      ctx.strokeStyle = '#7fffe8';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner facet highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(232, 253, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.75);
      ctx.lineTo(r * 0.4, -r * 0.08);
      ctx.lineTo(0, r * 0.25);
      ctx.lineTo(-r * 0.4, -r * 0.08);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _renderFrostFractureHazard(ctx, hazard) {
      const { x, y, width, height } = hazard;
      ctx.save();

      if (hazard.hazardState === HAZARD_STATES.INACTIVE) {
        ctx.fillStyle = 'rgba(18, 38, 60, 0.35)';
        ctx.strokeStyle = 'rgba(130, 180, 215, 0.28)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        this._roundRect(ctx, x, y, width, height, 6);
        ctx.fill();
        ctx.stroke();
      } else if (hazard.hazardState === HAZARD_STATES.WARNING) {
        const alpha = 0.25 + hazard.pulse * 0.35;
        ctx.fillStyle = `rgba(255, 209, 102, ${alpha.toFixed(2)})`;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        this._roundRect(ctx, x, y, width, height, 6);
        ctx.fill();
        ctx.stroke();

        // Warning progress fill bar
        const prog = hazard.getWarningProgress();
        ctx.fillStyle = 'rgba(255, 107, 122, 0.55)';
        ctx.fillRect(x + 4, y + height - 6, (width - 8) * prog, 3);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff3cc';
        ctx.font = '700 10px "Consolas", "Courier New", monospace';
        ctx.fillText('! CRACK WARNING !', x + width / 2, y + height / 2 - 2);
      } else {
        const glow = 0.32 + hazard.pulse * 0.25 + hazard.hitFlash * 0.35;
        ctx.fillStyle = `rgba(255, 82, 108, ${Math.min(0.9, glow).toFixed(2)})`;
        ctx.strokeStyle = hazard.hitFlash > 0 ? '#ffffff' : '#ff8e9e';
        ctx.lineWidth = 2.2;
        this._roundRect(ctx, x, y, width, height, 6);
        ctx.fill();
        ctx.stroke();

        // Jagged crystal fracture fissure line
        ctx.strokeStyle = '#ffe5ea';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + height * 0.55);
        ctx.lineTo(x + width * 0.28, y + height * 0.25);
        ctx.lineTo(x + width * 0.5, y + height * 0.72);
        ctx.lineTo(x + width * 0.74, y + height * 0.3);
        ctx.lineTo(x + width - 8, y + height * 0.52);
        ctx.stroke();
      }

      ctx.restore();
    }

    _renderAbacusBead(ctx, bead) {
      if (bead.trail && bead.trail.length > 0) {
        ctx.save();
        for (let i = 0; i < bead.trail.length; i += 1) {
          const t = bead.trail[i];
          const ratio = (i + 1) / bead.trail.length;
          ctx.fillStyle = `rgba(114, 230, 255, ${(t.alpha * 0.35).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, bead.radius * 0.55 * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const c = bead.getCenter();
      const r = bead.radius;
      ctx.save();
      ctx.translate(c.x, c.y);

      ctx.shadowColor = bead.color;
      ctx.shadowBlur = bead.state === 'launched' ? 16 : 9;
      ctx.fillStyle = bead.color;
      ctx.strokeStyle = '#fef9e7';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal facet gleam
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(r * 0.45, -r * 0.12);
      ctx.lineTo(0, r * 0.12);
      ctx.lineTo(-r * 0.45, -r * 0.12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#071812';
      ctx.font = '800 12px "Quicksand", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${bead.value}`, 0, 1);

      if (bead.state === 'launched' && bead.bounces > 0) {
        ctx.fillStyle = '#86f5b0';
        ctx.font = '700 10px "Quicksand", "Segoe UI", sans-serif';
        ctx.fillText(`${bead.bounces}x`, 0, -r - 9);
      }
      ctx.restore();
    }

    _renderEntities(ctx, level) {
      if (!level || level.entities.length === 0) {
        return;
      }
      ctx.save();
      for (const entity of level.entities) {
        if (!entity.visible) {
          continue;
        }
        ctx.fillStyle = entity.color;
        if (entity.radius !== null) {
          const circle = entity.getCircle();
          ctx.beginPath();
          ctx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(entity.x, entity.y, entity.width, entity.height);
        }
      }
      ctx.restore();
    }

    _renderPauseOverlay(ctx) {
      const { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, THEME } = this.config;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 16, 12, 0.74)';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      ctx.textAlign = 'center';
      ctx.fillStyle = THEME.gold;
      ctx.font = '700 40px "Cinzel", Georgia, serif';
      ctx.fillText('SANCTUARY PAUSED', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 - 14);

      ctx.fillStyle = THEME.textPrimary;
      ctx.font = '600 15px "Quicksand", "Segoe UI", sans-serif';
      ctx.fillText('PRESS [P] OR [ESC] TO RESUME', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 + 24);
      ctx.restore();
    }

    _renderExitedOverlay(ctx) {
      const { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, THEME } = this.config;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 16, 12, 0.82)';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      ctx.textAlign = 'center';
      ctx.fillStyle = THEME.gold;
      ctx.font = '700 34px "Cinzel", Georgia, serif';
      ctx.fillText('FROZEN DIMENSION SEALED', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 - 16);

      ctx.fillStyle = THEME.textMuted;
      ctx.font = '500 16px "Quicksand", "Segoe UI", sans-serif';
      ctx.fillText('Press [ENTER] or [SPACE] to re-enter the Main Menu.', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 + 22);
      ctx.restore();
    }
  }

  /**
   * Manages Main Menu, Level Selection Screen, Level Complete overlay, and modals.
   */
  class MenuUIController {
    constructor(game) {
      this.game = game;
      this.mainMenuEl = document.getElementById('main-menu');
      this.levelSelectEl = document.getElementById('level-select-screen');
      this.levelGridEl = document.getElementById('level-select-grid');
      this.levelProgressPillEl = document.getElementById('level-progress-pill');
      this.levelBackBtn = document.getElementById('btn-level-back');

      this.howToPlayEl = document.getElementById('how-to-play-screen');
      this.howToBackBtn = document.getElementById('btn-howto-back');

      this.achievementsEl = document.getElementById('achievements-screen');
      this.achievementsGridEl = document.getElementById('achievements-grid');
      this.achievementsCountPillEl = document.getElementById('achievements-count-pill');
      this.achievementsBackBtn = document.getElementById('btn-achievements-back');
      this.resetProgressScreenBtn = document.getElementById('btn-reset-progress-screen');

      this.ingameControlsEl = document.getElementById('ingame-controls');
      this.ingamePauseBtn = document.getElementById('btn-ingame-pause');
      this.ingameRestartBtn = document.getElementById('btn-ingame-restart');
      this.ingameSoundBtn = document.getElementById('btn-ingame-sound');
      this.ingameLevelsBtn = document.getElementById('btn-ingame-levels');
      this.backMenuBtn = document.getElementById('btn-back-menu');

      this.lockedScreenEl = document.getElementById('ledger-locked-screen');
      this.lockedSummaryEl = document.getElementById('locked-summary');
      this.retryLevelBtn = document.getElementById('btn-retry-level');
      this.lockedLevelsBtn = document.getElementById('btn-locked-levels');
      this.lockedMenuBtn = document.getElementById('btn-locked-menu');

      this.completeScreenEl = document.getElementById('level-complete-screen');
      this.completeKickerEl = document.getElementById('complete-kicker');
      this.completeTitleEl = document.getElementById('complete-title');
      this.completeSummaryEl = document.getElementById('complete-summary');
      this.nextLevelBtn = document.getElementById('btn-next-level');
      this.completeLevelsBtn = document.getElementById('btn-complete-levels');
      this.completeMenuBtn = document.getElementById('btn-complete-menu');

      this.modalBackdrop = document.getElementById('modal-backdrop');
      this.modalTitle = document.getElementById('modal-title');
      this.modalBody = document.getElementById('modal-body');
      this.modalClose = document.getElementById('modal-close');
      this.toastEl = document.getElementById('achievement-toast');
      this.toastTitleEl = document.getElementById('toast-title');
      this.toastTimeout = null;

      this._bindUIEvents();
    }

    _bindUIEvents() {
      if (this.mainMenuEl) {
        const buttons = this.mainMenuEl.querySelectorAll('[data-action]');
        buttons.forEach((btn) => {
          btn.addEventListener('mouseenter', () => this.game.audio.playChime(580, 0.05, 0.02));
          btn.addEventListener('click', () => {
            this.game.audio.playChime(760, 0.09, 0.04);
            this.handleAction(btn.getAttribute('data-action'));
          });
        });
      }

      if (this.levelBackBtn) {
        this.levelBackBtn.addEventListener('click', () => {
          this.game.audio.playChime(620, 0.08, 0.035);
          this.game.returnToMenu();
        });
      }

      if (this.howToBackBtn) {
        this.howToBackBtn.addEventListener('click', () => {
          this.game.audio.playChime(620, 0.08, 0.035);
          this.game.returnToMenu();
        });
      }

      if (this.achievementsBackBtn) {
        this.achievementsBackBtn.addEventListener('click', () => {
          this.game.audio.playChime(620, 0.08, 0.035);
          this.game.returnToMenu();
        });
      }

      if (this.resetProgressScreenBtn) {
        this.resetProgressScreenBtn.addEventListener('click', () => {
          this.game.audio.playChime(460, 0.08, 0.035);
          this.openResetProgressConfirm();
        });
      }

      if (this.ingamePauseBtn) {
        this.ingamePauseBtn.addEventListener('click', () => {
          this.game.audio.playChime(640, 0.07, 0.035);
          this.game.togglePause();
        });
      }

      if (this.ingameRestartBtn) {
        this.ingameRestartBtn.addEventListener('click', () => {
          this.game.audio.playChime(720, 0.08, 0.035);
          this.game.startLevel(this.game.levelManager.currentIndex);
        });
      }

      if (this.ingameSoundBtn) {
        this.ingameSoundBtn.addEventListener('click', () => {
          this.game.cycleSetting('audioEnabled');
          this.syncIngameControls(this.game.stateManager.current);
          if (this.game.settings.audioEnabled) {
            this.game.audio.playChime(740, 0.07, 0.035);
          }
        });
      }

      if (this.ingameLevelsBtn) {
        this.ingameLevelsBtn.addEventListener('click', () => {
          this.game.audio.playChime(680, 0.08, 0.035);
          this.game.openLevelSelectScreen();
        });
      }

      if (this.retryLevelBtn) {
        this.retryLevelBtn.addEventListener('click', () => {
          this.game.audio.playChime(760, 0.09, 0.04);
          this.game.startLevel(this.game.levelManager.currentIndex);
        });
      }

      if (this.lockedLevelsBtn) {
        this.lockedLevelsBtn.addEventListener('click', () => {
          this.game.audio.playChime(680, 0.08, 0.035);
          this.game.openLevelSelectScreen();
        });
      }

      if (this.lockedMenuBtn) {
        this.lockedMenuBtn.addEventListener('click', () => {
          this.game.audio.playChime(620, 0.08, 0.035);
          this.game.returnToMenu();
        });
      }

      if (this.backMenuBtn) {
        this.backMenuBtn.addEventListener('click', () => {
          this.game.audio.playChime(620, 0.08, 0.035);
          this.game.returnToMenu();
        });
      }

      if (this.nextLevelBtn) {
        this.nextLevelBtn.addEventListener('click', () => {
          this.game.audio.playChime(800, 0.1, 0.04);
          this.game.advanceToNextLevel();
        });
      }

      if (this.completeLevelsBtn) {
        this.completeLevelsBtn.addEventListener('click', () => {
          this.game.audio.playChime(680, 0.08, 0.035);
          this.game.openLevelSelectScreen();
        });
      }

      if (this.completeMenuBtn) {
        this.completeMenuBtn.addEventListener('click', () => {
          this.game.audio.playChime(620, 0.08, 0.035);
          this.game.returnToMenu();
        });
      }

      if (this.modalClose) {
        this.modalClose.addEventListener('click', () => this.closeModal());
      }

      if (this.modalBackdrop) {
        this.modalBackdrop.addEventListener('click', (event) => {
          if (event.target === this.modalBackdrop) {
            this.closeModal();
          }
        });
      }
    }

    syncState(state) {
      const isMenu = state === GAME_STATES.MENU;
      const isLevelSelect = state === GAME_STATES.LEVEL_SELECT;
      const isHowToPlay = state === GAME_STATES.HOW_TO_PLAY;
      const isAchievements = state === GAME_STATES.ACHIEVEMENTS;
      const isPlaying = state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED;
      const isComplete = state === GAME_STATES.LEVEL_COMPLETE || state === GAME_STATES.VICTORY;
      const isLocked = state === GAME_STATES.GAME_OVER;

      if (this.mainMenuEl) {
        this.mainMenuEl.hidden = !isMenu;
        if (isMenu) {
          window.requestAnimationFrame(() => this.mainMenuEl.classList.add('is-active'));
        } else {
          this.mainMenuEl.classList.remove('is-active');
        }
      }

      if (this.levelSelectEl) {
        this.levelSelectEl.hidden = !isLevelSelect;
        if (isLevelSelect) {
          this.renderLevelSelectGrid();
          window.requestAnimationFrame(() => this.levelSelectEl.classList.add('is-active'));
        } else {
          this.levelSelectEl.classList.remove('is-active');
        }
      }

      if (this.howToPlayEl) {
        this.howToPlayEl.hidden = !isHowToPlay;
        if (isHowToPlay) {
          window.requestAnimationFrame(() => this.howToPlayEl.classList.add('is-active'));
        } else {
          this.howToPlayEl.classList.remove('is-active');
        }
      }

      if (this.achievementsEl) {
        this.achievementsEl.hidden = !isAchievements;
        if (isAchievements) {
          this.renderAchievementsScreen();
          window.requestAnimationFrame(() => this.achievementsEl.classList.add('is-active'));
        } else {
          this.achievementsEl.classList.remove('is-active');
        }
      }

      if (this.ingameControlsEl) {
        this.ingameControlsEl.hidden = !isPlaying;
        if (isPlaying) {
          this.syncIngameControls(state);
        }
      }

      if (this.completeScreenEl) {
        this.completeScreenEl.hidden = !isComplete;
        if (isComplete) {
          this.renderCompleteScreen(state);
        }
      }

      if (this.lockedScreenEl) {
        this.lockedScreenEl.hidden = !isLocked;
        if (isLocked && this.lockedSummaryEl) {
          const level = this.game.levelManager.currentLevel;
          const prog = level && level.abacus
            ? level.abacus.getCompletionProgress()
            : { matched: 0, total: 0 };
          this.lockedSummaryEl.textContent =
            `Countdown reached 00:00 with ${prog.matched}/${prog.total} columns balanced. Retry the trial to unlock the ledger.`;
        }
      }

      if (!isMenu) {
        this.closeModal();
      }
    }

    syncIngameControls(state) {
      if (this.ingamePauseBtn) {
        const label = this.ingamePauseBtn.querySelector('.btn-label');
        if (label) {
          label.textContent = state === GAME_STATES.PAUSED ? 'RESUME' : 'PAUSE';
        }
      }
      if (this.ingameSoundBtn) {
        const label = this.ingameSoundBtn.querySelector('.btn-label');
        if (label) {
          label.textContent = this.game.settings.audioEnabled ? 'SOUND: ON' : 'SOUND: OFF';
        }
      }
    }

    renderLevelSelectGrid() {
      if (!this.levelGridEl) {
        return;
      }
      const progress = this.game.progressManager;
      if (this.levelProgressPillEl) {
        this.levelProgressPillEl.textContent =
          `UNLOCKED ${progress.getUnlockedCount()}/${LEVEL_DEFINITIONS.length} • COMPLETED ${progress.getCompletedCount()}/${LEVEL_DEFINITIONS.length}`;
      }

      this.levelGridEl.innerHTML = LEVEL_DEFINITIONS.map((def, index) => {
        const unlocked = progress.isUnlocked(def.id);
        const completed = progress.isCompleted(def.id);
        const record = progress.getLevelRecord(def.id);
        const statusLabel = completed ? 'COMPLETED' : unlocked ? 'UNLOCKED' : 'LOCKED';
        const statusClass = completed ? 'is-completed' : unlocked ? 'is-unlocked' : '';
        const recordText = record
          ? `Best: ${record.bestScore} • ${record.bestTimeRemaining}s left (${def.timeLimit}s)`
          : `Target: ${def.targetScore} • ${def.timeLimit}s`;

        return `
          <article class="sector-card ${unlocked ? '' : 'is-locked'} ${completed ? 'is-completed' : ''}" data-portal="${def.id}" role="listitem">
            <div class="sector-preview-wrap">
              <img class="sector-preview-img" src="${def.previewImage}" alt="${def.name} environment preview">
              <span class="sector-index-tag">${String(def.id).padStart(2, '0')}</span>
              ${completed ? '<span class="sector-completed-tag">&#10003; COMPLETED</span>' : ''}
              ${!unlocked ? '<div class="sector-lock-overlay"><span aria-hidden="true">&#128274;</span><span>LOCKED</span></div>' : ''}
            </div>
            <div class="sector-body">
              <div>
                <h3 class="sector-name">${def.name}</h3>
                <p class="sector-desc">${def.description}</p>
              </div>
              <div class="sector-record">${recordText}</div>
              <div class="sector-meta">
                <span class="difficulty-badge ${def.difficultyClass}">${def.difficulty}</span>
                <span class="sector-status-text ${statusClass}">${statusLabel}</span>
              </div>
              <button
                type="button"
                class="cryo-btn ${unlocked ? 'cryo-btn--primary' : ''} cryo-btn--compact"
                data-enter-level="${index}"
                ${unlocked ? '' : 'disabled aria-disabled="true"'}
              >
                <span class="btn-glow" aria-hidden="true"></span>
                <span class="btn-label">${unlocked ? 'ENTER LEVEL' : 'LOCKED'}</span>
              </button>
            </div>
          </article>
        `;
      }).join('');

      this.levelGridEl.querySelectorAll('[data-enter-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.disabled) {
            return;
          }
          const idx = Number.parseInt(btn.getAttribute('data-enter-level'), 10);
          this.game.audio.playChime(820, 0.09, 0.04);
          this.game.startLevel(idx);
        });
      });
    }

    renderCompleteScreen(state) {
      const level = this.game.levelManager.currentLevel;
      const isVictory = state === GAME_STATES.VICTORY;

      if (this.completeKickerEl) {
        this.completeKickerEl.textContent = isVictory ? 'ALL LEVELS COMPLETED' : 'LEVEL COMPLETED';
      }
      if (this.completeTitleEl) {
        this.completeTitleEl.textContent = isVictory
          ? 'THE ETERNAL FROST CONQUERED'
          : (level ? `${level.name.toUpperCase()} CLEARED` : 'SECTOR CLEARED');
      }
      if (this.completeSummaryEl) {
        const scoreText = `Score: ${this.game.scoreManager.score} • Time Left: ${this.game.timerManager.getFormatted()}`;
        if (isVictory) {
          this.completeSummaryEl.textContent =
            `5/5 Trials Completed in CRYO ABACUS – FROZEN DIMENSION! High Score: ${this.game.scoreManager.highScore} (${scoreText})`;
        } else {
          const nextDef = LEVEL_DEFINITIONS[this.game.levelManager.currentIndex + 1];
          this.completeSummaryEl.textContent = nextDef
            ? `${scoreText} — Unlocked: ${nextDef.name} (${nextDef.difficulty}).`
            : scoreText;
        }
      }
      if (this.nextLevelBtn) {
        this.nextLevelBtn.hidden = isVictory || !this.game.levelManager.hasNextLevel();
      }
    }

    handleAction(action) {
      switch (action) {
        case 'start':
          this.game.startLevel(this.game.progressManager.getHighestUnlockedIndex());
          break;
        case 'level-select':
          this.game.openLevelSelectScreen();
          break;
        case 'settings':
          this.openSettings();
          break;
        case 'how-to-play':
          this.game.openHowToPlayScreen();
          break;
        case 'achievements':
          this.game.openAchievementsScreen();
          break;
        case 'quit':
          this.openQuitConfirm();
          break;
        default:
          break;
      }
    }

    openModal(title, htmlContent) {
      if (!this.modalBackdrop || !this.modalTitle || !this.modalBody) {
        return;
      }
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = htmlContent;
      this.modalBackdrop.hidden = false;
      window.requestAnimationFrame(() => {
        this.modalBackdrop.classList.add('is-open');
      });
    }

    closeModal() {
      if (!this.modalBackdrop || this.modalBackdrop.hidden) {
        return;
      }
      this.modalBackdrop.classList.remove('is-open');
      this.modalBackdrop.hidden = true;
    }

    isModalOpen() {
      return Boolean(this.modalBackdrop && !this.modalBackdrop.hidden);
    }

    openSettings() {
      const s = this.game.settings;
      const musicPct = Math.round((s.musicVolume ?? 0.35) * 100);
      const sfxPct = Math.round((s.sfxVolume ?? 0.7) * 100);
      this.openModal(
        'SETTINGS',
        `<div class="settings-list">
          <div class="setting-row">
            <div>
              <strong>Music Volume</strong>
              <div class="level-card-meta">Adjust frozen ambient background music</div>
            </div>
            <div class="volume-control">
              <input type="range" class="cryo-slider" min="0" max="100" value="${musicPct}" data-volume="musicVolume" aria-label="Music Volume">
              <span class="volume-value" data-volume-label="musicVolume">${musicPct}%</span>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <strong>Sound Effects Volume</strong>
              <div class="level-card-meta">Adjust crystal bead, bumper, and hazard SFX</div>
            </div>
            <div class="volume-control">
              <input type="range" class="cryo-slider" min="0" max="100" value="${sfxPct}" data-volume="sfxVolume" aria-label="Sound Effects Volume">
              <span class="volume-value" data-volume-label="sfxVolume">${sfxPct}%</span>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <strong>Master Audio</strong>
              <div class="level-card-meta">Mute or unmute all music and sound effects</div>
            </div>
            <button type="button" class="cryo-btn cryo-btn--compact" data-setting="audioEnabled">
              <span class="btn-label">${s.audioEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
          <div class="setting-row">
            <div>
              <strong>Snowfall & Cryo Particles</strong>
              <div class="level-card-meta">Adjust atmospheric particle density</div>
            </div>
            <button type="button" class="cryo-btn cryo-btn--compact" data-setting="particleDensity">
              <span class="btn-label">${s.particleDensity.toUpperCase()}</span>
            </button>
          </div>
          <div class="setting-row">
            <div>
              <strong>Fullscreen Mode</strong>
              <div class="level-card-meta">Toggle 16:9 fullscreen display</div>
            </div>
            <button type="button" class="cryo-btn cryo-btn--compact" data-fullscreen-toggle="true">
              <span class="btn-label">${this.game.isFullscreen() ? 'ON' : 'OFF'}</span>
            </button>
          </div>
          <div class="setting-row">
            <div>
              <strong>High-Contrast Panels</strong>
              <div class="level-card-meta">Increase overlay opacity for maximum readability</div>
            </div>
            <button type="button" class="cryo-btn cryo-btn--compact" data-setting="highContrast">
              <span class="btn-label">${s.highContrast ? 'ON' : 'OFF'}</span>
            </button>
          </div>
          <div class="guide-item">
            <strong>Keyboard &amp; Mouse Controls</strong>
            <span><strong>Mouse:</strong> Move to aim • Left-click to launch • Click seated bead to eject. <strong>Keyboard:</strong> A/D or &larr;/&rarr; move • W/S or &uarr;/&darr; aim • Q/E cycle bead • Space/Enter launch • P/Esc pause • R restart.</span>
          </div>
          <div class="setting-row">
            <div>
              <strong>Reset Level Progression</strong>
              <div class="level-card-meta">Lock sectors 2–5 and clear completion badges</div>
            </div>
            <button type="button" class="cryo-btn cryo-btn--danger cryo-btn--compact" data-reset-progress="true">
              <span class="btn-label">RESET</span>
            </button>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="cryo-btn cryo-btn--primary cryo-btn--compact" data-settings-back="true">
            <span class="btn-label">BACK TO MAIN MENU</span>
          </button>
        </div>`
      );

      const fsBtn = this.modalBody.querySelector('[data-fullscreen-toggle]');
      if (fsBtn) {
        fsBtn.addEventListener('click', () => {
          this.game.toggleFullscreen().finally(() => this.openSettings());
        });
      }

      const backBtn = this.modalBody.querySelector('[data-settings-back]');
      if (backBtn) {
        backBtn.addEventListener('click', () => {
          this.closeModal();
          this.game.returnToMenu();
        });
      }

      this.modalBody.querySelectorAll('[data-volume]').forEach((slider) => {
        slider.addEventListener('input', () => {
          const key = slider.getAttribute('data-volume');
          const pct = Number.parseInt(slider.value, 10);
          this.game.setVolumeSetting(key, pct / 100);
          const label = this.modalBody.querySelector(`[data-volume-label="${key}"]`);
          if (label) {
            label.textContent = `${pct}%`;
          }
        });
      });

      this.modalBody.querySelectorAll('[data-setting]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-setting');
          this.game.cycleSetting(key);
          this.game.unlockAchievement('frost_tuner');
          this.openSettings();
        });
      });

      const resetBtn = this.modalBody.querySelector('[data-reset-progress]');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.openResetProgressConfirm();
        });
      }
    }

    renderAchievementsScreen() {
      if (!this.achievementsGridEl) {
        return;
      }
      const unlockedCount = this.game.achievements.filter((a) => a.unlocked).length;
      if (this.achievementsCountPillEl) {
        this.achievementsCountPillEl.textContent = `UNLOCKED ${unlockedCount}/${this.game.achievements.length}`;
      }

      this.achievementsGridEl.innerHTML = this.game.achievements.map((item) => `
        <article class="achievement-card ${item.unlocked ? 'is-unlocked' : ''}" role="listitem">
          <div>
            <h3 class="achievement-card-title">${item.title}</h3>
            <p class="achievement-card-desc">${item.description}</p>
          </div>
          <span class="badge-pill ${item.unlocked ? 'is-unlocked' : ''}">
            ${item.unlocked ? '&#10003; UNLOCKED' : 'LOCKED'}
          </span>
        </article>
      `).join('');
    }

    openResetProgressConfirm() {
      this.openModal(
        'RESET PROGRESS',
        `<p>Are you sure you want to reset all CRYO ABACUS progression? This will lock Levels 2–10, clear completion records, and reset achievements.</p>
         <div class="modal-actions">
           <button type="button" class="cryo-btn cryo-btn--compact" data-reset-cancel="true">
             <span class="btn-label">CANCEL</span>
           </button>
           <button type="button" class="cryo-btn cryo-btn--danger cryo-btn--compact" data-reset-confirm="true">
             <span class="btn-label">CONFIRM RESET</span>
           </button>
         </div>`
      );

      const cancelBtn = this.modalBody.querySelector('[data-reset-cancel]');
      const confirmBtn = this.modalBody.querySelector('[data-reset-confirm]');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => this.closeModal());
      }
      if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
          this.game.resetAllProgress();
          this.closeModal();
          if (this.game.stateManager.is(GAME_STATES.ACHIEVEMENTS)) {
            this.renderAchievementsScreen();
          }
        });
      }
    }

    openHowToPlay() {
      this.openModal(
        'HOW TO PLAY',
        `<div class="guide-list">
          <div class="guide-item">
            <strong>1. Five Trials of the Frozen Dimension</strong>
            <span>Progress from <em>Crystal Awakening</em> through <em>The Eternal Frost</em>. Completing each level unlocks the next sector.</span>
          </div>
          <div class="guide-item">
            <strong>2. Level Selection & Navigation</strong>
            <span>Open <strong>LEVEL SELECT</strong> to inspect all five environments, difficulty tiers, and completion badges. Locked levels cannot be entered until unlocked.</span>
          </div>
          <div class="guide-item">
            <strong>3. Session Controls</strong>
            <span>Press <strong>P</strong> or <strong>Esc</strong> to pause/resume, <strong>R</strong> to restart the sector timer, and click the central frost-valve abacus on the main menu to test resonance.</span>
          </div>
        </div>`
      );
    }

    openAchievements() {
      const rows = this.game.achievements.map((item) => `
        <div class="achievement-row ${item.unlocked ? 'is-unlocked' : ''}">
          <div>
            <strong>${item.title}</strong>
            <div class="level-card-meta">${item.description}</div>
          </div>
          <span class="badge-pill ${item.unlocked ? 'is-unlocked' : ''}">
            ${item.unlocked ? 'UNLOCKED' : 'LOCKED'}
          </span>
        </div>
      `).join('');

      this.openModal('ACHIEVEMENTS', `<div class="achievement-list">${rows}</div>`);
    }

    openQuitConfirm() {
      this.openModal(
        'QUIT GAME',
        `<p>Are you sure you want to seal the Frozen Dimension and exit the main menu?</p>
         <div class="modal-actions">
           <button type="button" class="cryo-btn cryo-btn--compact" data-quit-cancel="true">
             <span class="btn-label">CANCEL</span>
           </button>
           <button type="button" class="cryo-btn cryo-btn--danger cryo-btn--compact" data-quit-confirm="true">
             <span class="btn-label">CONFIRM QUIT</span>
           </button>
         </div>`
      );

      const cancelBtn = this.modalBody.querySelector('[data-quit-cancel]');
      const confirmBtn = this.modalBody.querySelector('[data-quit-confirm]');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => this.closeModal());
      }
      if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
          this.closeModal();
          this.game.quitToStandby();
        });
      }
    }

    showAchievementToast(title) {
      if (!this.toastEl || !this.toastTitleEl) {
        return;
      }
      this.toastTitleEl.textContent = title;
      this.toastEl.hidden = false;
      if (this.toastTimeout) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastEl.hidden = true;
      }, 2800);
    }
  }

  /**
   * Main game controller coordinating initialization, delta-time updates,
   * state transitions, level management, progression, input, score/timers, and rendering.
   */
  class CryoAbacusGame {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.container = container;

      this.stateManager = new GameStateManager(GAME_STATES.BOOT);
      this.assets = new AssetManager(GAME_CONFIG.ASSET_PATHS);
      this.audio = new CryoAudio();
      this.input = new InputManager(
        this.canvas,
        GAME_CONFIG.VIRTUAL_WIDTH,
        GAME_CONFIG.VIRTUAL_HEIGHT
      );
      this.levelManager = new LevelManager(LEVEL_DEFINITIONS);
      this.progressManager = new ProgressManager(
        GAME_CONFIG.TOTAL_LEVELS,
        GAME_CONFIG.STORAGE_KEYS.progress
      );
      this.scoreManager = new ScoreManager();
      this.scoreManager.highScore = this.progressManager.highScore;
      this.timerManager = new TimerManager();
      this.renderer = new GameRenderer(this.canvas, GAME_CONFIG);

      this.settings = this._loadSettings();
      this.achievements = this._loadAchievements();

      this.dpr = 1;
      this.lastTimestamp = 0;
      this.rafId = null;
      this.elapsedTime = 0;

      this.abacus = {
        x: GAME_CONFIG.VIRTUAL_WIDTH / 2,
        y: 316,
        width: 132,
        height: 132,
        hovered: false,
        pulseBoost: 0
      };

      this.snowflakes = [];
      this.motes = [];
      this.leaves = [];
      this.fireflies = [];
      this.butterflies = [];
      this._rebuildAtmosphericParticles();

      this.ui = new MenuUIController(this);
      this.stateManager.onChange((nextState) => this.ui.syncState(nextState));

      this._onResize = this._syncCanvasResolution.bind(this);
      this._onVisibilityChange = () => {
        if (document.hidden && this.stateManager.is(GAME_STATES.PLAYING)) {
          this.togglePause();
        }
      };
      this._loop = this._tick.bind(this);
    }

    _loadSettings() {
      const defaults = {
        particleDensity: 'medium',
        audioEnabled: true,
        musicVolume: 0.35,
        sfxVolume: 0.7,
        highContrast: false
      };
      try {
        const raw = window.localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.settings);
        return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
      } catch {
        return defaults;
      }
    }

    _saveSettings() {
      try {
        window.localStorage.setItem(
          GAME_CONFIG.STORAGE_KEYS.settings,
          JSON.stringify(this.settings)
        );
      } catch {
        // Ignore storage errors.
      }
    }

    _loadAchievements() {
      const base = [
        {
          id: 'first_level',
          title: 'First Calibration',
          description: 'Complete your first level in CRYO ABACUS.',
          unlocked: false
        },
        {
          id: 'three_levels',
          title: 'Triple Convergence',
          description: 'Complete any three levels in the Frozen Dimension.',
          unlocked: false
        },
        {
          id: 'all_five_levels',
          title: 'Eternal Frost Master',
          description: 'Complete the first five levels in CRYO ABACUS.',
          unlocked: false
        },
        {
          id: 'all_ten_levels',
          title: 'Grand Sanctuary Master',
          description: 'Complete all ten levels in CRYO ABACUS.',
          unlocked: false
        },
        {
          id: 'accurate_balancing',
          title: 'Precision Balancer',
          description: 'Complete a level without ejecting beads or hitting frost fractures.',
          unlocked: false
        },
        {
          id: 'no_loss_completion',
          title: 'Unbroken Ledger',
          description: 'Complete all ten levels without losing (zero timer expirations).',
          unlocked: false
        },
        {
          id: 'awakened_dimension',
          title: 'Awakened Dimension',
          description: 'Enter the CRYO ABACUS – FROZEN DIMENSION main menu.',
          unlocked: true
        },
        {
          id: 'abacus_resonance',
          title: 'Abacus Resonance',
          description: 'Interact with the central Crystal Frost-Valve Abacus.',
          unlocked: false
        },
        {
          id: 'sector_surveyor',
          title: 'Sector Surveyor',
          description: 'Inspect the Level Selection screen.',
          unlocked: false
        },
        {
          id: 'frost_tuner',
          title: 'Frost Tuner',
          description: 'Customize a setting in the Settings panel.',
          unlocked: false
        }
      ];
      try {
        const raw = window.localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.achievements);
        if (!raw) {
          return base;
        }
        const savedIds = new Set(JSON.parse(raw));
        return base.map((item) => ({
          ...item,
          unlocked: item.unlocked || savedIds.has(item.id)
        }));
      } catch {
        return base;
      }
    }

    unlockAchievement(id) {
      const target = this.achievements.find((a) => a.id === id);
      if (!target || target.unlocked) {
        return;
      }
      target.unlocked = true;
      this.ui.showAchievementToast(target.title);
      try {
        const unlockedIds = this.achievements.filter((a) => a.unlocked).map((a) => a.id);
        window.localStorage.setItem(
          GAME_CONFIG.STORAGE_KEYS.achievements,
          JSON.stringify(unlockedIds)
        );
      } catch {
        // Ignore storage errors.
      }
    }

    isFullscreen() {
      return typeof document !== 'undefined' && Boolean(document.fullscreenElement);
    }

    async toggleFullscreen() {
      if (typeof document === 'undefined' || !this.container) {
        return;
      }
      try {
        if (!document.fullscreenElement) {
          if (this.container.requestFullscreen) {
            await this.container.requestFullscreen();
          }
        } else if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore fullscreen errors if blocked by browser policy.
      }
    }

    setVolumeSetting(key, value) {
      const clamped = Math.max(0, Math.min(1, Number(value) || 0));
      if (key === 'musicVolume') {
        this.settings.musicVolume = clamped;
        this.audio.setMusicVolume(clamped);
      } else if (key === 'sfxVolume') {
        this.settings.sfxVolume = clamped;
        this.audio.setSfxVolume(clamped);
      }
      this._saveSettings();
    }

    cycleSetting(key) {
      if (key === 'particleDensity') {
        const order = ['low', 'medium', 'high'];
        const nextIdx = (order.indexOf(this.settings.particleDensity) + 1) % order.length;
        this.settings.particleDensity = order[nextIdx];
        this._rebuildAtmosphericParticles();
      } else if (key === 'audioEnabled') {
        this.settings.audioEnabled = !this.settings.audioEnabled;
        this.audio.setEnabled(this.settings.audioEnabled);
      } else if (key === 'highContrast') {
        this.settings.highContrast = !this.settings.highContrast;
        this._applyVisualSettings();
      }
      this._saveSettings();
    }

    _applyVisualSettings() {
      this.audio.setEnabled(this.settings.audioEnabled);
      this.audio.setMusicVolume(this.settings.musicVolume ?? 0.35);
      this.audio.setSfxVolume(this.settings.sfxVolume ?? 0.7);
      if (this.container) {
        this.container.classList.toggle('high-contrast', this.settings.highContrast);
      }
    }

    _rebuildAtmosphericParticles() {
      const densityMap = {
        low: { leaves: 14, fireflies: 16, butterflies: 3, motes: 12 },
        medium: { leaves: 26, fireflies: 30, butterflies: 5, motes: 22 },
        high: { leaves: 44, fireflies: 48, butterflies: 8, motes: 36 }
      };
      const counts = densityMap[this.settings.particleDensity] || densityMap.medium;
      const leafColors = ['#86f5b0', '#b6e878', '#f6df9d', '#74d6a8'];
      const butterflyColors = ['#7fffe8', '#ffd778', '#f9a8d4', '#8ad8ff'];

      this.snowflakes = [];
      this.leaves = Array.from({ length: counts.leaves }, () => ({
        x: Math.random() * GAME_CONFIG.VIRTUAL_WIDTH,
        y: Math.random() * GAME_CONFIG.VIRTUAL_HEIGHT,
        size: 3.5 + Math.random() * 4.5,
        speedY: 16 + Math.random() * 22,
        driftX: -12 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.8,
        alpha: 0.45 + Math.random() * 0.4,
        color: leafColors[Math.floor(Math.random() * leafColors.length)]
      }));

      this.fireflies = Array.from({ length: counts.fireflies }, () => ({
        x: Math.random() * GAME_CONFIG.VIRTUAL_WIDTH,
        y: Math.random() * GAME_CONFIG.VIRTUAL_HEIGHT,
        radius: 1.8 + Math.random() * 2.2,
        speedX: (Math.random() - 0.5) * 18,
        speedY: -(6 + Math.random() * 14),
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.35 ? '#fde08d' : '#7fffe8'
      }));

      this.butterflies = Array.from({ length: counts.butterflies }, () => ({
        x: Math.random() * GAME_CONFIG.VIRTUAL_WIDTH,
        y: 80 + Math.random() * (GAME_CONFIG.VIRTUAL_HEIGHT - 180),
        speedX: (Math.random() > 0.5 ? 1 : -1) * (18 + Math.random() * 20),
        phase: Math.random() * Math.PI * 2,
        wingSpeed: 7 + Math.random() * 4,
        scale: 0.8 + Math.random() * 0.45,
        color: butterflyColors[Math.floor(Math.random() * butterflyColors.length)]
      }));

      this.motes = Array.from({ length: counts.motes }, () => ({
        x: Math.random() * GAME_CONFIG.VIRTUAL_WIDTH,
        y: Math.random() * GAME_CONFIG.VIRTUAL_HEIGHT,
        radius: 1.3 + Math.random() * 2.0,
        speedY: -(6 + Math.random() * 12),
        driftX: (Math.random() - 0.5) * 10,
        alpha: 0.25 + Math.random() * 0.45
      }));
    }

    _syncCanvasResolution() {
      const deviceRatio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      this.dpr = Math.min(deviceRatio, 2);
      const targetWidth = Math.round(GAME_CONFIG.VIRTUAL_WIDTH * this.dpr);
      const targetHeight = Math.round(GAME_CONFIG.VIRTUAL_HEIGHT * this.dpr);

      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }
    }

    _createLevelContext() {
      return {
        assets: this.assets,
        audio: this.audio,
        input: this.input,
        score: this.scoreManager,
        timer: this.timerManager,
        state: this.stateManager,
        progress: this.progressManager,
        config: GAME_CONFIG
      };
    }

    init() {
      this._syncCanvasResolution();
      this._applyVisualSettings();
      window.addEventListener('resize', this._onResize);
      document.addEventListener('fullscreenchange', this._onResize);
      document.addEventListener('visibilitychange', this._onVisibilityChange);

      this.assets.loadImage('menuBg', GAME_CONFIG.MENU_BG_FILE).catch(() => {});
      this.assets.loadImage('levelSelectBg', GAME_CONFIG.LEVEL_SELECT_BG_FILE).catch(() => {});
      for (const def of LEVEL_DEFINITIONS) {
        this.assets.loadImage(def.bgKey, def.previewFile).catch(() => {});
      }

      this.selectLevel(0);
      this.stateManager.setState(GAME_STATES.MENU);
      this.ui.syncState(this.stateManager.current);
    }

    start() {
      if (this.stateManager.is(GAME_STATES.BOOT)) {
        this.init();
      }
      this.lastTimestamp = performance.now();
      this.rafId = window.requestAnimationFrame(this._loop);
    }

    stop() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.audio.stopMusic();
      window.removeEventListener('resize', this._onResize);
      document.removeEventListener('fullscreenchange', this._onResize);
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
      this.input.destroy();
    }

    selectLevel(index) {
      const def = LEVEL_DEFINITIONS[index];
      if (!def || !this.progressManager.isUnlocked(def.id)) {
        this.audio.playChime(240, 0.08, 0.03);
        return null;
      }
      const level = this.levelManager.loadLevel(index, this._createLevelContext());
      if (level) {
        this.timerManager.start(level.timeLimit, 'countdown');
        if (!this.stateManager.is(GAME_STATES.PLAYING)) {
          this.timerManager.pause();
        }
      }
      return level;
    }

    startLevel(index) {
      const def = LEVEL_DEFINITIONS[index];
      if (!def || !this.progressManager.isUnlocked(def.id)) {
        this.audio.playChime(240, 0.08, 0.03);
        return false;
      }
      const level = this.selectLevel(index);
      if (!level) {
        return false;
      }
      this.scoreManager.resetCurrent();
      this.timerManager.start(level.timeLimit, 'countdown');
      return this.stateManager.setState(GAME_STATES.PLAYING);
    }

    resetAllProgress() {
      this.progressManager.reset();
      this.scoreManager.resetAll();
      this.scoreManager.highScore = 0;
      for (const item of this.achievements) {
        item.unlocked = item.id === 'awakened_dimension';
      }
      try {
        window.localStorage.setItem(
          GAME_CONFIG.STORAGE_KEYS.achievements,
          JSON.stringify(['awakened_dimension'])
        );
      } catch {
        // Ignore storage errors.
      }
      this.selectLevel(0);
    }

    completeCurrentLevel() {
      const level = this.levelManager.currentLevel;
      if (!level || !level.abacus || !level.abacus.isSolved()) {
        return false;
      }
      this.timerManager.pause();
      const timeRemaining = this.timerManager.remaining;
      const timeBonus = Math.ceil(timeRemaining) * 10;
      this.scoreManager.add(level.targetScore + timeBonus);
      this.scoreManager.commitLevelScore(level.id);
      this.progressManager.completeLevel(level.id, this.scoreManager.score, timeRemaining);

      const completedCount = this.progressManager.getCompletedCount();
      if (completedCount >= 1) {
        this.unlockAchievement('first_level');
      }
      if (completedCount >= 3) {
        this.unlockAchievement('three_levels');
      }
      if (level.abacus.ejectCount === 0 && level.abacus.hazardHitCount === 0) {
        this.unlockAchievement('accurate_balancing');
      }
      if (completedCount >= 5) {
        this.unlockAchievement('all_five_levels');
      }
      if (completedCount >= GAME_CONFIG.TOTAL_LEVELS) {
        this.unlockAchievement('all_ten_levels');
        if (this.progressManager.losses === 0) {
          this.unlockAchievement('no_loss_completion');
        }
      }

      if (level.id === GAME_CONFIG.TOTAL_LEVELS) {
        this.audio.playVictoryFanfare();
        return this.stateManager.setState(GAME_STATES.VICTORY);
      }
      this.audio.playLevelComplete();
      return this.stateManager.setState(GAME_STATES.LEVEL_COMPLETE);
    }

    advanceToNextLevel() {
      const nextIdx = this.levelManager.currentIndex + 1;
      if (nextIdx >= LEVEL_DEFINITIONS.length) {
        return false;
      }
      return this.startLevel(nextIdx);
    }

    openLevelSelectScreen() {
      this.timerManager.pause();
      this.unlockAchievement('sector_surveyor');
      return this.stateManager.setState(GAME_STATES.LEVEL_SELECT);
    }

    openHowToPlayScreen() {
      this.timerManager.pause();
      return this.stateManager.setState(GAME_STATES.HOW_TO_PLAY);
    }

    openAchievementsScreen() {
      this.timerManager.pause();
      return this.stateManager.setState(GAME_STATES.ACHIEVEMENTS);
    }

    returnToMenu() {
      this.timerManager.pause();
      return this.stateManager.setState(GAME_STATES.MENU);
    }

    quitToStandby() {
      this.timerManager.pause();
      return this.stateManager.setState(GAME_STATES.EXITED);
    }

    togglePause() {
      if (this.stateManager.is(GAME_STATES.PLAYING)) {
        this.timerManager.pause();
        this.stateManager.setState(GAME_STATES.PAUSED);
      } else if (this.stateManager.is(GAME_STATES.PAUSED)) {
        this.timerManager.resume();
        this.stateManager.setState(GAME_STATES.PLAYING);
      }
    }

    _tick(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), GAME_CONFIG.MAX_DELTA_SECONDS);

      this.update(dt);
      this.renderer.render(this);
      this.input.endFrame();

      this.rafId = window.requestAnimationFrame(this._loop);
    }

    _handleGlobalInput() {
      if (this.input.wasKeyPressed('Escape')) {
        if (this.ui.isModalOpen()) {
          this.ui.closeModal();
          return;
        }
        if (this.stateManager.isAny(GAME_STATES.LEVEL_SELECT, GAME_STATES.HOW_TO_PLAY, GAME_STATES.ACHIEVEMENTS)) {
          this.returnToMenu();
          return;
        }
      }

      if (this.stateManager.is(GAME_STATES.EXITED)) {
        if (this.input.wasKeyPressed('Enter') || this.input.wasKeyPressed(' ')) {
          this.stateManager.setState(GAME_STATES.MENU);
        }
        return;
      }

      if (this.stateManager.is(GAME_STATES.MENU) && !this.ui.isModalOpen()) {
        const abacusRect = {
          x: this.abacus.x - this.abacus.width / 2,
          y: this.abacus.y - this.abacus.height / 2,
          width: this.abacus.width,
          height: this.abacus.height
        };
        this.abacus.hovered = this.input.isPointerInRect(abacusRect);
        if (this.input.wasPointerClickedInRect(abacusRect)) {
          this.abacus.pulseBoost = 1;
          this.audio.playChime(920, 0.14, 0.05);
          this.unlockAchievement('abacus_resonance');
        }
      }

      if (
        this.stateManager.isAny(GAME_STATES.PLAYING, GAME_STATES.PAUSED) &&
        (this.input.wasKeyPressed('p') ||
          this.input.wasKeyPressed('P') ||
          this.input.wasKeyPressed('Escape'))
      ) {
        this.togglePause();
      } else if (
        this.stateManager.is(GAME_STATES.PLAYING) &&
        (this.input.wasKeyPressed('r') || this.input.wasKeyPressed('R'))
      ) {
        this.startLevel(this.levelManager.currentIndex);
      }

      if (this.stateManager.is(GAME_STATES.PLAYING)) {
        const level = this.levelManager.currentLevel;
        if (level && level.abacus) {
          const pointer = this.input.getPointer();
          if (Collision.pointInRect(pointer.x, pointer.y, level.abacus.bounds)) {
            level.abacus.aimAt(pointer.x, pointer.y);
          }

          if (this.input.wasKeyPressed('q') || this.input.wasKeyPressed('Q')) {
            level.abacus.cycleBeadValue(-1);
            if (level.tutorial) level.tutorial.cycledBead = true;
            this.audio.playChime(600, 0.05, 0.025);
          } else if (this.input.wasKeyPressed('e') || this.input.wasKeyPressed('E')) {
            level.abacus.cycleBeadValue(1);
            if (level.tutorial) level.tutorial.cycledBead = true;
            this.audio.playChime(660, 0.05, 0.025);
          }

          if (this.input.wasKeyPressed(' ') || this.input.wasKeyPressed('Enter')) {
            if (level.abacus.launchBead()) {
              this.audio.playBeadLaunch();
            }
          }

          if (this.input.pointer.wasPressed) {
            const result = level.abacus.handlePointerClick(pointer.x, pointer.y);
            if (result && result.action === 'launched') {
              this.audio.playBeadLaunch();
            } else if (result && result.action === 'removed') {
              this.audio.playBeadEject();
            }
          }
        }
      }
    }

    _updateParticles(dt) {
      for (const l of this.leaves) {
        l.y += l.speedY * dt;
        l.x += (l.driftX + Math.sin(this.elapsedTime * 1.4 + l.phase) * 18) * dt;
        l.rot += l.rotSpeed * dt;
        if (l.y > GAME_CONFIG.VIRTUAL_HEIGHT + 12) {
          l.y = -12;
          l.x = Math.random() * GAME_CONFIG.VIRTUAL_WIDTH;
        }
        if (l.x < -12) l.x = GAME_CONFIG.VIRTUAL_WIDTH + 12;
        if (l.x > GAME_CONFIG.VIRTUAL_WIDTH + 12) l.x = -12;
      }

      for (const f of this.fireflies) {
        f.x += (f.speedX + Math.sin(this.elapsedTime * 1.6 + f.phase) * 14) * dt;
        f.y += (f.speedY + Math.cos(this.elapsedTime * 1.2 + f.phase) * 10) * dt;
        if (f.y < -10) {
          f.y = GAME_CONFIG.VIRTUAL_HEIGHT + 10;
          f.x = Math.random() * GAME_CONFIG.VIRTUAL_WIDTH;
        }
        if (f.x < -10) f.x = GAME_CONFIG.VIRTUAL_WIDTH + 10;
        if (f.x > GAME_CONFIG.VIRTUAL_WIDTH + 10) f.x = -10;
      }

      for (const b of this.butterflies) {
        b.x += b.speedX * dt;
        b.y += Math.sin(this.elapsedTime * 2.3 + b.phase) * 18 * dt;
        if (b.x < -24) b.x = GAME_CONFIG.VIRTUAL_WIDTH + 24;
        if (b.x > GAME_CONFIG.VIRTUAL_WIDTH + 24) b.x = -24;
      }

      for (const m of this.motes) {
        m.y += m.speedY * dt;
        m.x += m.driftX * dt;
        if (m.y < -4) {
          m.y = GAME_CONFIG.VIRTUAL_HEIGHT + 4;
          m.x = Math.random() * GAME_CONFIG.VIRTUAL_WIDTH;
        }
        if (m.x < -4) m.x = GAME_CONFIG.VIRTUAL_WIDTH + 4;
        if (m.x > GAME_CONFIG.VIRTUAL_WIDTH + 4) m.x = -4;
      }
    }

    update(dt) {
      this._handleGlobalInput();

      if (this.abacus.pulseBoost > 0) {
        this.abacus.pulseBoost = Math.max(0, this.abacus.pulseBoost - dt * 1.8);
      }

      if (this.stateManager.is(GAME_STATES.PAUSED)) {
        return;
      }

      this.elapsedTime += dt;
      this._updateParticles(dt);

      if (this.stateManager.is(GAME_STATES.PLAYING)) {
        const level = this.levelManager.currentLevel;
        if (level && level.abacus) {
          let moveDir = 0;
          if (this.input.isKeyDown('ArrowLeft') || this.input.isKeyDown('a') || this.input.isKeyDown('A')) {
            moveDir -= 1;
          }
          if (this.input.isKeyDown('ArrowRight') || this.input.isKeyDown('d') || this.input.isKeyDown('D')) {
            moveDir += 1;
          }
          let aimDir = 0;
          if (this.input.isKeyDown('ArrowUp') || this.input.isKeyDown('w') || this.input.isKeyDown('W')) {
            aimDir -= 1;
          }
          if (this.input.isKeyDown('ArrowDown') || this.input.isKeyDown('s') || this.input.isKeyDown('S')) {
            aimDir += 1;
          }
          level.abacus.updateLauncher(moveDir, aimDir, dt);
        }

        this.timerManager.update(dt);
        this.levelManager.update(dt, this._createLevelContext());
        if (level && level.abacus && level.abacus.isSolved()) {
          this.completeCurrentLevel();
          return;
        }
        if (this.timerManager.expired) {
          if (level && level.abacus) {
            level.abacus.lock();
          }
          this.progressManager.recordLoss();
          this.audio.playFailure();
          this.stateManager.setState(GAME_STATES.GAME_OVER);
        }
      }
    }
  }

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    const container = document.getElementById('game-container');
    if (!canvas || !container) {
      return;
    }

    const game = new CryoAbacusGame(canvas, container);
    game.init();
    game.start();

    window.CRYO_ABACUS = Object.freeze({
      game,
      config: GAME_CONFIG,
      states: GAME_STATES,
      Collision,
      Physics,
      GameObject,
      AbacusBead,
      AbacusColumn,
      AbacusBumper,
      FrostFractureHazard,
      HAZARD_STATES,
      AbacusMechanism,
      ScoreManager,
      ProgressManager,
      TimerManager,
      GameStateManager,
      LevelManager,
      InputManager,
      GameRenderer
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
      bootstrap();
    }
  }
})();
