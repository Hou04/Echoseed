"""
ECHOSEED Thermodynamics System
Heat transfer, temperature dynamics, and phase transitions.
"""

import math
from dataclasses import dataclass
from typing import List, Dict, Optional, Tuple
from .constants import (
    BOLTZMANN_CONSTANT, STEFAN_BOLTZMANN, GAS_CONSTANT,
    STANDARD_ATMOSPHERE, ABSOLUTE_ZERO, WORLD_WIDTH, WORLD_HEIGHT
)


@dataclass
class ThermalState:
    """Thermal properties of an entity or cell."""
    temperature: float  # Kelvin
    heat_capacity: float  # J/(kg·K)
    thermal_conductivity: float  # W/(m·K)
    mass: float  # kg
    
    def __init__(
        self, 
        temperature: float = 293.15,  # 20°C
        heat_capacity: float = 4186.0,  # Water-like
        thermal_conductivity: float = 0.6,  # Water-like
        mass: float = 1.0
    ):
        self.temperature = max(0, temperature)
        self.heat_capacity = heat_capacity
        self.thermal_conductivity = thermal_conductivity
        self.mass = max(0.01, mass)
    
    @property
    def celsius(self) -> float:
        """Get temperature in Celsius."""
        return self.temperature - 273.15
    
    @celsius.setter
    def celsius(self, value: float):
        """Set temperature from Celsius."""
        self.temperature = value + 273.15
    
    def add_heat(self, energy: float) -> None:
        """Add thermal energy (Joules). Q = mcΔT, so ΔT = Q/(mc)"""
        delta_temp = energy / (self.mass * self.heat_capacity)
        self.temperature = max(0, self.temperature + delta_temp)


@dataclass 
class ClimateCell:
    """Climate data for a grid cell."""
    temperature: float  # Celsius
    humidity: float  # 0-100%
    pressure: float  # hPa
    wind_x: float  # Wind direction X
    wind_y: float  # Wind direction Y
    wind_speed: float  # m/s
    elevation: float  # meters
    
    def __init__(
        self,
        temperature: float = 20.0,
        humidity: float = 50.0,
        pressure: float = 1013.25,
        elevation: float = 0.0
    ):
        self.temperature = temperature
        self.humidity = max(0, min(100, humidity))
        self.pressure = pressure
        self.wind_x = 0.0
        self.wind_y = 0.0
        self.wind_speed = 0.0
        self.elevation = max(0, elevation)


class ThermodynamicsSystem:
    """
    Thermodynamics engine for ECHOSEED.
    Handles heat transfer, climate simulation, and temperature effects.
    """
    
    def __init__(self, cell_size: int = 50):
        self.cell_size = cell_size
        self.cells_x = WORLD_WIDTH // cell_size
        self.cells_y = WORLD_HEIGHT // cell_size
        self.grid: List[List[ClimateCell]] = []
        self._initialize_grid()
    
    def _initialize_grid(self) -> None:
        """Initialize the climate grid with default values."""
        self.grid = []
        for x in range(self.cells_x):
            column = []
            for y in range(self.cells_y):
                # Create terrain-like variation
                center_x = self.cells_x / 2
                center_y = self.cells_y / 2
                dist_from_center = math.sqrt((x - center_x)**2 + (y - center_y)**2)
                
                # Elevation based on distance from center
                elevation = dist_from_center * 20
                
                # Temperature decreases with altitude (lapse rate)
                base_temp = 20 + (math.sin(x * 0.3) * 5) + (math.cos(y * 0.3) * 3)
                temp = base_temp - (elevation * 0.0065)  # -6.5°C per 1000m
                
                # Humidity varies
                humidity = 50 + (math.sin(x * 0.5 + y * 0.3) * 25)
                
                cell = ClimateCell(
                    temperature=temp,
                    humidity=humidity,
                    elevation=elevation
                )
                column.append(cell)
            self.grid.append(column)
    
    def get_cell(self, world_x: float, world_y: float) -> ClimateCell:
        """Get the climate cell at a world position."""
        cell_x = int(world_x // self.cell_size)
        cell_y = int(world_y // self.cell_size)
        cell_x = max(0, min(self.cells_x - 1, cell_x))
        cell_y = max(0, min(self.cells_y - 1, cell_y))
        return self.grid[cell_x][cell_y]
    
    def get_temperature(self, world_x: float, world_y: float) -> float:
        """Get temperature at a world position."""
        return self.get_cell(world_x, world_y).temperature
    
    def calculate_heat_transfer(
        self, 
        state1: ThermalState, 
        state2: ThermalState, 
        contact_area: float = 1.0,
        distance: float = 1.0,
        dt: float = 1.0
    ) -> float:
        """
        Calculate heat transfer between two thermal states.
        Uses Fourier's law: Q = k * A * (T2 - T1) / d * dt
        Returns the heat transferred to state1 (negative if losing heat).
        """
        # Average thermal conductivity
        k = (state1.thermal_conductivity + state2.thermal_conductivity) / 2
        
        # Temperature difference
        delta_t = state2.temperature - state1.temperature
        
        # Heat transfer rate
        heat_rate = k * contact_area * delta_t / max(0.01, distance)
        
        # Total heat transferred in time dt
        heat = heat_rate * dt
        
        return heat
    
    def transfer_heat(
        self, 
        state1: ThermalState, 
        state2: ThermalState,
        contact_area: float = 1.0,
        distance: float = 1.0,
        dt: float = 1.0
    ) -> None:
        """Transfer heat between two thermal states."""
        heat = self.calculate_heat_transfer(state1, state2, contact_area, distance, dt)
        state1.add_heat(heat)
        state2.add_heat(-heat)  # Conservation of energy
    
    def update_grid(self, dt: float = 1.0) -> None:
        """Update the climate grid with heat diffusion and wind."""
        # Heat diffusion between cells
        new_temps = [[cell.temperature for cell in col] for col in self.grid]
        
        diffusion_rate = 0.1 * dt
        
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                cell = self.grid[x][y]
                neighbors_temp = 0.0
                neighbor_count = 0
                
                # Check all neighbors
                for dx in [-1, 0, 1]:
                    for dy in [-1, 0, 1]:
                        if dx == 0 and dy == 0:
                            continue
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < self.cells_x and 0 <= ny < self.cells_y:
                            neighbors_temp += self.grid[nx][ny].temperature
                            neighbor_count += 1
                
                if neighbor_count > 0:
                    avg_neighbor_temp = neighbors_temp / neighbor_count
                    # Diffuse towards average
                    new_temps[x][y] = cell.temperature * (1 - diffusion_rate) + \
                                      avg_neighbor_temp * diffusion_rate
        
        # Apply new temperatures
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                self.grid[x][y].temperature = new_temps[x][y]
                
                # Update wind based on pressure gradients
                if x > 0 and x < self.cells_x - 1:
                    pressure_diff_x = self.grid[x-1][y].pressure - self.grid[x+1][y].pressure
                    self.grid[x][y].wind_x = pressure_diff_x * 0.01
                
                if y > 0 and y < self.cells_y - 1:
                    pressure_diff_y = self.grid[x][y-1].pressure - self.grid[x][y+1].pressure
                    self.grid[x][y].wind_y = pressure_diff_y * 0.01
                
                # Calculate wind speed
                self.grid[x][y].wind_speed = math.sqrt(
                    self.grid[x][y].wind_x**2 + self.grid[x][y].wind_y**2
                )
    
    def calculate_evaporation(self, temperature: float, humidity: float) -> float:
        """Calculate evaporation rate based on temperature and humidity."""
        if humidity >= 100:
            return 0.0
        # Higher temperature and lower humidity = more evaporation
        return max(0, (temperature - 10) * (100 - humidity) / 1000)
    
    def calculate_condensation(self, temperature: float, humidity: float) -> float:
        """Calculate condensation rate."""
        if humidity <= 50:
            return 0.0
        # Lower temperature and higher humidity = more condensation
        return max(0, (30 - temperature) * (humidity - 50) / 1000)
    
    def get_temperature_heatmap(self) -> List[Dict]:
        """Get temperature data for visualization."""
        data = []
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                cell = self.grid[x][y]
                data.append({
                    'x': x * self.cell_size + self.cell_size // 2,
                    'y': y * self.cell_size + self.cell_size // 2,
                    'temperature': cell.temperature,
                    'humidity': cell.humidity,
                    'elevation': cell.elevation
                })
        return data


# Convenience functions
def celsius_to_kelvin(celsius: float) -> float:
    return celsius + 273.15


def kelvin_to_celsius(kelvin: float) -> float:
    return kelvin - 273.15


def calculate_blackbody_radiation(temperature: float, area: float = 1.0) -> float:
    """Calculate power radiated by a blackbody (Stefan-Boltzmann law)."""
    return STEFAN_BOLTZMANN * area * (temperature ** 4)
