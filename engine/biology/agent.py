"""
ECHOSEED Agent System
Digital organisms with sensors, behavior, and decision-making.
"""

import math
import random
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
from enum import Enum

from .genome import Genome, Brain
from ..physics.newtonian import Vector2, PhysicsState


class AgentAction(Enum):
    """Possible agent actions."""
    IDLE = "idle"
    MOVE = "move"
    EAT = "eat"
    ATTACK = "attack"
    FLEE = "flee"
    REPRODUCE = "reproduce"
    EXPLORE = "explore"


@dataclass
class SensorData:
    """Sensory input for agent decision-making."""
    nearest_food_dir: Vector2 = field(default_factory=lambda: Vector2(0, 0))
    nearest_food_dist: float = float('inf')
    nearest_threat_dir: Vector2 = field(default_factory=lambda: Vector2(0, 0))
    nearest_threat_dist: float = float('inf')
    nearest_mate_dir: Vector2 = field(default_factory=lambda: Vector2(0, 0))
    nearest_mate_dist: float = float('inf')
    energy_level: float = 0.5
    local_density: float = 0.0
    local_temperature: float = 20.0


@dataclass
class Agent:
    """
    A digital organism in the ECHOSEED simulation.
    Combines genome, physics, and behavior.
    """
    id: str
    physics: PhysicsState
    genome: Genome
    energy: float = 100.0
    age: int = 0
    fitness: float = 0.0
    offspring_count: int = 0
    kill_count: int = 0
    is_alive: bool = True
    current_action: AgentAction = AgentAction.IDLE
    parent_id: Optional[str] = None
    
    def __post_init__(self):
        if not self.id:
            self.id = f"agent_{random.randint(0, 999999):06d}"
    
    def update_sensors(
        self, 
        all_agents: List['Agent'],
        resources: List[Tuple[float, float, float]],  # x, y, value
        temperature: float = 20.0
    ) -> SensorData:
        """Gather sensory information from environment."""
        data = SensorData()
        data.local_temperature = temperature
        data.energy_level = min(1.0, self.energy / 200)
        
        my_pos = self.physics.position
        sense_range = self.genome.sense_radius
        
        # Find nearest food
        if self.genome.diet < 0.5:
            # Herbivore - look for resources
            for rx, ry, value in resources:
                dist = math.sqrt((rx - my_pos.x)**2 + (ry - my_pos.y)**2)
                if dist < sense_range and dist < data.nearest_food_dist:
                    data.nearest_food_dist = dist
                    if dist > 0:
                        data.nearest_food_dir = Vector2(
                            (rx - my_pos.x) / dist,
                            (ry - my_pos.y) / dist
                        )
        else:
            # Carnivore - look for prey
            for other in all_agents:
                if other.id == self.id or not other.is_alive:
                    continue
                if other.genome.diet < self.genome.diet:  # Prey check
                    dist = my_pos.distance_to(other.physics.position)
                    if dist < sense_range and dist < data.nearest_food_dist:
                        data.nearest_food_dist = dist
                        if dist > 0:
                            delta = other.physics.position - my_pos
                            data.nearest_food_dir = delta.normalize()
        
        # Find threats
        for other in all_agents:
            if other.id == self.id or not other.is_alive:
                continue
            # Predator check
            if other.genome.diet > self.genome.diet + 0.2:
                dist = my_pos.distance_to(other.physics.position)
                if dist < sense_range and dist < data.nearest_threat_dist:
                    data.nearest_threat_dist = dist
                    if dist > 0:
                        delta = other.physics.position - my_pos
                        data.nearest_threat_dir = delta.normalize()
        
        # Find potential mates
        if self.energy > 150:
            for other in all_agents:
                if other.id == self.id or not other.is_alive:
                    continue
                if self.genome.is_same_species(other.genome) and other.energy > 100:
                    dist = my_pos.distance_to(other.physics.position)
                    if dist < sense_range and dist < data.nearest_mate_dist:
                        data.nearest_mate_dist = dist
                        if dist > 0:
                            delta = other.physics.position - my_pos
                            data.nearest_mate_dir = delta.normalize()
        
        # Calculate local density
        nearby = sum(
            1 for a in all_agents 
            if a.id != self.id and a.is_alive and
            my_pos.distance_to(a.physics.position) < sense_range
        )
        data.local_density = nearby / max(1, len(all_agents)) * 10
        
        return data
    
    def think(self, sensor_data: SensorData) -> Tuple[float, float]:
        """
        Neural network decision-making.
        Returns (thrust, turn) normalized to [-1, 1].
        """
        weights = self.genome.brain.weights
        
        # Inputs (8 values)
        inputs = [
            sensor_data.nearest_food_dir.x,
            sensor_data.nearest_food_dir.y,
            1.0 if sensor_data.nearest_food_dist < 50 else 0.0,
            sensor_data.nearest_threat_dir.x,
            sensor_data.nearest_threat_dir.y,
            sensor_data.energy_level,
            sensor_data.local_density,
            math.sin(self.age * 0.01)  # Time-based input
        ]
        
        # Simple feedforward network
        thrust = 0.0
        turn = 0.0
        
        for i in range(4):
            thrust += inputs[i] * weights[i]
        for i in range(4, 8):
            turn += inputs[i - 4 if i < 8 else 0] * weights[i]
        
        # Activation (tanh)
        thrust = math.tanh(thrust)
        turn = math.tanh(turn)
        
        return thrust, turn
    
    def decide_action(self, sensor_data: SensorData) -> AgentAction:
        """Decide what action to take based on sensor data."""
        # Priority: Flee > Eat > Reproduce > Explore
        
        # Flee from threats
        if sensor_data.nearest_threat_dist < 30:
            return AgentAction.FLEE
        
        # Low energy - prioritize eating
        if self.energy < 50:
            if sensor_data.nearest_food_dist < 100:
                return AgentAction.EAT
        
        # Hunt if carnivore and hungry
        if self.genome.diet > 0.6 and self.energy < 100:
            if sensor_data.nearest_food_dist < 50:
                return AgentAction.ATTACK
        
        # Reproduce if able
        if self.energy > 180 and sensor_data.nearest_mate_dist < 30:
            return AgentAction.REPRODUCE
        
        # Move towards food
        if sensor_data.nearest_food_dist < self.genome.sense_radius:
            return AgentAction.MOVE
        
        return AgentAction.EXPLORE
    
    def apply_behavior(
        self, 
        sensor_data: SensorData,
        action: AgentAction
    ) -> None:
        """Apply behavior based on action and neural network output."""
        thrust, turn = self.think(sensor_data)
        
        speed = self.genome.speed_trait * 2
        
        if action == AgentAction.FLEE:
            # Move away from threat
            if sensor_data.nearest_threat_dist < float('inf'):
                flee_dir = Vector2(
                    -sensor_data.nearest_threat_dir.x,
                    -sensor_data.nearest_threat_dir.y
                )
                self.physics.velocity = flee_dir * speed * 1.5
        
        elif action == AgentAction.EAT or action == AgentAction.ATTACK:
            # Move towards food
            if sensor_data.nearest_food_dist < float('inf'):
                self.physics.velocity = sensor_data.nearest_food_dir * speed
        
        elif action == AgentAction.MOVE:
            # Neural network controlled movement
            current_angle = math.atan2(
                self.physics.velocity.y, 
                self.physics.velocity.x
            )
            new_angle = current_angle + turn * 0.1
            mag = max(0.5, thrust) * speed
            self.physics.velocity = Vector2(
                math.cos(new_angle) * mag,
                math.sin(new_angle) * mag
            )
        
        elif action == AgentAction.EXPLORE:
            # Random exploration
            angle = random.random() * math.pi * 2
            self.physics.velocity = Vector2(
                math.cos(angle) * speed * 0.5,
                math.sin(angle) * speed * 0.5
            )
        
        self.current_action = action
    
    def metabolize(self, dt: float = 1.0) -> None:
        """Consume energy for metabolism."""
        # Base metabolism
        cost = self.genome.metabolism_rate * dt
        
        # Movement cost
        speed = self.physics.velocity.magnitude()
        cost += speed * 0.01 * dt
        
        # Size cost
        cost += self.physics.radius * 0.001 * dt
        
        self.energy -= cost
        
        # Age
        self.age += 1
        
        # Fitness update
        self.fitness = self.energy * 0.1 + self.offspring_count * 10
        
        # Death check
        if self.energy <= 0:
            self.is_alive = False
    
    def eat(self, food_value: float) -> None:
        """Consume food and gain energy."""
        efficiency = 1.0 - abs(self.genome.diet - 0.5)  # Best at 0.5
        self.energy += food_value * efficiency
    
    def can_reproduce(self) -> bool:
        """Check if agent can reproduce."""
        return self.is_alive and self.energy >= 150
    
    def reproduce(self) -> Optional['Agent']:
        """Attempt reproduction, returns offspring if successful."""
        if not self.can_reproduce():
            return None
        
        # Energy cost
        reproduction_cost = 100
        self.energy -= reproduction_cost
        
        # Create mutated offspring
        offspring_genome = self.genome.mutate(0.1, 0.05)
        
        # Offspring position (nearby)
        offset = Vector2(
            (random.random() - 0.5) * 20,
            (random.random() - 0.5) * 20
        )
        offspring_physics = PhysicsState(
            self.physics.position.x + offset.x,
            self.physics.position.y + offset.y,
            self.physics.mass,
            self.physics.radius
        )
        
        offspring = Agent(
            id="",
            physics=offspring_physics,
            genome=offspring_genome,
            energy=reproduction_cost * 0.5,
            parent_id=self.id
        )
        
        self.offspring_count += 1
        return offspring
    
    def to_dict(self) -> Dict:
        """Serialize agent to dictionary."""
        return {
            'id': self.id,
            'x': self.physics.position.x,
            'y': self.physics.position.y,
            'energy': self.energy,
            'age': self.age,
            'fitness': self.fitness,
            'species_id': self.genome.species_id,
            'color': self.genome.color,
            'is_alive': self.is_alive
        }