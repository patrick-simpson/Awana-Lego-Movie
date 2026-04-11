import {
  CRT_FLATTEN_END, CRT_SMEAR_END, CRT_LINE_END,
  CRT_EXPAND_END, CRT_REVEAL_END,
} from '../constants.js';

function easeInCubic(t) { return t * t * t; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutQuad(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// Manages the CRT television turn-on transition at 00:00.
// Sequence: flatten bricks → horizontal smear → white line → vertical expand → reveal video
export class CRTTransition {
  constructor(canvas, ctx, videoEl, audioEngine) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.videoEl = videoEl;
    this.audio = audioEngine;
    this.bricks = [];
    this.startTime = null;
    this.running = false;
    this.done = false;
    this.whineStarted = false;
    this.clackPlayed = false;
    this.brickSize = 20;
  }

  // Snapshot all visible bricks and begin the transition
  begin(allBricks, brickSize) {
    this.brickSize = brickSize;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const centerY = h / 2;

    this.bricks = allBricks
      .filter(b => {
        const p = b.position;
        return p.y > -100 && p.y < h + 100 && p.x > -100 && p.x < w + 100;
      })
      .map(b => ({
        x: b.position.x,
        y: b.position.y,
        origX: b.position.x,
        origY: b.position.y,
        color: b.plugin.brickColor,
        angle: b.angle,
        size: brickSize,
        width: brickSize,  // Will stretch horizontally during smear
        height: brickSize,
        targetY: centerY,
      }));

    this.startTime = performance.now();
    this.running = true;
    this.done = false;
    this.whineStarted = false;
    this.clackPlayed = false;
  }

  update(now) {
    if (!this.running) return;

    const elapsed = (now - this.startTime) / 1000;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Black background throughout
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    if (elapsed < CRT_FLATTEN_END) {
      // === FLATTEN: 3D bricks become flat colored squares ===
      const t = elapsed / CRT_FLATTEN_END;
      this.renderFlatten(ctx, t);
    } else if (elapsed < CRT_SMEAR_END) {
      // === SMEAR: Squares stretch horizontally and converge to center ===
      if (!this.whineStarted) {
        this.audio.playTVWhine(CRT_EXPAND_END - elapsed);
        this.whineStarted = true;
      }
      const t = (elapsed - CRT_FLATTEN_END) / (CRT_SMEAR_END - CRT_FLATTEN_END);
      this.renderSmear(ctx, t, w, h);
    } else if (elapsed < CRT_LINE_END) {
      // === WHITE LINE: Single bright horizontal scanline ===
      this.renderWhiteLine(ctx, w, h);
    } else if (elapsed < CRT_EXPAND_END) {
      // === EXPAND: Line grows vertically like CRT turning on ===
      if (!this.clackPlayed) {
        this.audio.playClack();
        this.clackPlayed = true;
      }
      const t = (elapsed - CRT_LINE_END) / (CRT_EXPAND_END - CRT_LINE_END);
      this.renderExpand(ctx, t, w, h);
    } else if (elapsed < CRT_REVEAL_END) {
      // === REVEAL: White fills screen, fading to video ===
      const t = (elapsed - CRT_EXPAND_END) / (CRT_REVEAL_END - CRT_EXPAND_END);
      this.renderReveal(ctx, t, w, h);
    } else {
      // Transition complete — show video
      this.running = false;
      this.done = true;
      this.showVideo();
    }
  }

  renderFlatten(ctx, t) {
    // Interpolate from 3D look (angle, bevels) to flat squares
    // As t goes 0→1, angle reduces to 0, bevel shrinks, glow fades
    for (const brick of this.bricks) {
      ctx.save();
      ctx.translate(brick.x, brick.y);
      // Gradually remove rotation
      ctx.rotate(brick.angle * (1 - easeInOutQuad(t)));

      const s = brick.size;
      const half = s / 2;

      // Glow fades out as we flatten
      const glow = 1 - t;
      if (glow > 0) {
        ctx.shadowColor = brick.color;
        ctx.shadowBlur = 15 * glow;
      }

      // Bevel shrinks to 0
      const bevel = Math.max(0, s * 0.12 * (1 - t));

      ctx.fillStyle = brick.color;
      ctx.fillRect(-half, -half, s, s);

      if (bevel > 0.5) {
        // Simplified fading bevel
        ctx.fillStyle = `rgba(255,255,255,${0.2 * (1 - t)})`;
        ctx.fillRect(-half, -half, s, bevel);
        ctx.fillStyle = `rgba(0,0,0,${0.2 * (1 - t)})`;
        ctx.fillRect(-half, half - bevel, s, bevel);
      }

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  }

  renderSmear(ctx, t, w, h) {
    const centerY = h / 2;
    const easedT = easeInCubic(t);

    for (const brick of this.bricks) {
      // Move Y toward center
      const y = brick.origY + (centerY - brick.origY) * easedT;
      // Stretch width horizontally
      const stretchW = brick.size + (w * 1.5 - brick.size) * easedT;
      // Shrink height
      const stretchH = brick.size * (1 - easedT * 0.85);
      // Center X stays put, but width expands from center
      const x = brick.origX;

      // Fade toward white as t increases
      const whiteness = easedT;
      const r = parseInt(brick.color.slice(1, 3), 16);
      const g = parseInt(brick.color.slice(3, 5), 16);
      const b = parseInt(brick.color.slice(5, 7), 16);
      const fr = Math.round(r + (255 - r) * whiteness);
      const fg = Math.round(g + (255 - g) * whiteness);
      const fb = Math.round(b + (255 - b) * whiteness);

      ctx.fillStyle = `rgb(${fr},${fg},${fb})`;
      ctx.fillRect(x - stretchW / 2, y - stretchH / 2, stretchW, stretchH);
    }
  }

  renderWhiteLine(ctx, w, h) {
    const centerY = h / 2;
    // Bright white scanline with glow
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, centerY - 1.5, w, 3);

    // Secondary glow layers
    ctx.globalAlpha = 0.4;
    ctx.fillRect(0, centerY - 4, w, 8);
    ctx.globalAlpha = 0.15;
    ctx.fillRect(0, centerY - 10, w, 20);
    ctx.globalAlpha = 1.0;
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }

  renderExpand(ctx, t, w, h) {
    const centerY = h / 2;
    const easedT = easeOutCubic(t);

    // Line expands from center outward
    const lineHeight = 3 + (h - 3) * easedT;
    const top = centerY - lineHeight / 2;

    // Bright white rectangle expanding
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 20 * (1 - t);
    ctx.fillRect(0, top, w, lineHeight);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // Add subtle scanline effect as it expands
    if (lineHeight > 20) {
      ctx.globalAlpha = 0.03;
      for (let scanY = top; scanY < top + lineHeight; scanY += 4) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, scanY, w, 1);
      }
      ctx.globalAlpha = 1.0;
    }
  }

  renderReveal(ctx, t, w, h) {
    // White screen fading slightly — video appears underneath
    ctx.fillStyle = `rgba(255,255,255,${1 - easeInCubic(t)})`;
    ctx.fillRect(0, 0, w, h);
  }

  showVideo() {
    // Hide the canvas, reveal the video element, start playback
    this.canvas.style.display = 'none';
    this.videoEl.style.display = 'block';
    this.videoEl.play().catch(e => {
      console.warn('Video autoplay failed:', e);
    });
  }
}
