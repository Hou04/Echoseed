"""
ECHOSEED Relativity Module
Special relativity effects for high-speed simulations.
Note: These effects are optional and only significant at very high time scales.
"""

import math
from dataclasses import dataclass
from typing import Tuple
from .constants import SPEED_OF_LIGHT


def lorentz_factor(velocity: float) -> float:
    """
    Calculate the Lorentz factor (gamma).
    γ = 1 / √(1 - v²/c²)
    """
    if velocity >= SPEED_OF_LIGHT:
        return float('inf')
    v_ratio = velocity / SPEED_OF_LIGHT
    return 1.0 / math.sqrt(1 - v_ratio ** 2)


def time_dilation(proper_time: float, velocity: float) -> float:
    """
    Calculate dilated time for a moving observer.
    t = γ * t₀
    """
    gamma = lorentz_factor(velocity)
    return proper_time * gamma


def length_contraction(proper_length: float, velocity: float) -> float:
    """
    Calculate contracted length for a moving object.
    L = L₀ / γ
    """
    gamma = lorentz_factor(velocity)
    return proper_length / gamma


def relativistic_mass(rest_mass: float, velocity: float) -> float:
    """
    Calculate relativistic mass.
    m = γ * m₀
    """
    gamma = lorentz_factor(velocity)
    return rest_mass * gamma


def energy_mass_equivalence(mass: float) -> float:
    """
    Calculate energy from mass using E = mc².
    Returns energy in Joules.
    """
    return mass * SPEED_OF_LIGHT ** 2


def relativistic_kinetic_energy(rest_mass: float, velocity: float) -> float:
    """
    Calculate relativistic kinetic energy.
    KE = (γ - 1) * m₀ * c²
    """
    gamma = lorentz_factor(velocity)
    return (gamma - 1) * rest_mass * SPEED_OF_LIGHT ** 2


def velocity_addition(v1: float, v2: float) -> float:
    """
    Relativistic velocity addition.
    v = (v1 + v2) / (1 + v1*v2/c²)
    """
    numerator = v1 + v2
    denominator = 1 + (v1 * v2) / (SPEED_OF_LIGHT ** 2)
    return numerator / denominator


@dataclass
class RelativisticState:
    """State for relativistic calculations in high-speed simulations."""
    rest_mass: float
    velocity: float  # Magnitude of velocity
    proper_time: float = 0.0
    
    @property
    def gamma(self) -> float:
        """Lorentz factor."""
        return lorentz_factor(self.velocity)
    
    @property
    def relativistic_mass(self) -> float:
        """Mass as observed by external frame."""
        return self.rest_mass * self.gamma
    
    @property
    def total_energy(self) -> float:
        """Total relativistic energy."""
        return self.relativistic_mass * SPEED_OF_LIGHT ** 2
    
    @property
    def kinetic_energy(self) -> float:
        """Relativistic kinetic energy."""
        return (self.gamma - 1) * self.rest_mass * SPEED_OF_LIGHT ** 2
    
    def update_proper_time(self, coordinate_time: float) -> None:
        """Update proper time based on coordinate time."""
        self.proper_time += coordinate_time / self.gamma


# Simulation-scale relativistic effects (scaled down for visualization)
class SimulatedRelativity:
    """
    Simplified relativistic effects for simulation visualization.
    Uses a much lower 'speed of light' for visible effects.
    """
    
    def __init__(self, sim_c: float = 100.0):
        """
        Initialize with a simulation speed of light.
        Default 100 units/s allows visible relativistic effects.
        """
        self.c = sim_c
    
    def sim_lorentz_factor(self, velocity: float) -> float:
        """Lorentz factor using simulation speed of light."""
        if velocity >= self.c:
            return float('inf')
        v_ratio = velocity / self.c
        return 1.0 / math.sqrt(1 - v_ratio ** 2)
    
    def sim_time_dilation(self, proper_time: float, velocity: float) -> float:
        """Time dilation in simulation."""
        gamma = self.sim_lorentz_factor(velocity)
        return proper_time * gamma
    
    def get_visual_scale(self, velocity: float) -> float:
        """
        Get visual scale factor for length contraction visualization.
        Returns scale 0-1 where 1 is no contraction.
        """
        gamma = self.sim_lorentz_factor(velocity)
        return 1.0 / gamma
    
    def get_doppler_shift(self, velocity: float, source_frequency: float) -> float:
        """
        Calculate Doppler-shifted frequency.
        Positive velocity = moving away (red shift)
        Negative velocity = moving towards (blue shift)
        """
        # Relativistic Doppler formula
        v_ratio = velocity / self.c
        if abs(v_ratio) >= 1:
            return 0.0
        
        factor = math.sqrt((1 - v_ratio) / (1 + v_ratio))
        return source_frequency * factor