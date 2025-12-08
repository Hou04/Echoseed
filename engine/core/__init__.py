"""
ECHOSEED Core Package
Core simulation systems and world management.
"""

from .world import (
    World,
    WorldConfig,
    Resource,
    Obstacle,
    EntityType
)

from .terrain import (
    TerrainGenerator,
    TerrainCell,
    PerlinNoise
)

from .climate import (
    ClimateSystem,
    ClimateCell
)

from .species_gen import (
    SpeciesGenerator,
    SpeciesTemplate,
    SPECIES_TEMPLATES,
    create_ecosystem
)

__all__ = [
    # World
    'World', 'WorldConfig', 'Resource', 'Obstacle', 'EntityType',
    # Terrain
    'TerrainGenerator', 'TerrainCell', 'PerlinNoise',
    # Climate
    'ClimateSystem', 'ClimateCell',
    # Species
    'SpeciesGenerator', 'SpeciesTemplate', 'SPECIES_TEMPLATES', 'create_ecosystem'
]