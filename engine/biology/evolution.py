"""
ECHOSEED Evolution System
Natural selection, fitness evaluation, and evolutionary dynamics.
"""

import random
from dataclasses import dataclass
from typing import List, Dict, Tuple, Optional, Callable
from .genome import Genome


@dataclass
class FitnessMetrics:
    """Fitness evaluation results for an organism."""
    survival_score: float = 0.0
    reproduction_score: float = 0.0
    resource_efficiency: float = 0.0
    predation_success: float = 0.0
    social_score: float = 0.0
    total_fitness: float = 0.0
    
    def calculate_total(self, weights: Dict[str, float] = None) -> float:
        """Calculate weighted total fitness."""
        if weights is None:
            weights = {
                'survival': 0.3,
                'reproduction': 0.3,
                'efficiency': 0.2,
                'predation': 0.1,
                'social': 0.1
            }
        
        self.total_fitness = (
            self.survival_score * weights.get('survival', 0.3) +
            self.reproduction_score * weights.get('reproduction', 0.3) +
            self.resource_efficiency * weights.get('efficiency', 0.2) +
            self.predation_success * weights.get('predation', 0.1) +
            self.social_score * weights.get('social', 0.1)
        )
        return self.total_fitness


@dataclass
class EvolutionConfig:
    """Configuration for evolutionary parameters."""
    mutation_rate: float = 0.1
    genetic_drift: float = 0.05
    selection_pressure: float = 0.5
    reproduction_threshold: float = 150.0
    reproduction_cost: float = 100.0
    max_population: int = 500
    min_population: int = 5
    elitism_rate: float = 0.1


class NaturalSelection:
    """
    Natural selection engine.
    Evaluates fitness and selects organisms for reproduction.
    """
    
    def __init__(self, config: EvolutionConfig = None):
        self.config = config or EvolutionConfig()
    
    def evaluate_fitness(
        self, 
        genome: Genome,
        energy: float,
        age: int,
        offspring_count: int,
        kills: int = 0
    ) -> FitnessMetrics:
        """Evaluate fitness of an organism."""
        metrics = FitnessMetrics()
        
        # Survival score - based on energy and age
        metrics.survival_score = min(1.0, energy / 200) * min(1.0, age / 1000)
        
        # Reproduction score
        metrics.reproduction_score = min(1.0, offspring_count / 10)
        
        # Resource efficiency
        if age > 0:
            metrics.resource_efficiency = min(1.0, energy / (age * genome.metabolism_rate * 0.1 + 1))
        
        # Predation success (for carnivores)
        if genome.diet > 0.5 and age > 0:
            metrics.predation_success = min(1.0, kills / max(1, age / 100))
        else:
            metrics.predation_success = 0.5  # Neutral for herbivores
        
        # Social score (placeholder - can be expanded)
        metrics.social_score = 0.5
        
        metrics.calculate_total()
        return metrics
    
    def select_parents(
        self, 
        population: List[Tuple[Genome, float]]
    ) -> List[Genome]:
        """
        Select parents for next generation using tournament selection.
        population: List of (genome, fitness) tuples
        """
        if len(population) < 2:
            return [g for g, f in population]
        
        # Sort by fitness
        sorted_pop = sorted(population, key=lambda x: x[1], reverse=True)
        
        parents = []
        
        # Elitism - keep top performers
        elite_count = max(1, int(len(sorted_pop) * self.config.elitism_rate))
        for i in range(elite_count):
            parents.append(sorted_pop[i][0])
        
        # Tournament selection for rest
        while len(parents) < len(population):
            tournament_size = min(5, len(sorted_pop))
            tournament = random.sample(sorted_pop, tournament_size)
            winner = max(tournament, key=lambda x: x[1])
            parents.append(winner[0])
        
        return parents
    
    def reproduce(
        self, 
        parent1: Genome, 
        parent2: Optional[Genome] = None
    ) -> Genome:
        """Create offspring from one or two parents."""
        if parent2 is not None and random.random() < 0.7:
            # Sexual reproduction
            offspring = parent1.crossover(parent2)
        else:
            # Asexual reproduction
            offspring = Genome(
                speed_trait=parent1.speed_trait,
                sense_radius=parent1.sense_radius,
                metabolism_rate=parent1.metabolism_rate,
                diet=parent1.diet,
                brain=parent1.brain.mutate(0.1),
                generation=parent1.generation + 1
            )
        
        # Apply mutations
        offspring = offspring.mutate(
            self.config.mutation_rate,
            self.config.genetic_drift
        )
        
        return offspring
    
    def apply_genetic_drift(self, genomes: List[Genome]) -> List[Genome]:
        """Apply random genetic drift to population."""
        if len(genomes) < self.config.min_population:
            # Strong drift in small populations
            drift = self.config.genetic_drift * (self.config.min_population / len(genomes))
        else:
            drift = self.config.genetic_drift
        
        drifted = []
        for genome in genomes:
            if random.random() < drift:
                drifted.append(genome.mutate(drift, drift))
            else:
                drifted.append(genome)
        
        return drifted


class SpeciationTracker:
    """Track species formation and extinction."""
    
    def __init__(self, speciation_threshold: float = 2.0):
        self.speciation_threshold = speciation_threshold
        self.species_registry: Dict[str, List[Genome]] = {}
        self.extinction_history: List[Dict] = []
        self.speciation_history: List[Dict] = []
    
    def classify(self, genomes: List[Genome]) -> Dict[str, List[Genome]]:
        """Classify genomes into species."""
        self.species_registry.clear()
        
        for genome in genomes:
            species_id = genome.species_id
            if species_id not in self.species_registry:
                self.species_registry[species_id] = []
            self.species_registry[species_id].append(genome)
        
        return self.species_registry
    
    def detect_speciation(
        self, 
        genome: Genome, 
        parent_species: str
    ) -> bool:
        """Detect if a genome has speciated from its parent species."""
        if genome.species_id != parent_species:
            self.speciation_history.append({
                'new_species': genome.species_id,
                'parent_species': parent_species,
                'generation': genome.generation
            })
            return True
        return False
    
    def check_extinction(self, current_species: set) -> List[str]:
        """Check for extinct species."""
        previous = set(self.species_registry.keys())
        extinct = previous - current_species
        
        for species_id in extinct:
            self.extinction_history.append({
                'species_id': species_id,
                'final_count': len(self.species_registry.get(species_id, []))
            })
        
        return list(extinct)
    
    def get_species_count(self) -> int:
        """Get current number of species."""
        return len(self.species_registry)
    
    def get_species_diversity(self) -> float:
        """Calculate Shannon diversity index."""
        if not self.species_registry:
            return 0.0
        
        total = sum(len(v) for v in self.species_registry.values())
        if total == 0:
            return 0.0
        
        diversity = 0.0
        for species_genomes in self.species_registry.values():
            p = len(species_genomes) / total
            if p > 0:
                diversity -= p * (p and __import__('math').log(p))
        
        return diversity


class EvolutionEngine:
    """Main evolution engine combining all evolutionary systems."""
    
    def __init__(self, config: EvolutionConfig = None):
        self.config = config or EvolutionConfig()
        self.selection = NaturalSelection(self.config)
        self.speciation = SpeciationTracker()
        self.generation = 0
    
    def step(
        self, 
        population: List[Tuple[Genome, float, int, int, int]]
    ) -> List[Genome]:
        """
        Run one generation step.
        population: List of (genome, energy, age, offspring, kills) tuples
        """
        if not population:
            return []
        
        # Evaluate fitness
        evaluated = []
        for genome, energy, age, offspring, kills in population:
            metrics = self.selection.evaluate_fitness(
                genome, energy, age, offspring, kills
            )
            evaluated.append((genome, metrics.total_fitness))
        
        # Selection
        parents = self.selection.select_parents(evaluated)
        
        # Reproduction
        new_generation = []
        while len(new_generation) < len(population):
            parent1 = random.choice(parents)
            parent2 = random.choice(parents) if len(parents) > 1 else None
            offspring = self.selection.reproduce(parent1, parent2)
            new_generation.append(offspring)
        
        # Apply genetic drift
        new_generation = self.selection.apply_genetic_drift(new_generation)
        
        # Track speciation
        self.speciation.classify(new_generation)
        
        self.generation += 1
        return new_generation