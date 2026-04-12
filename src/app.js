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
    this.fitBtn = document.getElementById('fit-btn');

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

    // Lightweight Master Builder Particle System
    this.particles = [];
    this.maxParticles = 40;

    // Frame tracking
    this.lastFrame = null;
    this.frameCount = 0;
    this.fpsTime = 0;
    this.fps = 0;
    this.started = false;

    // Player controls timeout
    this.controlsTimeout = null;

    // Bind methods
    this.loop = this.loop.bind(this);
    this.resize = this.resize.bind(this);

    // Initial resize
    this.resize();
    window.addEventListener('resize', this.resize);

    // Show debug overlay if enabled
    if (this.debug && this.debugOverlay) {
      this.debugOverlay.style.display = 'block';
    }

    // Handle mouse movement for player controls
    window.addEventListener('mousemove', () => this.handleMouseMove());
  }

  toggleFit() {
    if (this.videoEl) {
      this.videoEl.classList.toggle('fit-cover');
    }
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
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.physics.resize(this.canvas.width, this.canvas.height);
    this.composer.recalculate(this.canvas.width, this.canvas.height);

    // If already running, re-render current time to reposition bricks
    if (this.started && this.phaseManager.phase !== PHASES.FINALE && this.phaseManager.phase !== PHASES.PLAYING) {
      const config = this.phaseManager.getPhaseConfig();
      this.composer.clear();
      this.composer.setTime(this.phaseManager.getTimeString(), config);
    }
  }

  start() {
    if (this.started) return;
    
    // Safety check for critical elements
    if (!this.canvas || !this.ctx || !this.startScreen) {
      console.error('App: Missing critical DOM elements');
      return;
    }

    this.started = true;

    // Hide start screen
    this.startScreen.style.display = 'none';

    // Request fullscreen
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(e => console.warn('Fullscreen denied', e));
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch (e) { /* non-critical */ }

    // Unlock audio
    this.audio.unlock();

    // Start the countdown
    this.phaseManager.start(this.speedMultiplier);

    // Set initial time display
    const config = this.phaseManager.getPhaseConfig();
    const timeStr = this.phaseManager.getTimeString();
    this.composer.setTime(timeStr, config);

    // Apply initial physics config
    this.physics.setGravity(config.gravity.x, config.gravity.y);

    // Start the render loop
    requestAnimationFrame(this.loop);
  }

  loop(now) {
    if (this.phaseManager.phase === PHASES.PLAYING) return;

    if (this.lastFrame === null) {
      this.lastFrame = now;
      this.fpsTime = now;
      requestAnimationFrame(this.loop);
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
        const allBricks = this.composer.getAllBricks();
        this.crt.begin(allBricks, this.composer.brickSize);
        this.composer.clear();
      }

      if (this.crt.running) {
        this.crt.update(now);
      }

      if (this.crt.done) {
        this.phaseManager.phase = PHASES.PLAYING;
        if (this.fitBtn) this.fitBtn.style.display = 'block';
        return;
      }

      requestAnimationFrame(this.loop);
      return;
    }

    // === COUNTDOWN MODE ===
    this.physics.update(delta);

    const { ticked, phaseChanged, minuteChanged } = this.phaseManager.update(now);

    if (phaseChanged && this.phaseManager.phase !== PHASES.FINALE) {
      const config = this.phaseManager.getPhaseConfig();
      this.physics.setGravity(config.gravity.x, config.gravity.y);
      if (config.wallsActive) this.physics.addSideWalls();
      else this.physics.removeSideWalls();
    }

    if (this.phaseManager.phase === PHASES.FINALE) {
      requestAnimationFrame(this.loop);
      return;
    }

    if (ticked) {
      const config = this.phaseManager.getPhaseConfig();
      const timeStr = this.phaseManager.getTimeString();
      this.composer.setTime(timeStr, config);

      if (config.soundOnTick === 'second') {
        if (this.phaseManager.remainingSeconds <= 10) {
          this.audio.playSnap();
        }
        if (this.phaseManager.phase === PHASES.PHASE_3) {
          this.emitSparks();
        }
      } else if (config.soundOnTick === 'minute' && minuteChanged) {
        this.audio.playClick();
      }
    }

    this.gc.update(now, this.composer.fallingBricks, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    this.render(now);
    if (this.debug) this.updateDebug();

    requestAnimationFrame(this.loop);
  }

  render(now) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const config = this.phaseManager.getPhaseConfig();

    ctx.fillStyle = this.phaseManager.getBackgroundColor();
    ctx.fillRect(0, 0, w, h);

    const activeBricks = this.composer.getActiveBricks();
    this.renderer.drawAll(ctx, activeBricks, this.composer.brickSize, config.glowIntensity);
    this.renderer.drawAll(ctx, this.composer.fallingBricks, this.composer.brickSize, config.glowIntensity);

    this.drawParticles(ctx);
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  emitSparks() {
    const colors = ['#00FFFF', '#FFD700', '#FFFFFF'];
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
