"""
ECHOSEED Biology Package
Biological simulation systems for digital organisms.
"""

from .genome import (
    Genome,
    Brain,
    create_species_cluster
)

from .evolution import (
    FitnessMetrics,
    EvolutionConfig,
    NaturalSelection,
    SpeciationTracker,
    EvolutionEngine
)

from .population import (
    PopulationStats,
    SpeciesRecord,
    PopulationTracker
)

from .agent import (
    Agent,
    AgentAction,
    SensorData
)

from .automata import (
    CellState,
    AutomataCell,
    AutomataRules,
    CellularAutomata
)

__all__ = [
    # Genome
    'Genome', 'Brain', 'create_species_cluster',
    # Evolution
    'FitnessMetrics', 'EvolutionConfig', 'NaturalSelection',
    'SpeciationTracker', 'EvolutionEngine',
    # Population
    'PopulationStats', 'SpeciesRecord', 'PopulationTracker',
    # Agent
    'Agent', 'AgentAction', 'SensorData',
    # Automata
    'CellState', 'AutomataCell', 'AutomataRules', 'CellularAutomata'
]