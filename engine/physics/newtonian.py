"""
ECHOSEED Newtonian Physics System
Classical mechanics simulation for entity movement and collision.
"""

import math
from dataclasses import dataclass
from typing import List, Tuple, Optional
from .constants import SIM_GRAVITY, SIM_FRICTION, WORLD_WIDTH, WORLD_HEIGHT


@dataclass
class Vector2:
    """2D Vector for physics calculations."""
    x: float = 0.0
    y: float = 0.0
    
    def __add__(self, other: 'Vector2') -> 'Vector2':
        return Vector2(self.x + other.x, self.y + other.y)
    
    def __sub__(self, other: 'Vector2') -> 'Vector2':
        return Vector2(self.x - other.x, self.y - other.y)
    
    def __mul__(self, scalar: float) -> 'Vector2':
        return Vector2(self.x * scalar, self.y * scalar)
    
    def magnitude(self) -> float:
        return math.sqrt(self.x ** 2 + self.y ** 2)
    
    def normalize(self) -> 'Vector2':
        mag = self.magnitude()
        if mag == 0:
            return Vector2(0, 0)
        return Vector2(self.x / mag, self.y / mag)
    
    def dot(self, other: 'Vector2') -> float:
        return self.x * other.x + self.y * other.y
    
    def distance_to(self, other: 'Vector2') -> float:
        return (self - other).magnitude()


@dataclass
class PhysicsState:
    """Physics state for an entity."""
    position: Vector2
    velocity: Vector2
    acceleration: Vector2
    mass: float
    radius: float
    
    def __init__(self, x: float = 0, y: float = 0, mass: float = 1.0, radius: float = 5.0):
        self.position = Vector2(x, y)
        self.velocity = Vector2(0, 0)
        self.acceleration = Vector2(0, 0)
        self.mass = max(0.01, mass)
        self.radius = max(1.0, radius)


class NewtonianPhysics:
    """
    Newtonian physics engine for ECHOSEED.
    Handles forces, motion, and collisions.
    """
    
    def __init__(self, gravity: float = SIM_GRAVITY, friction: float = SIM_FRICTION):
        self.gravity = gravity
        self.friction = friction
    
    def apply_force(self, state: PhysicsState, force: Vector2) -> None:
        """Apply a force to an entity (F = ma, so a = F/m)."""
        acceleration = force * (1.0 / state.mass)
        state.acceleration = state.acceleration + acceleration
    
    def apply_gravity(self, state: PhysicsState) -> None:
        """Apply gravitational force."""
        gravity_force = Vector2(0, self.gravity * state.mass)
        self.apply_force(state, gravity_force)
    
    def apply_friction(self, state: PhysicsState) -> None:
        """Apply friction to slow down velocity."""
        state.velocity = state.velocity * self.friction
    
    def update(self, state: PhysicsState, dt: float = 1.0) -> None:
        """
        Update physics state using Symplectic Euler integration.
        More stable than standard Euler for oscillatory motion.
        """
        # Update velocity first (v = v + a * dt)
        state.velocity = state.velocity + state.acceleration * dt
        
        # Then update position (x = x + v * dt)
        state.position = state.position + state.velocity * dt
        
        # Reset acceleration for next frame
        state.acceleration = Vector2(0, 0)
        
        # Apply boundary constraints
        self._apply_boundaries(state)
    
    def _apply_boundaries(self, state: PhysicsState) -> None:
        """Keep entities within world boundaries with bounce."""
        # Left/Right boundaries
        if state.position.x < state.radius:
            state.position.x = state.radius
            state.velocity.x *= -0.8
        elif state.position.x > WORLD_WIDTH - state.radius:
            state.position.x = WORLD_WIDTH - state.radius
            state.velocity.x *= -0.8
        
        # Top/Bottom boundaries
        if state.position.y < state.radius:
            state.position.y = state.radius
            state.velocity.y *= -0.8
        elif state.position.y > WORLD_HEIGHT - state.radius:
            state.position.y = WORLD_HEIGHT - state.radius
            state.velocity.y *= -0.8
    
    def check_collision(self, state1: PhysicsState, state2: PhysicsState) -> bool:
        """Check if two entities are colliding."""
        distance = state1.position.distance_to(state2.position)
        min_distance = state1.radius + state2.radius
        return distance < min_distance
    
    def resolve_collision(self, state1: PhysicsState, state2: PhysicsState) -> None:
        """
        Resolve elastic collision between two entities.
        Uses conservation of momentum and energy.
        """
        if not self.check_collision(state1, state2):
            return
        
        # Calculate collision normal
        delta = state2.position - state1.position
        distance = delta.magnitude()
        if distance == 0:
            return
        
        normal = delta.normalize()
        
        # Calculate relative velocity
        relative_velocity = state1.velocity - state2.velocity
        velocity_along_normal = relative_velocity.dot(normal)
        
        # Don't resolve if velocities are separating
        if velocity_along_normal > 0:
            return
        
        # Calculate restitution (bounciness)
        restitution = 0.8
        
        # Calculate impulse scalar
        total_mass = state1.mass + state2.mass
        impulse_scalar = -(1 + restitution) * velocity_along_normal / total_mass
        
        # Apply impulse
        impulse = normal * impulse_scalar
        state1.velocity = state1.velocity + impulse * state2.mass
        state2.velocity = state2.velocity - impulse * state1.mass
        
        # Separate overlapping entities
        overlap = (state1.radius + state2.radius) - distance
        if overlap > 0:
            separation = normal * (overlap / 2)
            state1.position = state1.position - separation
            state2.position = state2.position + separation
    
    def resolve_all_collisions(self, states: List[PhysicsState]) -> None:
        """Resolve collisions between all entity pairs."""
        n = len(states)
        for i in range(n):
            for j in range(i + 1, n):
                self.resolve_collision(states[i], states[j])


# Convenience functions
def create_physics_state(x: float, y: float, mass: float = 1.0, radius: float = 5.0) -> PhysicsState:
    """Create a new physics state."""
    return PhysicsState(x, y, mass, radius)


def calculate_kinetic_energy(state: PhysicsState) -> float:
    """Calculate kinetic energy: KE = 0.5 * m * v²"""
    velocity_squared = state.velocity.magnitude() ** 2
    return 0.5 * state.mass * velocity_squared


def calculate_momentum(state: PhysicsState) -> Vector2:
    """Calculate momentum: p = m * v"""
    return state.velocity * state.mass
