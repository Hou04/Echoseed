"""
ECHOSEED Climate System (Python)
Climate simulation for the ecosystem.
"""

import math
from dataclasses import dataclass
from typing import List, Tuple, Dict


@dataclass
class ClimateCell:
    """A climate cell in the grid."""
    temperature: float = 20.0  # Celsius
    humidity: float = 50.0  # Percentage
    pressure: float = 1013.25  # hPa
    wind_x: float = 0.0
    wind_y: float = 0.0
    wind_speed: float = 0.0
    elevation: float = 0.0
    cloud_cover: float = 0.0
    precipitation: float = 0.0


class ClimateSystem:
    """
    Climate simulation for ECHOSEED.
    Simulates temperature, humidity, wind, and weather patterns.
    """
    
    def __init__(
        self, 
        cells_x: int = 16, 
        cells_y: int = 12,
        world_width: float = 800,
        world_height: float = 600
    ):
        self.cells_x = cells_x
        self.cells_y = cells_y
        self.world_width = world_width
        self.world_height = world_height
        self.cell_width = world_width / cells_x
        self.cell_height = world_height / cells_y
        
        self.grid: List[List[ClimateCell]] = []
        self.season = 0.0  # 0-1 cycle
        self.time_of_day = 0.5  # 0-1 cycle (0.5 = noon)
        
        self._initialize()
    
    def _initialize(self) -> None:
        """Initialize climate grid."""
        self.grid = []
        for x in range(self.cells_x):
            column = []
            for y in range(self.cells_y):
                cell = ClimateCell()
                
                # Base temperature (warmer at bottom/equator)
                latitude_factor = y / self.cells_y
                cell.temperature = 30 - latitude_factor * 30
                
                # Add some variation
                cell.temperature += math.sin(x * 0.5) * 5
                
                # Humidity varies
                cell.humidity = 40 + math.sin(x * 0.3 + y * 0.2) * 30
                
                # Elevation (higher near edges)
                center_x = self.cells_x / 2
                center_y = self.cells_y / 2
                dist = math.sqrt((x - center_x)**2 + (y - center_y)**2)
                cell.elevation = dist * 50
                
                column.append(cell)
            self.grid.append(column)
    
    def get_cell_at(self, world_x: float, world_y: float) -> ClimateCell:
        """Get climate cell at world position."""
        cx = int(world_x / self.cell_width)
        cy = int(world_y / self.cell_height)
        cx = max(0, min(self.cells_x - 1, cx))
        cy = max(0, min(self.cells_y - 1, cy))
        return self.grid[cx][cy]
    
    def get_temperature(self, x: float, y: float) -> float:
        """Get temperature at world position."""
        return self.get_cell_at(x, y).temperature
    
    def get_humidity(self, x: float, y: float) -> float:
        """Get humidity at world position."""
        return self.get_cell_at(x, y).humidity
    
    def get_wind(self, x: float, y: float) -> Tuple[float, float]:
        """Get wind vector at world position."""
        cell = self.get_cell_at(x, y)
        return cell.wind_x, cell.wind_y
    
    def update(self, dt: float = 1.0) -> None:
        """Update climate simulation."""
        # Advance time
        self.time_of_day = (self.time_of_day + dt * 0.0001) % 1.0
        self.season = (self.season + dt * 0.00001) % 1.0
        
        # Day/night temperature variation
        day_factor = math.sin(self.time_of_day * math.pi * 2) * 0.5 + 0.5
        
        # Season temperature variation
        season_factor = math.sin(self.season * math.pi * 2)
        
        # Update each cell
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                cell = self.grid[x][y]
                
                # Temperature changes
                target_temp = 20 + day_factor * 10 - 5 + season_factor * 10
                cell.temperature += (target_temp - cell.temperature) * 0.01
                
                # Altitude cooling
                cell.temperature -= cell.elevation * 0.005
                
                # Wind from pressure gradients
                if x > 0 and x < self.cells_x - 1:
                    p_diff = self.grid[x-1][y].pressure - self.grid[x+1][y].pressure
                    cell.wind_x += p_diff * 0.01
                    cell.wind_x *= 0.95  # Damping
                
                if y > 0 and y < self.cells_y - 1:
                    p_diff = self.grid[x][y-1].pressure - self.grid[x][y+1].pressure
                    cell.wind_y += p_diff * 0.01
                    cell.wind_y *= 0.95
                
                cell.wind_speed = math.sqrt(cell.wind_x**2 + cell.wind_y**2)
                
                # Evaporation/condensation
                if cell.temperature > 20 and cell.humidity > 20:
                    evap = (cell.temperature - 20) * 0.01
                    cell.humidity = max(0, cell.humidity - evap)
                
                if cell.humidity > 80:
                    cell.cloud_cover = (cell.humidity - 80) / 20
                    if cell.cloud_cover > 0.5 and cell.temperature < 25:
                        cell.precipitation = cell.cloud_cover * 0.1
                        cell.humidity = max(50, cell.humidity - cell.precipitation * 10)
                else:
                    cell.cloud_cover = max(0, cell.cloud_cover - 0.01)
                    cell.precipitation = 0
        
        # Heat diffusion
        self._diffuse_temperature(dt)
    
    def _diffuse_temperature(self, dt: float) -> None:
        """Diffuse temperature between adjacent cells."""
        diffusion = 0.1 * dt
        
        new_temps = [[cell.temperature for cell in col] for col in self.grid]
        
        for x in range(1, self.cells_x - 1):
            for y in range(1, self.cells_y - 1):
                avg_neighbor = (
                    self.grid[x-1][y].temperature +
                    self.grid[x+1][y].temperature +
                    self.grid[x][y-1].temperature +
                    self.grid[x][y+1].temperature
                ) / 4
                
                current = self.grid[x][y].temperature
                new_temps[x][y] = current + diffusion * (avg_neighbor - current)
        
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                self.grid[x][y].temperature = new_temps[x][y]
    
    def get_weather_summary(self) -> Dict:
        """Get summary of current weather conditions."""
        temps = [cell.temperature for col in self.grid for cell in col]
        humidity = [cell.humidity for col in self.grid for cell in col]
        
        return {
            'avg_temperature': sum(temps) / len(temps),
            'min_temperature': min(temps),
            'max_temperature': max(temps),
            'avg_humidity': sum(humidity) / len(humidity),
            'time_of_day': self.time_of_day,
            'season': self.season,
            'is_day': 0.25 < self.time_of_day < 0.75
        }
    
    def get_temperature_heatmap(self) -> List[Dict]:
        """Get temperature data for visualization."""
        data = []
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                cell = self.grid[x][y]
                data.append({
                    'x': x * self.cell_width + self.cell_width / 2,
                    'y': y * self.cell_height + self.cell_height / 2,
                    'temperature': cell.temperature,
                    'humidity': cell.humidity,
                    'wind_x': cell.wind_x,
                    'wind_y': cell.wind_y
                })
        return data