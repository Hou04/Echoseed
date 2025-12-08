"""
ECHOSEED Physics Constants
Physical constants for the simulation universe.
"""

# Fundamental Constants
SPEED_OF_LIGHT = 299792458.0  # m/s
GRAVITATIONAL_CONSTANT = 6.67430e-11  # N⋅m²/kg²
PLANCK_CONSTANT = 6.62607015e-34  # J⋅s
BOLTZMANN_CONSTANT = 1.380649e-23  # J/K
AVOGADRO_NUMBER = 6.02214076e23  # mol⁻¹

# Thermodynamic Constants
STEFAN_BOLTZMANN = 5.670374419e-8  # W⋅m⁻²⋅K⁻⁴
GAS_CONSTANT = 8.314462618  # J/(mol⋅K)
STANDARD_ATMOSPHERE = 101325.0  # Pa
ABSOLUTE_ZERO = -273.15  # °C

# Simulation-Scale Constants (Scaled for digital ecosystem)
SIM_GRAVITY = 9.81  # Default gravity (can be modified)
SIM_FRICTION = 0.95  # Default friction coefficient
SIM_VISCOSITY = 0.01  # Default fluid viscosity
SIM_TEMPERATURE = 293.15  # Default temperature (20°C in Kelvin)

# World Boundaries
WORLD_WIDTH = 800
WORLD_HEIGHT = 600
WORLD_DEPTH = 100  # For 3D simulations

# Time Constants
TIME_SCALE_MIN = 0.1
TIME_SCALE_MAX = 10000.0
TICK_RATE = 60  # Ticks per second

# Energy Constants
MAX_ENERGY = 1000.0
MIN_ENERGY = 0.0
ENERGY_TRANSFER_RATE = 0.1

# Mass Constants
MIN_MASS = 0.01
MAX_MASS = 10000.0
