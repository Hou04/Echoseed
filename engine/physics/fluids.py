"""
ECHOSEED Fluid Dynamics System
Fluid simulation for water, atmosphere, and viscous environments.
"""

import math
from dataclasses import dataclass
from typing import List, Tuple, Optional
from .newtonian import Vector2, PhysicsState
from .constants import WORLD_WIDTH, WORLD_HEIGHT


@dataclass
class FluidCell:
    """A cell in the fluid simulation grid."""
    velocity: Vector2
    density: float
    pressure: float
    
    def __init__(self, density: float = 1.0):
        self.velocity = Vector2(0, 0)
        self.density = density
        self.pressure = 0.0


class FluidDynamics:
    """
    Simplified Navier-Stokes fluid simulation for ECHOSEED.
    Uses a grid-based approach for efficiency.
    """
    
    def __init__(self, cell_size: int = 20, viscosity: float = 0.01):
        self.cell_size = cell_size
        self.viscosity = viscosity
        self.cells_x = WORLD_WIDTH // cell_size
        self.cells_y = WORLD_HEIGHT // cell_size
        self.grid: List[List[FluidCell]] = []
        self._initialize_grid()
    
    def _initialize_grid(self) -> None:
        """Initialize the fluid grid."""
        self.grid = []
        for x in range(self.cells_x):
            column = []
            for y in range(self.cells_y):
                cell = FluidCell(density=1.0)
                column.append(cell)
            self.grid.append(column)
    
    def get_cell(self, world_x: float, world_y: float) -> FluidCell:
        """Get the fluid cell at a world position."""
        cell_x = int(world_x // self.cell_size)
        cell_y = int(world_y // self.cell_size)
        cell_x = max(0, min(self.cells_x - 1, cell_x))
        cell_y = max(0, min(self.cells_y - 1, cell_y))
        return self.grid[cell_x][cell_y]
    
    def add_velocity(self, world_x: float, world_y: float, vx: float, vy: float) -> None:
        """Add velocity at a position (for disturbances)."""
        cell = self.get_cell(world_x, world_y)
        cell.velocity.x += vx
        cell.velocity.y += vy
    
    def add_density(self, world_x: float, world_y: float, amount: float) -> None:
        """Add density at a position (for sources)."""
        cell = self.get_cell(world_x, world_y)
        cell.density += amount
    
    def diffuse(self, dt: float = 1.0) -> None:
        """Diffuse velocity and density across grid."""
        diffusion_rate = self.viscosity * dt
        
        # Velocity diffusion
        new_velocities = [[Vector2(c.velocity.x, c.velocity.y) for c in col] for col in self.grid]
        
        for x in range(1, self.cells_x - 1):
            for y in range(1, self.cells_y - 1):
                cell = self.grid[x][y]
                # Average of neighbors
                avg_vx = (
                    self.grid[x-1][y].velocity.x +
                    self.grid[x+1][y].velocity.x +
                    self.grid[x][y-1].velocity.x +
                    self.grid[x][y+1].velocity.x
                ) / 4
                avg_vy = (
                    self.grid[x-1][y].velocity.y +
                    self.grid[x+1][y].velocity.y +
                    self.grid[x][y-1].velocity.y +
                    self.grid[x][y+1].velocity.y
                ) / 4
                
                new_velocities[x][y].x = cell.velocity.x * (1 - diffusion_rate) + avg_vx * diffusion_rate
                new_velocities[x][y].y = cell.velocity.y * (1 - diffusion_rate) + avg_vy * diffusion_rate
        
        # Apply new velocities
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                self.grid[x][y].velocity = new_velocities[x][y]
    
    def advect(self, dt: float = 1.0) -> None:
        """Advect density along velocity field."""
        new_densities = [[c.density for c in col] for col in self.grid]
        
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                cell = self.grid[x][y]
                
                # Trace back to source position
                src_x = x - cell.velocity.x * dt
                src_y = y - cell.velocity.y * dt
                
                # Clamp to grid
                src_x = max(0, min(self.cells_x - 1, src_x))
                src_y = max(0, min(self.cells_y - 1, src_y))
                
                # Bilinear interpolation
                x0, x1 = int(src_x), min(int(src_x) + 1, self.cells_x - 1)
                y0, y1 = int(src_y), min(int(src_y) + 1, self.cells_y - 1)
                
                fx = src_x - x0
                fy = src_y - y0
                
                d00 = self.grid[x0][y0].density
                d10 = self.grid[x1][y0].density
                d01 = self.grid[x0][y1].density
                d11 = self.grid[x1][y1].density
                
                # Interpolate
                d0 = d00 * (1 - fx) + d10 * fx
                d1 = d01 * (1 - fx) + d11 * fx
                new_densities[x][y] = d0 * (1 - fy) + d1 * fy
        
        # Apply new densities
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                self.grid[x][y].density = max(0, new_densities[x][y])
    
    def project(self) -> None:
        """Remove divergence from velocity field (mass conservation)."""
        # Calculate divergence and pressure
        for x in range(1, self.cells_x - 1):
            for y in range(1, self.cells_y - 1):
                div = (
                    self.grid[x+1][y].velocity.x - self.grid[x-1][y].velocity.x +
                    self.grid[x][y+1].velocity.y - self.grid[x][y-1].velocity.y
                ) * 0.5
                self.grid[x][y].pressure = -div
        
        # Solve pressure (simple iteration)
        for _ in range(20):
            for x in range(1, self.cells_x - 1):
                for y in range(1, self.cells_y - 1):
                    self.grid[x][y].pressure = (
                        self.grid[x-1][y].pressure +
                        self.grid[x+1][y].pressure +
                        self.grid[x][y-1].pressure +
                        self.grid[x][y+1].pressure +
                        self.grid[x][y].pressure
                    ) / 5
        
        # Subtract pressure gradient from velocity
        for x in range(1, self.cells_x - 1):
            for y in range(1, self.cells_y - 1):
                self.grid[x][y].velocity.x -= (
                    self.grid[x+1][y].pressure - self.grid[x-1][y].pressure
                ) * 0.5
                self.grid[x][y].velocity.y -= (
                    self.grid[x][y+1].pressure - self.grid[x][y-1].pressure
                ) * 0.5
    
    def update(self, dt: float = 1.0) -> None:
        """Update fluid simulation one step."""
        self.diffuse(dt)
        self.project()
        self.advect(dt)
        self.project()
        
        # Decay
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                self.grid[x][y].velocity.x *= 0.99
                self.grid[x][y].velocity.y *= 0.99
                self.grid[x][y].density *= 0.99
    
    def apply_drag(self, state: PhysicsState, drag_coefficient: float = 0.1) -> Vector2:
        """
        Apply fluid drag force to a physics entity.
        F_drag = -0.5 * C_d * ρ * A * v²
        """
        cell = self.get_cell(state.position.x, state.position.y)
        
        # Relative velocity (entity velocity minus fluid velocity)
        rel_vx = state.velocity.x - cell.velocity.x * self.cell_size
        rel_vy = state.velocity.y - cell.velocity.y * self.cell_size
        
        speed_sq = rel_vx ** 2 + rel_vy ** 2
        if speed_sq < 0.001:
            return Vector2(0, 0)
        
        speed = math.sqrt(speed_sq)
        area = math.pi * state.radius ** 2
        
        # Drag magnitude
        drag_mag = 0.5 * drag_coefficient * cell.density * area * speed_sq
        
        # Drag direction (opposite to relative velocity)
        drag_x = -drag_mag * (rel_vx / speed)
        drag_y = -drag_mag * (rel_vy / speed)
        
        return Vector2(drag_x, drag_y)
    
    def apply_buoyancy(self, state: PhysicsState, entity_density: float = 1.0) -> Vector2:
        """
        Apply buoyancy force based on density difference.
        F_buoy = ρ_fluid * V * g - ρ_entity * V * g
        """
        cell = self.get_cell(state.position.x, state.position.y)
        
        volume = (4/3) * math.pi * (state.radius ** 3)
        
        # Net buoyancy (positive = floats up)
        buoyancy = (cell.density - entity_density) * volume * 9.81
        
        return Vector2(0, -buoyancy)  # Negative Y is up
    
    def get_flow_field(self) -> List[dict]:
        """Get flow field data for visualization."""
        data = []
        for x in range(self.cells_x):
            for y in range(self.cells_y):
                cell = self.grid[x][y]
                data.append({
                    'x': x * self.cell_size + self.cell_size // 2,
                    'y': y * self.cell_size + self.cell_size // 2,
                    'vx': cell.velocity.x,
                    'vy': cell.velocity.y,
                    'density': cell.density
                })
        return data
