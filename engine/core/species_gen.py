"""
ECHOSEED Species Generator
Procedural generation of diverse species.
"""

import random
import math
from dataclasses import dataclass
from typing import List, Dict, Optional, Tuple
from ..biology import Genome


@dataclass
class SpeciesTemplate:
    """Template for generating a species."""
    name: str
    diet_range: Tuple[float, float]  # (min, max) diet value
    speed_range: Tuple[float, float]
    sense_range: Tuple[float, float]
    metabolism_range: Tuple[float, float]
    color_hue: float  # Base hue for this species
    population_target: int
    
    def generate_genome(self) -> Genome:
        """Generate a random genome based on template."""
        return Genome(
            speed_trait=random.uniform(*self.speed_range),
            sense_radius=random.uniform(*self.sense_range),
            metabolism_rate=random.uniform(*self.metabolism_range),
            diet=random.uniform(*self.diet_range)
        )


# Predefined species templates
SPECIES_TEMPLATES = {
    'herbivore_swift': SpeciesTemplate(
        name="Swift Grazer",
        diet_range=(0.0, 0.3),
        speed_range=(1.2, 1.8),
        sense_range=(80, 120),
        metabolism_range=(0.08, 0.12),
        color_hue=120,  # Green
        population_target=30
    ),
    'herbivore_tank': SpeciesTemplate(
        name="Tank Grazer",
        diet_range=(0.0, 0.2),
        speed_range=(0.5, 0.8),
        sense_range=(40, 60),
        metabolism_range=(0.04, 0.08),
        color_hue=90,  # Yellow-green
        population_target=20
    ),
    'omnivore': SpeciesTemplate(
        name="Opportunist",
        diet_range=(0.3, 0.6),
        speed_range=(0.8, 1.2),
        sense_range=(100, 150),
        metabolism_range=(0.1, 0.15),
        color_hue=30,  # Orange
        population_target=15
    ),
    'predator_ambush': SpeciesTemplate(
        name="Ambush Predator",
        diet_range=(0.7, 1.0),
        speed_range=(0.4, 0.7),
        sense_range=(150, 200),
        metabolism_range=(0.05, 0.08),
        color_hue=0,  # Red
        population_target=8
    ),
    'predator_pursuit': SpeciesTemplate(
        name="Pursuit Predator",
        diet_range=(0.8, 1.0),
        speed_range=(1.5, 2.0),
        sense_range=(120, 160),
        metabolism_range=(0.15, 0.2),
        color_hue=330,  # Magenta
        population_target=5
    ),
    'scavenger': SpeciesTemplate(
        name="Scavenger",
        diet_range=(0.4, 0.7),
        speed_range=(0.6, 0.9),
        sense_range=(180, 220),
        metabolism_range=(0.06, 0.09),
        color_hue=45,  # Brown
        population_target=10
    )
}


class SpeciesGenerator:
    """
    Generate diverse species for ecosystem initialization.
    """
    
    def __init__(self, seed: int = None):
        self.seed = seed
        if seed is not None:
            random.seed(seed)
    
    def generate_balanced_ecosystem(
        self, 
        total_population: int = 100
    ) -> List[Genome]:
        """Generate a balanced ecosystem mix."""
        genomes = []
        
        # Calculate proportions
        templates = [
            ('herbivore_swift', 0.30),
            ('herbivore_tank', 0.20),
            ('omnivore', 0.20),
            ('predator_ambush', 0.15),
            ('predator_pursuit', 0.10),
            ('scavenger', 0.05)
        ]
        
        for template_name, proportion in templates:
            template = SPECIES_TEMPLATES[template_name]
            count = int(total_population * proportion)
            
            for _ in range(max(1, count)):
                genomes.append(template.generate_genome())
        
        return genomes
    
    def generate_custom_species(
        self,
        diet: float,
        speed: float,
        sense: float,
        metabolism: float,
        count: int = 10
    ) -> List[Genome]:
        """Generate a custom species population."""
        base_genome = Genome(
            speed_trait=speed,
            sense_radius=sense,
            metabolism_rate=metabolism,
            diet=diet
        )
        
        # Create population with small variations
        genomes = [base_genome]
        for _ in range(count - 1):
            genomes.append(base_genome.mutate(0.05, 0.02))
        
        return genomes
    
    def generate_random_species(
        self, 
        count: int = 20
    ) -> List[Genome]:
        """Generate purely random species."""
        return [Genome.random() for _ in range(count)]
    
    def generate_predator_prey(
        self,
        prey_count: int = 50,
        predator_count: int = 10
    ) -> List[Genome]:
        """Generate a simple predator-prey ecosystem."""
        genomes = []
        
        # Prey
        prey_template = SPECIES_TEMPLATES['herbivore_swift']
        for _ in range(prey_count):
            genomes.append(prey_template.generate_genome())
        
        # Predators
        pred_template = SPECIES_TEMPLATES['predator_pursuit']
        for _ in range(predator_count):
            genomes.append(pred_template.generate_genome())
        
        return genomes
    
    def evolve_species(
        self, 
        ancestor: Genome, 
        generations: int = 10,
        population_per_gen: int = 20
    ) -> List[Genome]:
        """Simulate evolution from a single ancestor."""
        current_gen = [ancestor]
        
        for _ in range(generations):
            next_gen = []
            for parent in current_gen:
                # Each parent produces offspring
                for _ in range(population_per_gen // len(current_gen) + 1):
                    offspring = parent.mutate(0.15, 0.1)
                    next_gen.append(offspring)
            
            # Some random selection
            if len(next_gen) > population_per_gen:
                next_gen = random.sample(next_gen, population_per_gen)
            
            current_gen = next_gen
        
        return current_gen
    
    def get_template(self, name: str) -> Optional[SpeciesTemplate]:
        """Get a species template by name."""
        return SPECIES_TEMPLATES.get(name)
    
    def list_templates(self) -> List[str]:
        """Get list of available template names."""
        return list(SPECIES_TEMPLATES.keys())


def create_ecosystem(
    preset: str = 'balanced',
    population: int = 100,
    seed: int = None
) -> List[Genome]:
    """
    Convenience function to create an ecosystem.
    
    Presets:
    - balanced: Mix of all species types
    - predator_prey: Simple predator-prey dynamic
    - herbivore_only: Only plant eaters
    - random: Fully random species
    """
    generator = SpeciesGenerator(seed)
    
    if preset == 'balanced':
        return generator.generate_balanced_ecosystem(population)
    elif preset == 'predator_prey':
        return generator.generate_predator_prey(
            prey_count=int(population * 0.8),
            predator_count=int(population * 0.2)
        )
    elif preset == 'herbivore_only':
        template = SPECIES_TEMPLATES['herbivore_swift']
        return [template.generate_genome() for _ in range(population)]
    else:
        return generator.generate_random_species(population)
