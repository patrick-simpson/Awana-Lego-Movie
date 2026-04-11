import { lighten, darken } from './colorUtils.js';

// Draws Matter.js bodies as 3D-looking plastic building bricks on a 2D canvas
export class BrickRenderer {
  // Draw a single brick body
  draw(ctx, body, brickSize, glowIntensity = 0, flat = false) {
    const { x, y } = body.position;
    const angle = body.angle;
    const color = body.plugin.brickColor;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const s = brickSize;
    const half = s / 2;
    const bevel = Math.max(2, s * 0.12);

    // Glow effect (phase 3)
    if (glowIntensity > 0) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 20 * glowIntensity;
    }

    if (flat) {
      // CRT transition flat mode: just a colored square
      ctx.fillStyle = color;
      ctx.fillRect(-half, -half, s, s);
      ctx.restore();
      return;
    }

    // Main face
    ctx.fillStyle = color;
    ctx.fillRect(-half, -half, s, s);

    // Top bevel (lighter)
    ctx.fillStyle = lighten(color, 40);
    ctx.beginPath();
    ctx.moveTo(-half, -half);
    ctx.lineTo(half, -half);
    ctx.lineTo(half - bevel, -half + bevel);
    ctx.lineTo(-half + bevel, -half + bevel);
    ctx.closePath();
    ctx.fill();

    // Left bevel (slightly lighter)
    ctx.fillStyle = lighten(color, 20);
    ctx.beginPath();
    ctx.moveTo(-half, -half);
    ctx.lineTo(-half, half);
    ctx.lineTo(-half + bevel, half - bevel);
    ctx.lineTo(-half + bevel, -half + bevel);
    ctx.closePath();
    ctx.fill();

    // Bottom bevel (darker)
    ctx.fillStyle = darken(color, 40);
    ctx.beginPath();
    ctx.moveTo(-half, half);
    ctx.lineTo(half, half);
    ctx.lineTo(half - bevel, half - bevel);
    ctx.lineTo(-half + bevel, half - bevel);
    ctx.closePath();
    ctx.fill();

    // Right bevel (darker)
    ctx.fillStyle = darken(color, 20);
    ctx.beginPath();
    ctx.moveTo(half, -half);
    ctx.lineTo(half, half);
    ctx.lineTo(half - bevel, half - bevel);
    ctx.lineTo(half - bevel, -half + bevel);
    ctx.closePath();
    ctx.fill();

    // Stud (circular bump on top center) - the signature look
    const studRadius = s * 0.18;
    ctx.beginPath();
    ctx.arc(0, -s * 0.05, studRadius, 0, Math.PI * 2);
    ctx.fillStyle = lighten(color, 15);
    ctx.fill();
    ctx.strokeStyle = darken(color, 25);
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.stroke();

    // Stud highlight (small white-ish arc on top-left of stud)
    ctx.beginPath();
    ctx.arc(-studRadius * 0.3, -s * 0.05 - studRadius * 0.3, studRadius * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = lighten(color, 60);
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  // Draw all bricks in a list
  drawAll(ctx, bricks, brickSize, glowIntensity = 0, flat = false) {
    for (let i = 0; i < bricks.length; i++) {
      this.draw(ctx, bricks[i], brickSize, glowIntensity, flat);
    }
  }
}
