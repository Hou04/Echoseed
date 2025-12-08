"""
ECHOSEED Engine Package
Complete simulation engine for digital ecosystem evolution.

The ECHOSEED engine provides:
- Physics: Newtonian mechanics, thermodynamics, fluid dynamics
- Biology: Genomes, evolution, population dynamics, agents
- AI: Neural networks, neuroevolution, reinforcement learning
- Core: World simulation, terrain generation, climate systems

Usage:
    from engine import World, WorldConfig
    from engine.biology import Genome, Agent
    from engine.physics import NewtonianPhysics
    
    world = World(WorldConfig())
    world.initialize()
    world.run(ticks=1000)
"""

# Import subpackages
from . import physics
from . import biology
from . import ai
from . import core

# Convenient top-level imports
from .core import World, WorldConfig, create_ecosystem
from .biology import Genome, Agent, PopulationTracker
from .physics import NewtonianPhysics, ThermodynamicsSystem

__version__ = "1.0.0"
__author__ = "ECHOSEED Team"

__all__ = [
    # Subpackages
    'physics', 'biology', 'ai', 'core',
    # Core classes
    'World', 'WorldConfig', 'create_ecosystem',
    # Biology
    'Genome', 'Agent', 'PopulationTracker',
    # Physics
    'NewtonianPhysics', 'ThermodynamicsSystem'
]
