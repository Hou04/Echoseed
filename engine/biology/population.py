"""
ECHOSEED Population Dynamics
Population tracking, demographics, and ecosystem statistics.
"""

import math
from dataclasses import dataclass, field
from typing import List, Dict, Set, Tuple, Optional
from collections import defaultdict
from .genome import Genome


@dataclass
class PopulationStats:
    """Statistics for a population or species."""
    count: int = 0
    avg_energy: float = 0.0
    avg_age: float = 0.0
    avg_fitness: float = 0.0
    birth_rate: float = 0.0
    death_rate: float = 0.0
    growth_rate: float = 0.0
    extinction_risk: float = 0.0


@dataclass
class SpeciesRecord:
    """Record for tracking a species over time."""
    species_id: str
    first_seen: int = 0
    last_seen: int = 0
    peak_population: int = 0
    total_members: int = 0
    current_population: int = 0
    is_extinct: bool = False
    derived_from: Optional[str] = None
    
    def update(self, tick: int, population: int) -> None:
        """Update species record."""
        self.last_seen = tick
        self.current_population = population
        self.total_members += population
        if population > self.peak_population:
            self.peak_population = population


class PopulationTracker:
    """
    Track population dynamics over time.
    Provides ecosystem-level statistics.
    """
    
    def __init__(self, history_length: int = 1000):
        self.history_length = history_length
        self.tick = 0
        
        # Population history
        self.total_history: List[int] = []
        self.species_history: Dict[str, List[int]] = defaultdict(list)
        
        # Species records
        self.species_records: Dict[str, SpeciesRecord] = {}
        
        # Birth/death tracking
        self.births_this_tick = 0
        self.deaths_this_tick = 0
        self.births_history: List[int] = []
        self.deaths_history: List[int] = []
    
    def update(
        self, 
        genomes: List[Genome],
        energies: List[float],
        ages: List[int],
        tick: int
    ) -> PopulationStats:
        """Update population tracking with current state."""
        self.tick = tick
        
        # Group by species
        species_counts: Dict[str, int] = defaultdict(int)
        species_energies: Dict[str, List[float]] = defaultdict(list)
        species_ages: Dict[str, List[int]] = defaultdict(list)
        
        for genome, energy, age in zip(genomes, energies, ages):
            species_id = genome.species_id
            species_counts[species_id] += 1
            species_energies[species_id].append(energy)
            species_ages[species_id].append(age)
        
        # Update species records
        seen_species = set()
        for species_id, count in species_counts.items():
            seen_species.add(species_id)
            
            if species_id not in self.species_records:
                self.species_records[species_id] = SpeciesRecord(
                    species_id=species_id,
                    first_seen=tick
                )
            
            self.species_records[species_id].update(tick, count)
            
            # Update history
            self.species_history[species_id].append(count)
            if len(self.species_history[species_id]) > self.history_length:
                self.species_history[species_id].pop(0)
        
        # Mark extinct species
        for species_id, record in self.species_records.items():
            if species_id not in seen_species and not record.is_extinct:
                record.is_extinct = True
                record.current_population = 0
        
        # Update total history
        total_pop = len(genomes)
        self.total_history.append(total_pop)
        if len(self.total_history) > self.history_length:
            self.total_history.pop(0)
        
        # Calculate overall stats
        stats = self._calculate_stats(genomes, energies, ages)
        
        # Reset tick counters
        self.births_history.append(self.births_this_tick)
        self.deaths_history.append(self.deaths_this_tick)
        if len(self.births_history) > self.history_length:
            self.births_history.pop(0)
            self.deaths_history.pop(0)
        self.births_this_tick = 0
        self.deaths_this_tick = 0
        
        return stats
    
    def _calculate_stats(
        self, 
        genomes: List[Genome],
        energies: List[float],
        ages: List[int]
    ) -> PopulationStats:
        """Calculate population statistics."""
        if not genomes:
            return PopulationStats()
        
        stats = PopulationStats()
        stats.count = len(genomes)
        stats.avg_energy = sum(energies) / len(energies)
        stats.avg_age = sum(ages) / len(ages)
        
        # Calculate birth/death rates
        if len(self.total_history) >= 2:
            prev_pop = self.total_history[-2]
            births = sum(self.births_history[-10:]) if self.births_history else 0
            deaths = sum(self.deaths_history[-10:]) if self.deaths_history else 0
            
            if prev_pop > 0:
                stats.birth_rate = births / (prev_pop * max(1, len(self.births_history[-10:])))
                stats.death_rate = deaths / (prev_pop * max(1, len(self.deaths_history[-10:])))
                stats.growth_rate = stats.birth_rate - stats.death_rate
        
        # Calculate extinction risk
        if stats.count < 50:
            stats.extinction_risk = (50 - stats.count) / 50
        
        return stats
    
    def record_birth(self, parent_species: str, offspring_species: str) -> None:
        """Record a birth event."""
        self.births_this_tick += 1
        
        if offspring_species != parent_species:
            # New species emerged
            if offspring_species not in self.species_records:
                self.species_records[offspring_species] = SpeciesRecord(
                    species_id=offspring_species,
                    first_seen=self.tick,
                    derived_from=parent_species
                )
    
    def record_death(self, species_id: str) -> None:
        """Record a death event."""
        self.deaths_this_tick += 1
    
    def get_species_stats(self, species_id: str) -> Optional[PopulationStats]:
        """Get statistics for a specific species."""
        if species_id not in self.species_records:
            return None
        
        record = self.species_records[species_id]
        history = self.species_history.get(species_id, [])
        
        stats = PopulationStats()
        stats.count = record.current_population
        
        if len(history) >= 2:
            prev = history[-2] if len(history) >= 2 else history[0]
            if prev > 0:
                change = (stats.count - prev) / prev
                stats.growth_rate = change
        
        if stats.count < 5:
            stats.extinction_risk = 1.0 - (stats.count / 5)
        
        return stats
    
    def get_biodiversity_index(self) -> float:
        """Calculate Shannon diversity index."""
        total = sum(
            r.current_population 
            for r in self.species_records.values() 
            if not r.is_extinct
        )
        
        if total == 0:
            return 0.0
        
        diversity = 0.0
        for record in self.species_records.values():
            if record.is_extinct or record.current_population == 0:
                continue
            p = record.current_population / total
            if p > 0:
                diversity -= p * math.log(p)
        
        return diversity
    
    def get_active_species(self) -> List[str]:
        """Get list of non-extinct species."""
        return [
            species_id 
            for species_id, record in self.species_records.items()
            if not record.is_extinct and record.current_population > 0
        ]
    
    def get_extinction_events(self, since_tick: int = 0) -> List[SpeciesRecord]:
        """Get species that went extinct since a given tick."""
        return [
            record for record in self.species_records.values()
            if record.is_extinct and record.last_seen >= since_tick
        ]
    
    def get_speciation_events(self, since_tick: int = 0) -> List[SpeciesRecord]:
        """Get new species that emerged since a given tick."""
        return [
            record for record in self.species_records.values()
            if record.first_seen >= since_tick and not record.is_extinct
        ]
    
    def get_population_trend(self, window: int = 100) -> str:
        """Get population trend (growing, stable, declining)."""
        if len(self.total_history) < window:
            return "unknown"
        
        recent = self.total_history[-window:]
        first_half = sum(recent[:window//2]) / (window // 2)
        second_half = sum(recent[window//2:]) / (window // 2)
        
        change = (second_half - first_half) / max(1, first_half)
        
        if change > 0.1:
            return "growing"
        elif change < -0.1:
            return "declining"
        else:
            return "stable"
    
    def export_data(self) -> Dict:
        """Export population data for analysis."""
        return {
            'tick': self.tick,
            'total_history': self.total_history,
            'species_count': len(self.get_active_species()),
            'biodiversity': self.get_biodiversity_index(),
            'trend': self.get_population_trend(),
            'species_records': {
                species_id: {
                    'first_seen': r.first_seen,
                    'last_seen': r.last_seen,
                    'peak': r.peak_population,
                    'current': r.current_population,
                    'extinct': r.is_extinct
                }
                for species_id, r in self.species_records.items()
            }
        }
