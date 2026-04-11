import { MAX_FALLING_BRICKS, GC_INTERVAL_MS, GC_MARGIN_PX, SLEEP_REMOVAL_AGE_MS } from '../constants.js';

// Removes off-screen and excess physics bodies to prevent memory/CPU issues
// during the 30-minute countdown.
export class GarbageCollector {
  constructor(physicsWorld) {
    this.physicsWorld = physicsWorld;
    this.lastCheck = 0;
  }

  update(now, fallingBricks, canvasWidth, canvasHeight) {
    if (now - this.lastCheck < GC_INTERVAL_MS) return;
    this.lastCheck = now;

    // Layer 1: Remove bricks that have left the visible area or have settled too long
    for (let i = fallingBricks.length - 1; i >= 0; i--) {
      const brick = fallingBricks[i];
      const pos = brick.position;
      const offScreen = (
        pos.y > canvasHeight + GC_MARGIN_PX ||
        pos.y < -GC_MARGIN_PX * 2 ||
        pos.x < -GC_MARGIN_PX ||
        pos.x > canvasWidth + GC_MARGIN_PX
      );
      
      const settled = brick.plugin.releaseTime !== undefined &&
        (now - brick.plugin.releaseTime) > SLEEP_REMOVAL_AGE_MS &&
        brick.speed < 1.0;

      if (offScreen || settled) {
        this.physicsWorld.removeBody(brick);
        fallingBricks.splice(i, 1);
      }
    }

    // Layer 2: Hard cap on falling bricks — remove oldest first
    if (fallingBricks.length > MAX_FALLING_BRICKS) {
      const excess = fallingBricks.length - MAX_FALLING_BRICKS;
      const removed = fallingBricks.splice(0, excess);
      for (const brick of removed) {
        this.physicsWorld.removeBody(brick);
      }
    }
  }
}
