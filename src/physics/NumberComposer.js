import * as Matter from 'matter-js';
import { getDigitGrid, getCharWidth, computeLayoutWidth, getCharColumnOffset, DIGIT_HEIGHT } from '../digits.js';
import { BRICK_COLORS, GLOW_COLORS, CAT_STATIC, CAT_FALLING, CAT_WALL } from '../constants.js';

// Manages digit brick formations: creates static bricks for the current
// time display and releases them as dynamic bodies when digits change.
export class NumberComposer {
  constructor(physicsWorld) {
    this.physicsWorld = physicsWorld;
    // digitBricks[i] = array of Matter.js bodies for character at position i
    this.digitBricks = [];
    this.fallingBricks = [];
    this.currentTimeStr = '';
    this.brickSize = 20;
    this.originX = 0;
    this.originY = 0;
  }

  // Recalculate brick size and layout origin based on canvas dimensions
  recalculate(canvasWidth, canvasHeight) {
    const sampleStr = '00:00';
    const totalCols = computeLayoutWidth(sampleStr);
    // Bricks fill ~60% of canvas width
    this.brickSize = Math.floor((canvasWidth * 0.55) / totalCols);
    // Clamp to reasonable range
    this.brickSize = Math.max(8, Math.min(this.brickSize, 60));

    const totalWidth = totalCols * this.brickSize;
    const totalHeight = DIGIT_HEIGHT * this.brickSize;
    this.originX = (canvasWidth - totalWidth) / 2;
    this.originY = (canvasHeight - totalHeight) / 2;
  }

  // Set the displayed time. Diffs against previous to minimize work.
  setTime(newTimeStr, phaseConfig) {
    const oldStr = this.currentTimeStr;
    this.currentTimeStr = newTimeStr;

    for (let i = 0; i < newTimeStr.length; i++) {
      if (!oldStr || i >= oldStr.length || newTimeStr[i] !== oldStr[i]) {
        // Release old bricks for this position
        if (this.digitBricks[i]) {
          for (const brick of this.digitBricks[i]) {
            Matter.Body.setStatic(brick, false);
            brick.isSleeping = false; // Force wake up
            
            // "Push forward" effect: 
            // 1. Shift them significantly on the Y axis and slightly on X 
            //    to immediately clear the static number's collision space.
            Matter.Body.translate(brick, { 
              x: (Math.random() - 0.5) * 5, 
              y: this.brickSize * 2.5 // Push down even more
            });

            // 2. Change collision filter so they IGNORE the static number
            //    but still hit each other and the walls.
            brick.collisionFilter = {
              category: CAT_FALLING,
              mask: CAT_FALLING | CAT_WALL
            };

            // 3. Apply a cleaner downward force
            const forceMagnitude = 0.004 * brick.mass;
            Matter.Body.applyForce(brick, brick.position, {
              x: (Math.random() - 0.5) * forceMagnitude,
              y: forceMagnitude * 2 
            });

            this.applyDestructionForce(brick, phaseConfig);
            // Update restitution for current phase
            brick.restitution = phaseConfig.restitution;
            brick.plugin.releaseTime = performance.now();
            this.fallingBricks.push(brick);
          }
        }
        // Create new bricks for this position
        this.digitBricks[i] = this.createCharBricks(newTimeStr[i], newTimeStr, i, phaseConfig);
      }
    }

    // Clean up excess digit slots if new string is shorter
    for (let i = newTimeStr.length; i < this.digitBricks.length; i++) {
      if (this.digitBricks[i]) {
        for (const brick of this.digitBricks[i]) {
          this.physicsWorld.removeBody(brick);
        }
      }
    }
    this.digitBricks.length = newTimeStr.length;
  }

  // Create static bricks forming a character at a given position
  createCharBricks(char, timeStr, charIndex, phaseConfig) {
    const grid = getDigitGrid(char);
    if (!grid) return [];

    const colOffset = getCharColumnOffset(timeStr, charIndex);
    const charWidth = getCharWidth(char);
    const bricks = [];
    const useGlow = phaseConfig.glowIntensity > 0;
    const palette = useGlow ? GLOW_COLORS : BRICK_COLORS;

    // Center narrower characters (like colon) within their space
    const gridWidth = grid[0].length;
    const padLeft = Math.floor((charWidth - gridWidth) / 2);

    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        if (grid[row][col] === 0) continue;

        const x = this.originX + (colOffset + padLeft + col) * this.brickSize + this.brickSize / 2;
        const y = this.originY + row * this.brickSize + this.brickSize / 2;

        const body = Matter.Bodies.rectangle(x, y, this.brickSize * 0.92, this.brickSize * 0.92, {
          restitution: phaseConfig.restitution,
          friction: 0.8,
          density: 0.001,
          label: 'brick',
          collisionFilter: {
            category: CAT_STATIC,
            mask: CAT_STATIC | CAT_FALLING | CAT_WALL
          }
        });
        
        // Cache the correctly computed mass/inertia before making it static
        Matter.Body.setStatic(body, true);

        body.plugin = {
          brickColor: palette[Math.floor(Math.random() * palette.length)],
          glowIntensity: phaseConfig.glowIntensity,
        };

        this.physicsWorld.addBody(body);
        bricks.push(body);
      }
    }

    return bricks;
  }

  // Apply phase-appropriate force when a brick is released
  applyDestructionForce(brick, phaseConfig) {
    switch (phaseConfig.destructionStyle) {
      case 'gentle':
        // Phase 1: straight down
        Matter.Body.setVelocity(brick, {
          x: (Math.random() - 0.5) * 1,
          y: 2 + Math.random() * 2,
        });
        break;

      case 'bouncy':
        // Phase 2: playful scatter
        Matter.Body.setVelocity(brick, {
          x: (Math.random() - 0.5) * 8,
          y: -2 + Math.random() * 4,
        });
        Matter.Body.setAngularVelocity(brick, (Math.random() - 0.5) * 0.2);
        break;

      case 'explosive':
        // Phase 3: violent explosion
        Matter.Body.setVelocity(brick, {
          x: (Math.random() - 0.5) * 25,
          y: -15 + Math.random() * 10,
        });
        Matter.Body.setAngularVelocity(brick, (Math.random() - 0.5) * 0.5);
        break;
    }
  }

  // Get all currently visible bricks (static + falling)
  getAllBricks() {
    const all = [];
    for (const group of this.digitBricks) {
      if (group) {
        for (const b of group) all.push(b);
      }
    }
    for (const b of this.fallingBricks) {
      all.push(b);
    }
    return all;
  }

  // Get only the static digit bricks (for CRT transition snapshot)
  getActiveBricks() {
    const all = [];
    for (const group of this.digitBricks) {
      if (group) {
        for (const b of group) all.push(b);
      }
    }
    return all;
  }

  // Remove all bodies from the world (for cleanup at finale)
  clear() {
    for (const group of this.digitBricks) {
      if (group) {
        for (const b of group) this.physicsWorld.removeBody(b);
      }
    }
    for (const b of this.fallingBricks) {
      this.physicsWorld.removeBody(b);
    }
    this.digitBricks = [];
    this.fallingBricks = [];
    this.currentTimeStr = '';
  }
}
