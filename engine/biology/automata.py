"""
ECHOSEED Cellular Automata System
Grid-based life simulation using automata rules.
"""

import random
from dataclasses import dataclass
from typing import List, Tuple, Dict, Optional, Callable
from enum import Enum


class CellState(Enum):
    """States for automata cells."""
    EMPTY = 0
    ALIVE = 1
    RESOURCE = 2
    OBSTACLE = 3
    WATER = 4
    VEGETATION = 5


@dataclass
class AutomataCell:
    """A cell in the automata grid."""
    state: CellState
    energy: float = 0.0
    age: int = 0
    species_id: str = ""
    
    def is_alive(self) -> bool:
        return self.state == CellState.ALIVE or self.state == CellState.VEGETATION


class AutomataRules:
    """
    Rules for cellular automata evolution.
    Supports Conway's Game of Life and custom ecological rules.
    """
    
    @staticmethod
    def count_neighbors(
        grid: List[List[AutomataCell]], 
        x: int, 
        y: int,
        state: CellState = CellState.ALIVE
    ) -> int:
        """Count neighbors with given state."""
        count = 0
        width = len(grid)
        height = len(grid[0]) if grid else 0
        
        for dx in [-1, 0, 1]:
            for dy in [-1, 0, 1]:
                if dx == 0 and dy == 0:
                    continue
                nx, ny = x + dx, y + dy
                if 0 <= nx < width and 0 <= ny < height:
                    if grid[nx][ny].state == state:
                        count += 1
        
        return count
    
    @staticmethod
    def conway_rule(cell: AutomataCell, neighbors: int) -> CellState:
        """Classic Conway's Game of Life rules."""
        if cell.state == CellState.ALIVE:
            # Survival: 2 or 3 neighbors
            if neighbors in [2, 3]:
                return CellState.ALIVE
            return CellState.EMPTY
        else:
            # Birth: exactly 3 neighbors
            if neighbors == 3:
                return CellState.ALIVE
            return CellState.EMPTY
    
    @staticmethod
    def ecological_rule(
        cell: AutomataCell, 
        alive_neighbors: int,
        resource_neighbors: int,
        water_neighbors: int
    ) -> Tuple[CellState, float]:
        """Ecological automata rules with energy."""
        new_state = cell.state
        new_energy = cell.energy
        
        if cell.state == CellState.ALIVE:
            # Consume energy
            new_energy -= 0.1
            
            # Gain energy from resources
            new_energy += resource_neighbors * 0.05
            
            # Reproduction
            if new_energy > 2.0 and alive_neighbors < 4:
                new_energy = 1.0  # Split energy
            
            # Death
            if new_energy <= 0 or alive_neighbors > 5:
                new_state = CellState.EMPTY
                new_energy = 0
        
        elif cell.state == CellState.EMPTY:
            # Birth from high neighbor energy
            if alive_neighbors >= 2 and alive_neighbors <= 3:
                if random.random() < 0.1:
                    new_state = CellState.ALIVE
                    new_energy = 1.0
        
        elif cell.state == CellState.VEGETATION:
            # Vegetation regeneration
            new_energy += 0.01 * (1 + water_neighbors * 0.5)
            new_energy = min(5.0, new_energy)
            
            # Consumed by life
            if alive_neighbors > 0:
                consumption = min(new_energy, alive_neighbors * 0.1)
                new_energy -= consumption
        
        return new_state, new_energy


class CellularAutomata:
    """
    Cellular automata simulation grid.
    Can run various rule sets including Game of Life and ecological models.
    """
    
    def __init__(self, width: int = 100, height: int = 100):
        self.width = width
        self.height = height
        self.grid: List[List[AutomataCell]] = []
        self.generation = 0
        self._initialize_grid()
    
    def _initialize_grid(self) -> None:
        """Create empty grid."""
        self.grid = []
        for x in range(self.width):
            column = []
            for y in range(self.height):
                column.append(AutomataCell(state=CellState.EMPTY))
            self.grid.append(column)
    
    def randomize(self, density: float = 0.3, state: CellState = CellState.ALIVE) -> None:
        """Randomly populate grid."""
        for x in range(self.width):
            for y in range(self.height):
                if random.random() < density:
                    self.grid[x][y] = AutomataCell(
                        state=state,
                        energy=1.0 if state == CellState.ALIVE else 0.0
                    )
    
    def set_cell(self, x: int, y: int, state: CellState, energy: float = 1.0) -> None:
        """Set a specific cell state."""
        if 0 <= x < self.width and 0 <= y < self.height:
            self.grid[x][y] = AutomataCell(state=state, energy=energy)
    
    def get_cell(self, x: int, y: int) -> Optional[AutomataCell]:
        """Get cell at position."""
        if 0 <= x < self.width and 0 <= y < self.height:
            return self.grid[x][y]
        return None
    
    def step_conway(self) -> None:
        """Advance one generation using Conway's rules."""
        new_grid = [[AutomataCell(CellState.EMPTY) for _ in range(self.height)] 
                    for _ in range(self.width)]
        
        for x in range(self.width):
            for y in range(self.height):
                cell = self.grid[x][y]
                neighbors = AutomataRules.count_neighbors(self.grid, x, y)
                new_state = AutomataRules.conway_rule(cell, neighbors)
                new_grid[x][y] = AutomataCell(
                    state=new_state,
                    age=cell.age + 1 if new_state == CellState.ALIVE else 0
                )
        
        self.grid = new_grid
        self.generation += 1
    
    def step_ecological(self) -> None:
        """Advance one generation using ecological rules."""
        new_grid = [[AutomataCell(CellState.EMPTY) for _ in range(self.height)] 
                    for _ in range(self.width)]
        
        for x in range(self.width):
            for y in range(self.height):
                cell = self.grid[x][y]
                alive_neighbors = AutomataRules.count_neighbors(
                    self.grid, x, y, CellState.ALIVE
                )
                resource_neighbors = AutomataRules.count_neighbors(
                    self.grid, x, y, CellState.RESOURCE
                )
                water_neighbors = AutomataRules.count_neighbors(
                    self.grid, x, y, CellState.WATER
                )
                
                new_state, new_energy = AutomataRules.ecological_rule(
                    cell, alive_neighbors, resource_neighbors, water_neighbors
                )
                
                new_grid[x][y] = AutomataCell(
                    state=new_state,
                    energy=new_energy,
                    age=cell.age + 1 if new_state == cell.state else 0
                )
        
        self.grid = new_grid
        self.generation += 1
    
    def count_cells(self, state: CellState = CellState.ALIVE) -> int:
        """Count cells with given state."""
        return sum(
            1 for x in range(self.width) for y in range(self.height)
            if self.grid[x][y].state == state
        )
    
    def get_density(self, state: CellState = CellState.ALIVE) -> float:
        """Get density of cells with given state."""
        return self.count_cells(state) / (self.width * self.height)
    
    def add_pattern(
        self, 
        pattern: List[Tuple[int, int]], 
        offset_x: int = 0, 
        offset_y: int = 0,
        state: CellState = CellState.ALIVE
    ) -> None:
        """Add a pattern to the grid."""
        for dx, dy in pattern:
            x, y = offset_x + dx, offset_y + dy
            self.set_cell(x, y, state)
    
    # Classic patterns
    @staticmethod
    def glider() -> List[Tuple[int, int]]:
        """Classic glider pattern."""
        return [(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)]
    
    @staticmethod
    def blinker() -> List[Tuple[int, int]]:
        """Classic blinker oscillator."""
        return [(0, 0), (1, 0), (2, 0)]
    
    @staticmethod
    def block() -> List[Tuple[int, int]]:
        """Classic block still life."""
        return [(0, 0), (1, 0), (0, 1), (1, 1)]
    
    def export_state(self) -> Dict:
        """Export grid state for saving."""
        cells = []
        for x in range(self.width):
            for y in range(self.height):
                cell = self.grid[x][y]
                if cell.state != CellState.EMPTY:
                    cells.append({
                        'x': x,
                        'y': y,
                        'state': cell.state.value,
                        'energy': cell.energy,
                        'age': cell.age
                    })
        
        return {
            'width': self.width,
            'height': self.height,
            'generation': self.generation,
            'cells': cells
        }
    
    def import_state(self, data: Dict) -> None:
        """Import grid state."""
        self.width = data.get('width', self.width)
        self.height = data.get('height', self.height)
        self.generation = data.get('generation', 0)
        self._initialize_grid()
        
        for cell_data in data.get('cells', []):
            x = cell_data['x']
            y = cell_data['y']
            self.grid[x][y] = AutomataCell(
                state=CellState(cell_data['state']),
                energy=cell_data.get('energy', 0),
                age=cell_data.get('age', 0)
            )