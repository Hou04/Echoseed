"""
ECHOSEED World System
Main simulation world containing all entities and systems.
"""

import random
import time
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Tuple, Callable
from enum import Enum

from ..physics import (
    Vector2, PhysicsState, NewtonianPhysics, 
    ThermodynamicsSystem, FluidDynamics
)
from ..biology import Agent, Genome, PopulationTracker, EvolutionEngine


class EntityType(Enum):
    """Types of entities in the world."""
    AGENT = "agent"
    RESOURCE = "resource"
    OBSTACLE = "obstacle"
    PARTICLE = "particle"


@dataclass
class Resource:
    """A resource entity (food/energy source)."""
    id: str
    x: float
    y: float
    value: float = 50.0
    max_value: float = 50.0
    regen_rate: float = 0.1
    is_depleted: bool = False
    
    def consume(self, amount: float) -> float:
        """Consume resource, return actual amount consumed."""
        consumed = min(amount, self.value)
        self.value -= consumed
        if self.value <= 0:
            self.is_depleted = True
        return consumed
    
    def regenerate(self, dt: float = 1.0) -> None:
        """Regenerate resource over time."""
        if self.value < self.max_value:
            self.value = min(self.max_value, self.value + self.regen_rate * dt)
            if self.value > 0:
                self.is_depleted = False


@dataclass
class Obstacle:
    """A static obstacle."""
    id: str
    x: float
    y: float
    width: float
    height: float


@dataclass
class WorldConfig:
    """Configuration for the simulation world."""
    width: float = 800.0
    height: float = 600.0
    gravity: float = 0.0
    friction: float = 0.95
    viscosity: float = 0.01
    temperature: float = 20.0
    mutation_rate: float = 0.1
    genetic_drift: float = 0.05
    resource_spawn_rate: float = 0.02
    time_scale: float = 1.0
    max_population: int = 500
    initial_agents: int = 20
    initial_resources: int = 50


class World:
    """
    The main simulation world.
    Contains all entities and orchestrates simulation systems.
    """
    
    def __init__(self, config: WorldConfig = None):
        self.config = config or WorldConfig()
        
        # Entities
        self.agents: List[Agent] = []
        self.resources: List[Resource] = []
        self.obstacles: List[Obstacle] = []
        
        # Systems
        self.physics = NewtonianPhysics(
            gravity=self.config.gravity,
            friction=self.config.friction
        )
        self.climate = ThermodynamicsSystem()
        self.fluids = FluidDynamics(viscosity=self.config.viscosity)
        self.population = PopulationTracker()
        self.evolution = EvolutionEngine()
        
        # State
        self.tick = 0
        self.is_running = False
        self.entity_counter = 0
        
        # Callbacks
        self.on_tick: Optional[Callable[[int], None]] = None
        self.on_agent_born: Optional[Callable[[Agent], None]] = None
        self.on_agent_died: Optional[Callable[[Agent], None]] = None
    
    def _next_id(self, prefix: str = "entity") -> str:
        """Generate unique entity ID."""
        self.entity_counter += 1
        return f"{prefix}_{self.entity_counter:06d}"
    
    def initialize(self) -> None:
        """Initialize world with starting entities."""
        # Spawn initial agents
        for _ in range(self.config.initial_agents):
            x = random.random() * self.config.width
            y = random.random() * self.config.height
            self.spawn_agent(x, y)
        
        # Spawn initial resources
        for _ in range(self.config.initial_resources):
            x = random.random() * self.config.width
            y = random.random() * self.config.height
            self.spawn_resource(x, y)
    
    def spawn_agent(
        self, 
        x: float, 
        y: float, 
        genome: Genome = None,
        energy: float = 100.0,
        parent_id: str = None
    ) -> Agent:
        """Spawn a new agent."""
        agent = Agent(
            id=self._next_id("agent"),
            physics=PhysicsState(x, y, mass=1.0, radius=5.0),
            genome=genome or Genome.random(),
            energy=energy,
            parent_id=parent_id
        )
        self.agents.append(agent)
        
        if self.on_agent_born:
            self.on_agent_born(agent)
        
        return agent
    
    def spawn_resource(
        self, 
        x: float, 
        y: float, 
        value: float = 50.0
    ) -> Resource:
        """Spawn a new resource."""
        resource = Resource(
            id=self._next_id("resource"),
            x=x,
            y=y,
            value=value,
            max_value=value
        )
        self.resources.append(resource)
        return resource
    
    def add_obstacle(
        self, 
        x: float, 
        y: float, 
        width: float, 
        height: float
    ) -> Obstacle:
        """Add an obstacle to the world."""
        obstacle = Obstacle(
            id=self._next_id("obstacle"),
            x=x,
            y=y,
            width=width,
            height=height
        )
        self.obstacles.append(obstacle)
        return obstacle
    
    def step(self) -> Dict:
        """Advance simulation by one tick."""
        self.tick += 1
        
        # Get resource positions for sensing
        resource_data = [
            (r.x, r.y, r.value) 
            for r in self.resources 
            if not r.is_depleted
        ]
        
        # Update agents
        new_agents = []
        dead_agents = []
        
        for agent in self.agents:
            if not agent.is_alive:
                continue
            
            # Get local temperature
            temp = self.climate.get_temperature(
                agent.physics.position.x,
                agent.physics.position.y
            )
            
            # Sense environment
            sensor_data = agent.update_sensors(
                self.agents,
                resource_data,
                temp
            )
            
            # Decide action
            action = agent.decide_action(sensor_data)
            
            # Apply behavior
            agent.apply_behavior(sensor_data, action)
            
            # Apply physics
            self.physics.apply_friction(agent.physics)
            self.physics.update(agent.physics)
            
            # Metabolism
            agent.metabolize()
            
            # Check for eating
            if action.value in ["eat", "move"]:
                for resource in self.resources:
                    if resource.is_depleted:
                        continue
                    dist = agent.physics.position.distance_to(
                        Vector2(resource.x, resource.y)
                    )
                    if dist < 20:
                        eaten = resource.consume(10)
                        agent.eat(eaten)
            
            # Check for reproduction
            if agent.can_reproduce() and len(self.agents) < self.config.max_population:
                offspring = agent.reproduce()
                if offspring:
                    # Mutate genome
                    offspring.genome = offspring.genome.mutate(
                        self.config.mutation_rate,
                        self.config.genetic_drift
                    )
                    new_agents.append(offspring)
            
            # Check death
            if not agent.is_alive:
                dead_agents.append(agent)
        
        # Add new agents
        for agent in new_agents:
            self.agents.append(agent)
            if self.on_agent_born:
                self.on_agent_born(agent)
        
        # Remove dead agents
        for agent in dead_agents:
            if self.on_agent_died:
                self.on_agent_died(agent)
        self.agents = [a for a in self.agents if a.is_alive]
        
        # Regenerate resources
        for resource in self.resources:
            resource.regenerate()
        
        # Respawn resources if needed
        while len([r for r in self.resources if not r.is_depleted]) < 10:
            if random.random() < self.config.resource_spawn_rate:
                self.spawn_resource(
                    random.random() * self.config.width,
                    random.random() * self.config.height
                )
        
        # Update systems
        self.climate.update_grid()
        self.fluids.update()
        
        # Update population tracker
        genomes = [a.genome for a in self.agents]
        energies = [a.energy for a in self.agents]
        ages = [a.age for a in self.agents]
        self.population.update(genomes, energies, ages, self.tick)
        
        # Callback
        if self.on_tick:
            self.on_tick(self.tick)
        
        return self.get_stats()
    
    def get_stats(self) -> Dict:
        """Get current simulation statistics."""
        alive_agents = [a for a in self.agents if a.is_alive]
        
        return {
            'tick': self.tick,
            'agent_count': len(alive_agents),
            'resource_count': len([r for r in self.resources if not r.is_depleted]),
            'avg_energy': sum(a.energy for a in alive_agents) / len(alive_agents) if alive_agents else 0,
            'avg_age': sum(a.age for a in alive_agents) / len(alive_agents) if alive_agents else 0,
            'species_count': len(self.population.get_active_species()),
            'biodiversity': self.population.get_biodiversity_index(),
            'population_trend': self.population.get_population_trend()
        }
    
    def export_state(self) -> Dict:
        """Export complete world state."""
        return {
            'tick': self.tick,
            'config': {
                'width': self.config.width,
                'height': self.config.height,
                'gravity': self.config.gravity,
                'friction': self.config.friction,
                'mutation_rate': self.config.mutation_rate
            },
            'agents': [a.to_dict() for a in self.agents],
            'resources': [
                {'id': r.id, 'x': r.x, 'y': r.y, 'value': r.value}
                for r in self.resources
            ],
            'stats': self.get_stats()
        }
    
    def run(self, ticks: int = 1000, callback: Callable[[Dict], bool] = None) -> None:
        """Run simulation for specified ticks."""
        self.is_running = True
        
        for _ in range(ticks):
            if not self.is_running:
                break
            
            stats = self.step()
            
            if callback:
                if not callback(stats):
                    break
        
        self.is_running = False
    
    def stop(self) -> None:
        """Stop simulation."""
        self.is_running = False