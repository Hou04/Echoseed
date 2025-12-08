
import { Entity, EntityType, WorldConfig, Vector2 } from '../../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../constants';
import { SpatialHashGrid } from './SpatialPartitioning';

export class PhysicsSystem {
  // Reusable spatial hash grid for each frame
  private static spatialGrid: SpatialHashGrid | null = null;

  static applyForces(entity: Entity, config: WorldConfig): void {
    if (entity.type === EntityType.OBSTACLE) return; // Static

    // 1. Gravity (Downwards)
    // F = m * g
    const gravityForce: Vector2 = { x: 0, y: config.gravity * entity.physics.mass };

    entity.physics.acceleration.x += gravityForce.x / entity.physics.mass;
    entity.physics.acceleration.y += gravityForce.y / entity.physics.mass;

    // 2. Friction / Drag (Opposing velocity)
    // F_d = -c * v
    entity.physics.velocity.x *= config.friction;
    entity.physics.velocity.y *= config.friction;
  }

  static update(entity: Entity, dt: number): void {
    if (entity.type === EntityType.OBSTACLE) return; // Static objects don't move

    // Symplectic Euler Integration (more stable than standard Euler)
    // v = v + a * dt
    entity.physics.velocity.x += entity.physics.acceleration.x;
    entity.physics.velocity.y += entity.physics.acceleration.y;

    // x = x + v * dt
    entity.physics.position.x += entity.physics.velocity.x;
    entity.physics.position.y += entity.physics.velocity.y;

    // Reset acceleration for next frame
    entity.physics.acceleration = { x: 0, y: 0 };

    // Boundary Constraints (Bounce with energy loss)
    if (entity.physics.position.x < 0) {
      entity.physics.position.x = 0;
      entity.physics.velocity.x *= -0.8;
    } else if (entity.physics.position.x > CANVAS_WIDTH) {
      entity.physics.position.x = CANVAS_WIDTH;
      entity.physics.velocity.x *= -0.8;
    }

    if (entity.physics.position.y < 0) {
      entity.physics.position.y = 0;
      entity.physics.velocity.y *= -0.8;
    } else if (entity.physics.position.y > CANVAS_HEIGHT) {
      entity.physics.position.y = CANVAS_HEIGHT;
      entity.physics.velocity.y *= -0.8;
    }
  }

  /**
   * Optimized collision resolution using spatial hash grid
   * Time complexity: O(n) average case vs O(n²) naive approach
   * Supports 1000+ entities efficiently
   */
  static resolveCollisions(entities: Entity[]): void {
    // Initialize or reuse spatial grid
    if (!this.spatialGrid) {
      this.spatialGrid = new SpatialHashGrid(CANVAS_WIDTH, CANVAS_HEIGHT, 50);
    }

    // Separate static obstacles for optimization
    const obstacles = entities.filter(e => e.type === EntityType.OBSTACLE);
    const dynamic = entities.filter(e => e.type !== EntityType.OBSTACLE);

    // Insert dynamic entities into spatial grid
    this.spatialGrid.insertAll(dynamic);

    // Resolve dynamic vs obstacle collisions
    for (const agent of dynamic) {
      // Collision with obstacles (still O(n*o) but obstacles are typically few)
      for (const wall of obstacles) {
        this.resolveCollision(agent, wall, true);
      }

      // Collision with nearby agents (O(1) average per entity)
      const nearby = this.spatialGrid.getNearby(agent);
      for (const other of nearby) {
        if (agent.id < other.id) { // Prevent checking same pair twice
          this.resolveCollision(agent, other, false);
        }
      }
    }
  }

  /**
   * Resolve collision between two entities
   */
  private static resolveCollision(agent: Entity, other: Entity, isWall: boolean): void {
    const dx = agent.physics.position.x - other.physics.position.x;
    const dy = agent.physics.position.y - other.physics.position.y;
    const distSq = dx * dx + dy * dy;
    const minDist = agent.physics.radius + other.physics.radius;

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist === 0) return; // Avoid div by zero

      // Collision Normal
      const nx = dx / dist;
      const ny = dy / dist;

      // Push agent out of collision
      const overlap = minDist - dist;

      if (isWall) {
        // Wall is static, only move agent
        agent.physics.position.x += nx * overlap;
        agent.physics.position.y += ny * overlap;
      } else {
        // Both move (equal mass assumption)
        const halfOverlap = overlap * 0.5;
        agent.physics.position.x += nx * halfOverlap;
        agent.physics.position.y += ny * halfOverlap;
        other.physics.position.x -= nx * halfOverlap;
        other.physics.position.y -= ny * halfOverlap;
      }

      // Reflect Velocity (Elastic collision)
      const dot = agent.physics.velocity.x * nx + agent.physics.velocity.y * ny;

      // Apply bounce only if moving towards collision
      if (dot < 0) {
        if (isWall) {
          agent.physics.velocity.x -= 2 * dot * nx;
          agent.physics.velocity.y -= 2 * dot * ny;
        } else {
          // Exchange velocities along collision normal (elastic)
          const otherDot = other.physics.velocity.x * nx + other.physics.velocity.y * ny;
          agent.physics.velocity.x += (otherDot - dot) * nx;
          agent.physics.velocity.y += (otherDot - dot) * ny;
          other.physics.velocity.x += (dot - otherDot) * nx;
          other.physics.velocity.y += (dot - otherDot) * ny;
        }

        // Energy loss on collision
        agent.physics.velocity.x *= 0.95;
        agent.physics.velocity.y *= 0.95;
      }
    }
  }

  /**
   * Query entities near a point (for sensing, feeding, etc.)
   * Uses spatial partitioning for efficiency
   */
  static queryNearby(entities: Entity[], center: Vector2, radius: number): Entity[] {
    if (!this.spatialGrid) {
      this.spatialGrid = new SpatialHashGrid(CANVAS_WIDTH, CANVAS_HEIGHT, 50);
      this.spatialGrid.insertAll(entities);
    }
    return this.spatialGrid.queryRadius(center, radius);
  }

  /**
   * Get performance stats
   */
  static getPerformanceStats(entityCount: number): { method: string; complexity: string } {
    return {
      method: 'SpatialHashGrid',
      complexity: `O(n) - ${entityCount} entities processed efficiently`
    };
  }
}
