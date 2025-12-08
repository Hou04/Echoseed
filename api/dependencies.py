"""
ECHOSEED API Dependencies
Shared dependencies and utilities for API routes.
"""

from typing import Optional
from dataclasses import dataclass


@dataclass
class SimulationInstance:
    """Container for a running simulation instance."""
    world: any
    is_running: bool = False
    tick_count: int = 0


# Global simulation instance (for single-user mode)
_simulation: Optional[SimulationInstance] = None


def get_simulation() -> Optional[SimulationInstance]:
    """Get the current simulation instance."""
    return _simulation


def set_simulation(sim: SimulationInstance) -> None:
    """Set the current simulation instance."""
    global _simulation
    _simulation = sim
