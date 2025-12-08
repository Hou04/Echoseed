
import { Entity, EntityType, WorldConfig, Vector2 } from '../../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../constants';

export class PhysicsSystem {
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

    // Symplectic Euler Integration
    // v = v + a * dt
    entity.physics.velocity.x += entity.physics.acceleration.x;
    entity.physics.velocity.y += entity.physics.acceleration.y;

    // x = x + v * dt
    entity.physics.position.x += entity.physics.velocity.x;
    entity.physics.position.y += entity.physics.velocity.y;

    // Reset acceleration
    entity.physics.acceleration = { x: 0, y: 0 };

    // Boundary Constraints (Bounce)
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

  static resolveCollisions(entities: Entity[]): void {
    // Separate static obstacles for performance
    const obstacles = entities.filter(e => e.type === EntityType.OBSTACLE);
    const dynamic = entities.filter(e => e.type !== EntityType.OBSTACLE);

    for (const agent of dynamic) {
      for (const wall of obstacles) {
        const dx = agent.physics.position.x - wall.physics.position.x;
        const dy = agent.physics.position.y - wall.physics.position.y;
        const distSq = dx * dx + dy * dy;
        const minDist = agent.physics.radius + wall.physics.radius;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist === 0) continue; // Avoid div by zero

          // Collision Normal
          const nx = dx / dist;
          const ny = dy / dist;

          // Push agent out
          const overlap = minDist - dist;
          agent.physics.position.x += nx * overlap;
          agent.physics.position.y += ny * overlap;

          // Reflect Velocity (Elastic)
          const dot = agent.physics.velocity.x * nx + agent.physics.velocity.y * ny;
          
          // Apply bounce only if moving towards wall
          if (dot < 0) {
            agent.physics.velocity.x -= 2 * dot * nx;
            agent.physics.velocity.y -= 2 * dot * ny;
            // Energy loss on collision
            agent.physics.velocity.x *= 0.9;
            agent.physics.velocity.y *= 0.9;
          }
        }
      }
    }
  }
}
