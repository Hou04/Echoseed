"""
ECHOSEED Physics Package
Physical simulation systems for the ecosystem.
"""

from .constants import (
    SPEED_OF_LIGHT,
    GRAVITATIONAL_CONSTANT,
    BOLTZMANN_CONSTANT,
    SIM_GRAVITY,
    SIM_FRICTION,
    WORLD_WIDTH,
    WORLD_HEIGHT
)

from .newtonian import (
    Vector2,
    PhysicsState,
    NewtonianPhysics,
    create_physics_state,
    calculate_kinetic_energy,
    calculate_momentum
)

from .thermo import (
    ThermalState,
    ClimateCell,
    ThermodynamicsSystem,
    celsius_to_kelvin,
    kelvin_to_celsius
)

from .fluids import (
    FluidCell,
    FluidDynamics
)

from .relativity import (
    lorentz_factor,
    time_dilation,
    SimulatedRelativity
)

__all__ = [
    # Constants
    'SPEED_OF_LIGHT', 'GRAVITATIONAL_CONSTANT', 'BOLTZMANN_CONSTANT',
    'SIM_GRAVITY', 'SIM_FRICTION', 'WORLD_WIDTH', 'WORLD_HEIGHT',
    # Newtonian
    'Vector2', 'PhysicsState', 'NewtonianPhysics',
    'create_physics_state', 'calculate_kinetic_energy', 'calculate_momentum',
    # Thermodynamics
    'ThermalState', 'ClimateCell', 'ThermodynamicsSystem',
    'celsius_to_kelvin', 'kelvin_to_celsius',
    # Fluids
    'FluidCell', 'FluidDynamics',
    # Relativity
    'lorentz_factor', 'time_dilation', 'SimulatedRelativity'
]