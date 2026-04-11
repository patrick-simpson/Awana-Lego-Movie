import * as Matter from 'matter-js';

// Manages the Matter.js engine, walls, and gravity
export class PhysicsWorld {
  constructor() {
    this.engine = Matter.Engine.create();
    // Disable sleeping to ensure bricks always react to physics
    this.engine.enableSleeping = false;
    this.engine.gravity.y = 1.5;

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

    // Always create the bottom wall
    this.walls.bottom = Matter.Bodies.rectangle(
      width / 2, height + 25, width + 200, 50,
      { isStatic: true, label: 'wall-bottom' }
    );
    Matter.Composite.add(this.engine.world, this.walls.bottom);

    // Create side and top walls (initially not added to world)
    this.walls.left = Matter.Bodies.rectangle(
      -25, height / 2, 50, height + 200,
      { isStatic: true, label: 'wall-left' }
    );
    this.walls.right = Matter.Bodies.rectangle(
      width + 25, height / 2, 50, height + 200,
      { isStatic: true, label: 'wall-right' }
    );
    this.walls.top = Matter.Bodies.rectangle(
      width / 2, -25, width + 200, 50,
      { isStatic: true, label: 'wall-top' }
    );

    // Re-add side walls if they were active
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
    // Ensure delta is a valid number and within reasonable bounds
    const d = (typeof delta === 'number' && !isNaN(delta)) ? delta : 16.6;
    const clamped = Math.max(0, Math.min(d, 33));
    Matter.Engine.update(this.engine, clamped);
  }

  addBody(body) {
    Matter.Composite.add(this.engine.world, body);
  }

  removeBody(body) {
    Matter.Composite.remove(this.engine.world, body);
  }
}
