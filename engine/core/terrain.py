"""
ECHOSEED Terrain System
Procedural terrain generation and elevation mapping.
"""

import math
import random
from dataclasses import dataclass
from typing import List, Tuple, Optional


class PerlinNoise:
    """Simple Perlin noise implementation for terrain generation."""
    
    def __init__(self, seed: int = None):
        if seed:
            random.seed(seed)
        
        # Permutation table
        self.perm = list(range(256))
        random.shuffle(self.perm)
        self.perm = self.perm * 2
    
    def _fade(self, t: float) -> float:
        """Fade function for smooth interpolation."""
        return t * t * t * (t * (t * 6 - 15) + 10)
    
    def _lerp(self, a: float, b: float, t: float) -> float:
        """Linear interpolation."""
        return a + t * (b - a)
    
    def _grad(self, hash_val: int, x: float, y: float) -> float:
        """Calculate gradient."""
        h = hash_val & 3
        if h == 0: return x + y
        if h == 1: return -x + y
        if h == 2: return x - y
        return -x - y
    
    def noise(self, x: float, y: float) -> float:
        """Generate 2D Perlin noise value."""
        # Unit square containing point
        xi = int(x) & 255
        yi = int(y) & 255
        
        # Relative position in unit square
        xf = x - int(x)
        yf = y - int(y)
        
        # Fade curves
        u = self._fade(xf)
        v = self._fade(yf)
        
        # Hash coordinates
        aa = self.perm[self.perm[xi] + yi]
        ab = self.perm[self.perm[xi] + yi + 1]
        ba = self.perm[self.perm[xi + 1] + yi]
        bb = self.perm[self.perm[xi + 1] + yi + 1]
        
        # Blend
        x1 = self._lerp(self._grad(aa, xf, yf), self._grad(ba, xf - 1, yf), u)
        x2 = self._lerp(self._grad(ab, xf, yf - 1), self._grad(bb, xf - 1, yf - 1), u)
        
        return (self._lerp(x1, x2, v) + 1) / 2  # Normalize to 0-1
    
    def octave_noise(
        self, 
        x: float, 
        y: float, 
        octaves: int = 4,
        persistence: float = 0.5
    ) -> float:
        """Generate multi-octave noise for more natural terrain."""
        total = 0.0
        frequency = 1.0
        amplitude = 1.0
        max_value = 0.0
        
        for _ in range(octaves):
            total += self.noise(x * frequency, y * frequency) * amplitude
            max_value += amplitude
            amplitude *= persistence
            frequency *= 2
        
        return total / max_value


@dataclass
class TerrainCell:
    """A cell in the terrain grid."""
    elevation: float = 0.0
    moisture: float = 0.5
    temperature: float = 20.0
    biome: str = "plains"
    is_water: bool = False
    vegetation_density: float = 0.0


class TerrainGenerator:
    """
    Procedural terrain generation.
    Creates elevation maps, biomes, and terrain features.
    """
    
    def __init__(
        self, 
        width: int = 100, 
        height: int = 100,
        seed: int = None
    ):
        self.width = width
        self.height = height
        self.seed = seed or random.randint(0, 999999)
        self.noise = PerlinNoise(self.seed)
        
        self.grid: List[List[TerrainCell]] = []
        self._generate()
    
    def _generate(self) -> None:
        """Generate terrain grid."""
        self.grid = []
        
        for x in range(self.width):
            column = []
            for y in range(self.height):
                cell = self._generate_cell(x, y)
                column.append(cell)
            self.grid.append(column)
        
        # Post-process for biomes
        self._assign_biomes()
    
    def _generate_cell(self, x: int, y: int) -> TerrainCell:
        """Generate a single terrain cell."""
        cell = TerrainCell()
        
        # Elevation using multiple noise layers
        scale = 0.02
        cell.elevation = self.noise.octave_noise(
            x * scale, y * scale, 
            octaves=6, 
            persistence=0.5
        )
        
        # Moisture using different noise frequency
        moisture_scale = 0.03
        cell.moisture = self.noise.octave_noise(
            x * moisture_scale + 100, 
            y * moisture_scale + 100,
            octaves=4
        )
        
        # Temperature (latitude-based with noise)
        base_temp = 30 - (y / self.height) * 40  # Hot at bottom, cold at top
        temp_noise = (self.noise.noise(x * 0.05, y * 0.05) - 0.5) * 10
        cell.temperature = base_temp + temp_noise - (cell.elevation * 20)  # Altitude cooling
        
        # Water check
        cell.is_water = cell.elevation < 0.3
        
        return cell
    
    def _assign_biomes(self) -> None:
        """Assign biomes based on temperature and moisture."""
        for x in range(self.width):
            for y in range(self.height):
                cell = self.grid[x][y]
                cell.biome = self._get_biome(
                    cell.temperature, 
                    cell.moisture, 
                    cell.elevation,
                    cell.is_water
                )
                cell.vegetation_density = self._get_vegetation(cell)
    
    def _get_biome(
        self, 
        temp: float, 
        moisture: float, 
        elevation: float,
        is_water: bool
    ) -> str:
        """Determine biome from climate factors."""
        if is_water:
            if temp < 0:
                return "ice"
            return "ocean"
        
        if elevation > 0.8:
            if temp < 0:
                return "snow_peaks"
            return "mountains"
        
        if temp < -10:
            return "tundra"
        elif temp < 5:
            if moisture > 0.6:
                return "taiga"
            return "cold_desert"
        elif temp < 20:
            if moisture > 0.7:
                return "temperate_rainforest"
            elif moisture > 0.4:
                return "temperate_forest"
            elif moisture > 0.2:
                return "grassland"
            return "shrubland"
        else:  # Hot
            if moisture > 0.7:
                return "tropical_rainforest"
            elif moisture > 0.4:
                return "savanna"
            elif moisture > 0.2:
                return "desert_shrub"
            return "desert"
    
    def _get_vegetation(self, cell: TerrainCell) -> float:
        """Calculate vegetation density."""
        if cell.is_water:
            return 0.0
        
        biome_vegetation = {
            "tropical_rainforest": 1.0,
            "temperate_rainforest": 0.9,
            "temperate_forest": 0.7,
            "taiga": 0.5,
            "savanna": 0.4,
            "grassland": 0.3,
            "shrubland": 0.2,
            "desert_shrub": 0.1,
            "desert": 0.0,
            "tundra": 0.1,
            "mountains": 0.2,
            "snow_peaks": 0.0,
            "ice": 0.0,
            "ocean": 0.0
        }
        
        return biome_vegetation.get(cell.biome, 0.3)
    
    def get_cell(self, x: int, y: int) -> Optional[TerrainCell]:
        """Get terrain cell at coordinates."""
        if 0 <= x < self.width and 0 <= y < self.height:
            return self.grid[x][y]
        return None
    
    def get_elevation(self, x: float, y: float) -> float:
        """Get interpolated elevation at world coordinates."""
        # Convert to grid coordinates
        gx = int(x / 8)  # Assuming 8 pixels per cell
        gy = int(y / 8)
        
        cell = self.get_cell(gx, gy)
        return cell.elevation if cell else 0.5
    
    def get_biome(self, x: float, y: float) -> str:
        """Get biome at world coordinates."""
        gx = int(x / 8)
        gy = int(y / 8)
        
        cell = self.get_cell(gx, gy)
        return cell.biome if cell else "plains"
    
    def to_heightmap(self) -> List[List[float]]:
        """Export elevation as 2D array."""
        return [[cell.elevation for cell in col] for col in self.grid]
    
    def to_image_data(self) -> List[Tuple[int, int, int]]:
        """Export as flat RGB array for visualization."""
        biome_colors = {
            "ocean": (30, 100, 180),
            "ice": (200, 220, 255),
            "tundra": (180, 180, 160),
            "taiga": (60, 90, 60),
            "cold_desert": (150, 130, 100),
            "temperate_rainforest": (20, 80, 30),
            "temperate_forest": (40, 100, 40),
            "grassland": (120, 160, 60),
            "shrubland": (150, 140, 80),
            "tropical_rainforest": (0, 60, 20),
            "savanna": (180, 160, 80),
            "desert_shrub": (190, 170, 120),
            "desert": (220, 200, 140),
            "mountains": (120, 110, 100),
            "snow_peaks": (240, 245, 255)
        }
        
        pixels = []
        for y in range(self.height):
            for x in range(self.width):
                cell = self.grid[x][y]
                color = biome_colors.get(cell.biome, (128, 128, 128))
                pixels.append(color)
        
        return pixels
    
    def export_data(self) -> dict:
        """Export terrain data for saving."""
        return {
            'width': self.width,
            'height': self.height,
            'seed': self.seed,
            'cells': [
                [{
                    'elevation': cell.elevation,
                    'moisture': cell.moisture,
                    'temperature': cell.temperature,
                    'biome': cell.biome,
                    'is_water': cell.is_water
                } for cell in col]
                for col in self.grid
            ]
        }