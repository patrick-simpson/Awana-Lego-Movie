import * as Matter from 'matter-js';
import { CAT_WALL } from '../constants.js';

// Manages the Matter.js engine, walls, and gravity
export class PhysicsWorld {
  constructor() {
    this.engine = Matter.Engine.create();
    this.engine.enableSleeping = false;
    this.engine.gravity.y = 1.5;
    
    // Performance optimizations for high body counts
    this.engine.positionIterations = 6;
    this.engine.velocityIterations = 6;
    this.engine.constraintIterations = 2;

    this.walls = {};
    this.sideWallsActive = false;
    this.width = 0;
    this.height = 0;
  }

  resize(width, height) {
    // Remove old walls
    this.removeAllWalls();

    this.width = width;
    this.height = height;

    const wallOptions = { 
      isStatic: true, 
      collisionFilter: { 
        category: CAT_WALL,
        mask: 0xFFFFFFFF // Collide with everything
      } 
    };

    // Create the bottom wall slightly ABOVE the actual bottom edge
    // so the bricks land and are clearly visible.
    this.walls.bottom = Matter.Bodies.rectangle(
      width / 2, height + 30, width * 2, 100,
      { ...wallOptions, label: 'wall-bottom' }
    );
    Matter.Composite.add(this.engine.world, this.walls.bottom);

    // Create side and top walls (initially not added to world)
    this.walls.left = Matter.Bodies.rectangle(
      -50, height / 2, 100, height * 2,
      { ...wallOptions, label: 'wall-left' }
    );
    this.walls.right = Matter.Bodies.rectangle(
      width + 50, height / 2, 100, height * 2,
      { ...wallOptions, label: 'wall-right' }
    );
    this.walls.top = Matter.Bodies.rectangle(
      width / 2, -50, width * 2, 100,
      { ...wallOptions, label: 'wall-top' }
    );

    if (this.sideWallsActive) {
      this.addSideWalls();
    }
  }

  removeAllWalls() {
    for (const key of Object.keys(this.walls)) {
      Matter.Composite.remove(this.engine.world, this.walls[key]);
    }
    this.walls = {};
    this.sideWallsActive = false;
  }

  addSideWalls() {
    if (this.sideWallsActive) return;
    this.sideWallsActive = true;
    if (this.walls.left) Matter.Composite.add(this.engine.world, this.walls.left);
    if (this.walls.right) Matter.Composite.add(this.engine.world, this.walls.right);
    if (this.walls.top) Matter.Composite.add(this.engine.world, this.walls.top);
  }

  removeSideWalls() {
    if (!this.sideWallsActive) return;
    this.sideWallsActive = false;
    if (this.walls.left) Matter.Composite.remove(this.engine.world, this.walls.left);
    if (this.walls.right) Matter.Composite.remove(this.engine.world, this.walls.right);
    if (this.walls.top) Matter.Composite.remove(this.engine.world, this.walls.top);
  }

  setGravity(x, y) {
    this.engine.gravity.x = x;
    this.engine.gravity.y = y;
  }

  update(delta) {
    // Robust physics update using the provided delta
    // Standard delta is ~16.6ms at 60fps
    const step = delta > 0 && delta < 100 ? delta : 16.666;
    Matter.Engine.update(this.engine, step);
  }

  addBody(body) {
    Matter.Composite.add(this.engine.world, body);
  }

  removeBody(body) {
    Matter.Composite.remove(this.engine.world, body);
  }
}
