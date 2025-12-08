"""
ECHOSEED Genome System
Genetic representation, mutation, and inheritance for digital organisms.
"""

import random
import math
import hashlib
from dataclasses import dataclass, field
from typing import List, Dict, Tuple, Optional
from copy import deepcopy


@dataclass
class Brain:
    """Neural network weights for agent behavior."""
    weights: List[float] = field(default_factory=list)
    
    def __post_init__(self):
        if not self.weights:
            # Initialize with 8 random weights for simple neural net
            self.weights = [(random.random() * 2) - 1 for _ in range(8)]
    
    def mutate(self, rate: float = 0.1, magnitude: float = 0.5) -> 'Brain':
        """Create mutated copy of brain weights."""
        new_weights = []
        for w in self.weights:
            if random.random() < rate:
                w += (random.random() - 0.5) * magnitude
                w = max(-2.0, min(2.0, w))  # Clamp
            new_weights.append(w)
        return Brain(weights=new_weights)
    
    def crossover(self, other: 'Brain') -> 'Brain':
        """Create offspring brain by crossover."""
        new_weights = []
        for i in range(len(self.weights)):
            if random.random() < 0.5:
                new_weights.append(self.weights[i])
            else:
                new_weights.append(other.weights[i])
        return Brain(weights=new_weights)


@dataclass
class Genome:
    """Complete genetic profile of a digital organism."""
    species_id: str = ""
    speed_trait: float = 1.0
    sense_radius: float = 100.0
    metabolism_rate: float = 0.1
    diet: float = 0.5  # 0 = herbivore, 1 = carnivore
    color: str = "#00FF00"
    brain: Brain = field(default_factory=Brain)
    generation: int = 0
    
    def __post_init__(self):
        if not self.species_id:
            self.species_id = self._calculate_species_id()
        if self.color == "#00FF00":
            self.color = self._calculate_color()
    
    def _calculate_species_id(self) -> str:
        """Calculate species ID from genetic signature."""
        # Quantize traits for species grouping
        def quantize(n: float) -> str:
            return f"{round(n * 2) / 2:.1f}"
        
        signature = (
            ",".join(quantize(w) for w in self.brain.weights) +
            f"|{quantize(self.speed_trait)}" +
            f"|{quantize(self.diet)}"
        )
        
        # Hash the signature
        hash_obj = hashlib.md5(signature.encode())
        hash_hex = hash_obj.hexdigest()[:4].upper()
        return f"SPC-{hash_hex}"
    
    def _calculate_color(self) -> str:
        """Calculate phenotypic color from genome."""
        # Sum brain weights for color determination
        thrust_sum = sum(self.brain.weights[:4])
        turn_sum = sum(self.brain.weights[4:8])
        
        # Map to hue
        angle = math.atan2(turn_sum, thrust_sum)
        hue = (angle * 180 / math.pi)
        if hue < 0:
            hue += 360
        
        # Diet affects hue
        if self.diet > 0.6:
            hue = 0 + (hue * 0.2)  # Red-ish for carnivores
        else:
            hue = 120 + (hue * 0.2)  # Green-ish for herbivores
        
        # Convert HSL to hex (simplified)
        return self._hsl_to_hex(hue, 70, 50)
    
    def _hsl_to_hex(self, h: float, s: float, l: float) -> str:
        """Convert HSL to hex color."""
        h /= 360
        s /= 100
        l /= 100
        
        if s == 0:
            r = g = b = l
        else:
            def hue_to_rgb(p, q, t):
                if t < 0: t += 1
                if t > 1: t -= 1
                if t < 1/6: return p + (q - p) * 6 * t
                if t < 1/2: return q
                if t < 2/3: return p + (q - p) * (2/3 - t) * 6
                return p
            
            q = l * (1 + s) if l < 0.5 else l + s - l * s
            p = 2 * l - q
            r = hue_to_rgb(p, q, h + 1/3)
            g = hue_to_rgb(p, q, h)
            b = hue_to_rgb(p, q, h - 1/3)
        
        return f"#{int(r*255):02x}{int(g*255):02x}{int(b*255):02x}"
    
    def mutate(self, mutation_rate: float = 0.1, drift: float = 0.0) -> 'Genome':
        """Create mutated offspring genome."""
        new_genome = Genome(
            species_id="",  # Will be recalculated
            speed_trait=self._mutate_trait(self.speed_trait, mutation_rate, drift),
            sense_radius=self._mutate_trait(self.sense_radius, mutation_rate * 10, drift * 5),
            metabolism_rate=self._mutate_trait(self.metabolism_rate, mutation_rate * 0.1, drift * 0.1),
            diet=max(0, min(1, self._mutate_trait(self.diet, mutation_rate, drift))),
            brain=self.brain.mutate(mutation_rate),
            generation=self.generation + 1
        )
        return new_genome
    
    def _mutate_trait(self, value: float, rate: float, drift: float) -> float:
        """Mutate a single trait value."""
        new_value = value
        if random.random() < rate:
            new_value += (random.random() - 0.5) * rate
        if drift > 0:
            new_value += (random.random() - 0.5) * drift
        return abs(new_value)
    
    def crossover(self, other: 'Genome') -> 'Genome':
        """Sexual reproduction - combine two genomes."""
        return Genome(
            species_id="",
            speed_trait=(self.speed_trait + other.speed_trait) / 2,
            sense_radius=(self.sense_radius + other.sense_radius) / 2,
            metabolism_rate=(self.metabolism_rate + other.metabolism_rate) / 2,
            diet=(self.diet + other.diet) / 2,
            brain=self.brain.crossover(other.brain),
            generation=max(self.generation, other.generation) + 1
        )
    
    def genetic_distance(self, other: 'Genome') -> float:
        """Calculate genetic distance to another genome."""
        distance = 0.0
        
        # Trait differences
        distance += abs(self.speed_trait - other.speed_trait)
        distance += abs(self.sense_radius - other.sense_radius) / 100
        distance += abs(self.diet - other.diet)
        
        # Brain weight differences
        for w1, w2 in zip(self.brain.weights, other.brain.weights):
            distance += abs(w1 - w2)
        
        return distance
    
    def is_same_species(self, other: 'Genome', threshold: float = 2.0) -> bool:
        """Check if two genomes belong to same species."""
        return self.genetic_distance(other) < threshold
    
    def to_dict(self) -> Dict:
        """Serialize genome to dictionary."""
        return {
            'species_id': self.species_id,
            'speed_trait': self.speed_trait,
            'sense_radius': self.sense_radius,
            'metabolism_rate': self.metabolism_rate,
            'diet': self.diet,
            'color': self.color,
            'brain_weights': self.brain.weights,
            'generation': self.generation
        }
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'Genome':
        """Deserialize genome from dictionary."""
        return cls(
            species_id=data.get('species_id', ''),
            speed_trait=data.get('speed_trait', 1.0),
            sense_radius=data.get('sense_radius', 100.0),
            metabolism_rate=data.get('metabolism_rate', 0.1),
            diet=data.get('diet', 0.5),
            brain=Brain(weights=data.get('brain_weights', [])),
            generation=data.get('generation', 0)
        )
    
    @classmethod
    def random(cls) -> 'Genome':
        """Create a random genome."""
        return cls(
            speed_trait=0.5 + random.random(),
            sense_radius=50 + random.random() * 100,
            metabolism_rate=0.05 + random.random() * 0.15,
            diet=random.random(),
            brain=Brain()
        )


def create_species_cluster(base_genome: Genome, count: int, variation: float = 0.1) -> List[Genome]:
    """Create a cluster of similar genomes (a species population)."""
    genomes = [base_genome]
    for _ in range(count - 1):
        genomes.append(base_genome.mutate(variation, variation / 2))
    return genomes
