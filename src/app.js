import { PHASES } from './constants.js';
import { PhysicsWorld } from './physics/PhysicsWorld.js';
import { NumberComposer } from './physics/NumberComposer.js';
import { GarbageCollector } from './physics/GarbageCollector.js';
import { BrickRenderer } from './rendering/BrickRenderer.js';
import { PhaseManager } from './phases/PhaseManager.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { CRTTransition } from './transition/CRTTransition.js';

// Main application orchestrator. Manages the render loop, phase transitions,
// physics updates, and coordinates all subsystems.
export class App {
  constructor(options = {}) {
    this.canvas = document.getElementById('main');
    this.ctx = this.canvas.getContext('2d');
    this.videoEl = document.getElementById('movie');
    this.startScreen = document.getElementById('start-screen');
    this.debugOverlay = document.getElementById('debug-overlay');

    this.debug = options.debug || false;
    this.speedMultiplier = options.speed || 1;

    // Subsystems
    this.physics = new PhysicsWorld();
    this.composer = new NumberComposer(this.physics);
    this.gc = new GarbageCollector(this.physics);
    this.renderer = new BrickRenderer();
    this.phaseManager = new PhaseManager();
    this.audio = new AudioEngine();
    this.crt = new CRTTransition(this.canvas, this.ctx, this.videoEl, this.audio);

    // Frame tracking
    this.lastFrame = null;
    this.frameCount = 0;
    this.fpsTime = 0;
    this.fps = 0;
    this.started = false;

    // Player controls timeout
    this.controlsTimeout = null;

    // Bind and listen for resize
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Show debug overlay if enabled
    if (this.debug && this.debugOverlay) {
      this.debugOverlay.style.display = 'block';
    }

    // Handle mouse movement for player controls
    window.addEventListener('mousemove', () => this.handleMouseMove());
  }

  handleMouseMove() {
    if (this.phaseManager.phase === PHASES.PLAYING) {
      this.videoEl.controls = true;
      if (this.controlsTimeout) clearTimeout(this.controlsTimeout);
      this.controlsTimeout = setTimeout(() => {
        this.videoEl.controls = false;
      }, 3000);
    }
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.physics.resize(this.canvas.width, this.canvas.height);
    this.composer.recalculate(this.canvas.width, this.canvas.height);

    // If already running, re-render current time to reposition bricks
    if (this.started && this.phaseManager.phase !== PHASES.FINALE && this.phaseManager.phase !== PHASES.PLAYING) {
      const config = this.phaseManager.getPhaseConfig();
      // Force full re-render by clearing current time
      this.composer.clear();
      this.composer.setTime(this.phaseManager.getTimeString(), config);
    }
  }

  start() {
    if (this.started) return;
    this.started = true;

    // Hide start screen
    this.startScreen.style.display = 'none';

    // Request fullscreen
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } catch (e) { /* fullscreen not critical */ }

    // Unlock audio
    this.audio.unlock();

    // Start the countdown
    this.phaseManager.start(this.speedMultiplier);

    // Set initial time display
    const config = this.phaseManager.getPhaseConfig();
    this.composer.setTime(this.phaseManager.getTimeString(), config);

    // Apply initial physics config
    this.physics.setGravity(config.gravity.x, config.gravity.y);

    // Start the render loop
    requestAnimationFrame((t) => this.loop(t));
  }

  loop(now) {
    // Stop loop if video is playing
    if (this.phaseManager.phase === PHASES.PLAYING) return;

    if (this.lastFrame === null) {
      this.lastFrame = now;
      this.fpsTime = now;
      requestAnimationFrame((t) => this.loop(t));
      return;
    }

    const delta = now - this.lastFrame;
    this.lastFrame = now;

    // FPS tracking
    this.frameCount++;
    if (now - this.fpsTime >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.fpsTime = now;
    }

    // === FINALE MODE ===
    if (this.phaseManager.phase === PHASES.FINALE) {
      if (!this.crt.running && !this.crt.done) {
        // Snapshot bricks and start CRT transition
        const allBricks = this.composer.getAllBricks();
        this.crt.begin(allBricks, this.composer.brickSize);
        // Clear physics world
        this.composer.clear();
      }

      if (this.crt.running) {
        this.crt.update(now);
      }

      if (this.crt.done) {
        this.phaseManager.phase = PHASES.PLAYING;
        return; // Stop the loop
      }

      requestAnimationFrame((t) => this.loop(t));
      return;
    }

    // === COUNTDOWN MODE ===

    // Update physics
    this.physics.update(delta);

    // Update phase manager (check for tick, phase change)
    const { ticked, phaseChanged, minuteChanged } = this.phaseManager.update(now);

    // Handle phase change — reconfigure physics
    if (phaseChanged && this.phaseManager.phase !== PHASES.FINALE) {
      const config = this.phaseManager.getPhaseConfig();
      this.physics.setGravity(config.gravity.x, config.gravity.y);

      if (config.wallsActive) {
        this.physics.addSideWalls();
      } else {
        this.physics.removeSideWalls();
      }
    }

    // Handle FINALE transition
    if (this.phaseManager.phase === PHASES.FINALE) {
      requestAnimationFrame((t) => this.loop(t));
      return;
    }

    // Handle second tick — update digits + audio
    if (ticked) {
      const config = this.phaseManager.getPhaseConfig();
      const timeStr = this.phaseManager.getTimeString();
      this.composer.setTime(timeStr, config);

      // Audio triggers
      if (config.soundOnTick === 'second') {
        // Only play snap during the final 10 seconds
        if (this.phaseManager.remainingSeconds <= 10) {
          this.audio.playSnap();
        }
        // Always emit Master Builder sparks in Phase 3
        if (this.phaseManager.phase === PHASES.PHASE_3) {
          this.emitSparks();
        }
      } else if (config.soundOnTick === 'minute' && minuteChanged) {
        this.audio.playClick();
      }
    }

    // Garbage collection
    this.gc.update(now, this.composer.fallingBricks, this.canvas.width, this.canvas.height);

    // === RENDER ===
    this.render(now);

    // Debug overlay
    if (this.debug) this.updateDebug();

    requestAnimationFrame((t) => this.loop(t));
  }

  render(now) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const config = this.phaseManager.getPhaseConfig();

    // Background
    ctx.fillStyle = this.phaseManager.getBackgroundColor();
    ctx.fillRect(0, 0, w, h);

    // Draw active digit bricks (static)
    const activeBricks = this.composer.getActiveBricks();
    this.renderer.drawAll(ctx, activeBricks, this.composer.brickSize, config.glowIntensity);

    // Draw falling bricks
    this.renderer.drawAll(ctx, this.composer.fallingBricks, this.composer.brickSize, config.glowIntensity);

    // Draw Master Builder Sparks
    this.drawParticles(ctx);
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = p.life;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
  }

  emitSparks() {
    const colors = ['#00FFFF', '#FFD700', '#FFFFFF']; // Cyan, Gold, White
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    for (let i = 0; i < 15; i++) {
      if (this.particles.length >= this.maxParticles) return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 15;
      this.particles.push({
        x: centerX + (Math.random() - 0.5) * 400,
        y: centerY + (Math.random() - 0.5) * 200,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  updateDebug() {
    if (!this.debugOverlay) return;
    const active = this.composer.getActiveBricks().length;
    const falling = this.composer.fallingBricks.length;
    const phase = this.phaseManager.phase;
    const time = this.phaseManager.getTimeString();
    const speed = this.speedMultiplier;

    this.debugOverlay.textContent =
      `FPS: ${this.fps}\n` +
      `Phase: ${phase}\n` +
      `Time: ${time}\n` +
      `Active: ${active} | Falling: ${falling} | Total: ${active + falling}\n` +
      `Speed: ${speed}x`;
  }
}
