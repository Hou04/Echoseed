"""
ECHOSEED Neuroevolution System
Evolution of neural networks through genetic algorithms.
"""

import random
from dataclasses import dataclass, field
from typing import List, Tuple, Callable, Optional
from .neural import NeuralNetwork, AgentBrain


@dataclass
class Individual:
    """An individual in the neuroevolution population."""
    network: NeuralNetwork
    fitness: float = 0.0
    age: int = 0
    species_id: int = 0
    
    def evaluate(self, fitness_fn: Callable[[NeuralNetwork], float]) -> float:
        """Evaluate fitness using provided function."""
        self.fitness = fitness_fn(self.network)
        return self.fitness


@dataclass
class Species:
    """A species of similar neural networks."""
    id: int
    representative: NeuralNetwork
    members: List[Individual] = field(default_factory=list)
    best_fitness: float = 0.0
    generations_since_improvement: int = 0
    
    def distance(self, network: NeuralNetwork, threshold: float = 3.0) -> float:
        """Calculate genetic distance to species representative."""
        w1 = self.representative.get_weights_flat()
        w2 = network.get_weights_flat()
        
        if len(w1) != len(w2):
            return float('inf')
        
        total = sum(abs(a - b) for a, b in zip(w1, w2))
        return total / len(w1)
    
    def belongs(self, network: NeuralNetwork, threshold: float = 3.0) -> bool:
        """Check if network belongs to this species."""
        return self.distance(network) < threshold


class NEAT:
    """
    Simplified NEAT (NeuroEvolution of Augmenting Topologies).
    Evolves neural network structure and weights.
    """
    
    def __init__(
        self,
        population_size: int = 100,
        input_size: int = 8,
        output_size: int = 2,
        hidden_sizes: List[int] = None
    ):
        self.population_size = population_size
        self.input_size = input_size
        self.output_size = output_size
        self.hidden_sizes = hidden_sizes or [8]
        
        self.population: List[Individual] = []
        self.species: List[Species] = []
        self.generation = 0
        self.best_individual: Optional[Individual] = None
        self.species_counter = 0
        
        self._initialize_population()
    
    def _initialize_population(self) -> None:
        """Create initial population."""
        layer_sizes = [self.input_size] + self.hidden_sizes + [self.output_size]
        
        for _ in range(self.population_size):
            network = NeuralNetwork.create(layer_sizes)
            individual = Individual(network=network)
            self.population.append(individual)
    
    def evaluate(self, fitness_fn: Callable[[NeuralNetwork], float]) -> None:
        """Evaluate all individuals."""
        for individual in self.population:
            individual.evaluate(fitness_fn)
        
        # Track best
        best = max(self.population, key=lambda x: x.fitness)
        if self.best_individual is None or best.fitness > self.best_individual.fitness:
            self.best_individual = Individual(
                network=best.network.copy(),
                fitness=best.fitness
            )
    
    def speciate(self, distance_threshold: float = 3.0) -> None:
        """Divide population into species."""
        # Clear species members
        for species in self.species:
            species.members.clear()
        
        for individual in self.population:
            placed = False
            for species in self.species:
                if species.belongs(individual.network, distance_threshold):
                    species.members.append(individual)
                    individual.species_id = species.id
                    placed = True
                    break
            
            if not placed:
                # Create new species
                self.species_counter += 1
                new_species = Species(
                    id=self.species_counter,
                    representative=individual.network.copy()
                )
                new_species.members.append(individual)
                individual.species_id = new_species.id
                self.species.append(new_species)
        
        # Remove empty species
        self.species = [s for s in self.species if s.members]
        
        # Update representatives
        for species in self.species:
            if species.members:
                species.representative = random.choice(species.members).network.copy()
    
    def select_parents(self) -> List[Individual]:
        """Select parents using tournament selection."""
        parents = []
        
        for species in self.species:
            if not species.members:
                continue
            
            # Sort by fitness
            sorted_members = sorted(species.members, key=lambda x: x.fitness, reverse=True)
            
            # Keep top performers
            num_parents = max(1, len(sorted_members) // 2)
            parents.extend(sorted_members[:num_parents])
        
        return parents
    
    def crossover(self, parent1: Individual, parent2: Individual) -> NeuralNetwork:
        """Create offspring through crossover."""
        return parent1.network.crossover(parent2.network)
    
    def mutate(self, network: NeuralNetwork, rate: float = 0.3) -> NeuralNetwork:
        """Mutate a network."""
        return network.mutate(rate)
    
    def evolve(self, fitness_fn: Callable[[NeuralNetwork], float]) -> None:
        """Run one generation of evolution."""
        # Evaluate
        self.evaluate(fitness_fn)
        
        # Speciate
        self.speciate()
        
        # Select parents
        parents = self.select_parents()
        
        if not parents:
            return
        
        # Create next generation
        new_population = []
        
        # Elitism - keep best from each species
        for species in self.species:
            if species.members:
                best = max(species.members, key=lambda x: x.fitness)
                new_population.append(Individual(network=best.network.copy()))
        
        # Fill rest with offspring
        while len(new_population) < self.population_size:
            parent1 = random.choice(parents)
            parent2 = random.choice(parents)
            
            if random.random() < 0.75:
                offspring_network = self.crossover(parent1, parent2)
            else:
                offspring_network = parent1.network.copy()
            
            offspring_network = self.mutate(offspring_network)
            new_population.append(Individual(network=offspring_network))
        
        self.population = new_population
        self.generation += 1
    
    def get_best(self) -> Individual:
        """Get best individual."""
        return self.best_individual or max(self.population, key=lambda x: x.fitness)
    
    def get_stats(self) -> dict:
        """Get evolution statistics."""
        fitnesses = [i.fitness for i in self.population]
        return {
            'generation': self.generation,
            'species_count': len(self.species),
            'population_size': len(self.population),
            'best_fitness': max(fitnesses) if fitnesses else 0,
            'avg_fitness': sum(fitnesses) / len(fitnesses) if fitnesses else 0,
            'min_fitness': min(fitnesses) if fitnesses else 0
        }


class PopulationEvolver:
    """
    Evolve a population of agent brains.
    Higher-level interface for NEAT.
    """
    
    def __init__(self, population_size: int = 50):
        self.brains: List[AgentBrain] = []
        self.fitnesses: List[float] = []
        self.population_size = population_size
        self.generation = 0
        
        self._initialize()
    
    def _initialize(self) -> None:
        """Create initial brain population."""
        self.brains = [AgentBrain() for _ in range(self.population_size)]
        self.fitnesses = [0.0] * self.population_size
    
    def set_fitness(self, index: int, fitness: float) -> None:
        """Set fitness for a brain."""
        if 0 <= index < len(self.fitnesses):
            self.fitnesses[index] = fitness
    
    def get_brain(self, index: int) -> Optional[AgentBrain]:
        """Get brain by index."""
        if 0 <= index < len(self.brains):
            return self.brains[index]
        return None
    
    def evolve(self) -> None:
        """Evolve to next generation."""
        # Pair brains with fitness
        paired = list(zip(self.brains, self.fitnesses))
        paired.sort(key=lambda x: x[1], reverse=True)
        
        # Keep top 20%
        elite_count = max(2, self.population_size // 5)
        elites = [b for b, f in paired[:elite_count]]
        
        # Create new population
        new_brains = elites.copy()
        
        while len(new_brains) < self.population_size:
            parent1 = random.choice(elites)
            parent2 = random.choice(elites)
            
            if random.random() < 0.7:
                offspring = parent1.crossover(parent2)
            else:
                offspring = parent1.mutate()
            
            new_brains.append(offspring)
        
        self.brains = new_brains
        self.fitnesses = [0.0] * len(self.brains)
        self.generation += 1
    
    def get_best_brain(self) -> AgentBrain:
        """Get brain with highest fitness."""
        idx = self.fitnesses.index(max(self.fitnesses))
        return self.brains[idx]
