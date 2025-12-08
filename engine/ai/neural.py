"""
ECHOSEED Neural Network System
Simple neural networks for agent behavior and learning.
"""

import math
import random
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Callable


def sigmoid(x: float) -> float:
    """Sigmoid activation function."""
    try:
        return 1.0 / (1.0 + math.exp(-x))
    except OverflowError:
        return 0.0 if x < 0 else 1.0


def tanh(x: float) -> float:
    """Tanh activation function."""
    return math.tanh(x)


def relu(x: float) -> float:
    """ReLU activation function."""
    return max(0.0, x)


def leaky_relu(x: float, alpha: float = 0.01) -> float:
    """Leaky ReLU activation function."""
    return x if x > 0 else alpha * x


@dataclass
class Layer:
    """A neural network layer."""
    weights: List[List[float]]
    biases: List[float]
    activation: Callable[[float], float] = tanh
    
    @property
    def input_size(self) -> int:
        return len(self.weights[0]) if self.weights else 0
    
    @property
    def output_size(self) -> int:
        return len(self.weights)
    
    def forward(self, inputs: List[float]) -> List[float]:
        """Forward pass through layer."""
        outputs = []
        for i in range(len(self.weights)):
            total = self.biases[i]
            for j in range(len(inputs)):
                total += inputs[j] * self.weights[i][j]
            outputs.append(self.activation(total))
        return outputs
    
    def mutate(self, rate: float = 0.1, magnitude: float = 0.5) -> 'Layer':
        """Create mutated copy of layer."""
        new_weights = []
        for row in self.weights:
            new_row = []
            for w in row:
                if random.random() < rate:
                    w += (random.random() - 0.5) * magnitude
                new_row.append(w)
            new_weights.append(new_row)
        
        new_biases = []
        for b in self.biases:
            if random.random() < rate:
                b += (random.random() - 0.5) * magnitude
            new_biases.append(b)
        
        return Layer(new_weights, new_biases, self.activation)


@dataclass
class NeuralNetwork:
    """
    Simple feedforward neural network.
    Used for agent behavior and decision-making.
    """
    layers: List[Layer] = field(default_factory=list)
    
    @classmethod
    def create(
        cls, 
        layer_sizes: List[int],
        activation: Callable[[float], float] = tanh
    ) -> 'NeuralNetwork':
        """Create a new neural network with random weights."""
        layers = []
        for i in range(len(layer_sizes) - 1):
            input_size = layer_sizes[i]
            output_size = layer_sizes[i + 1]
            
            # Xavier initialization
            scale = math.sqrt(2.0 / (input_size + output_size))
            
            weights = [
                [(random.random() - 0.5) * 2 * scale for _ in range(input_size)]
                for _ in range(output_size)
            ]
            biases = [0.0 for _ in range(output_size)]
            
            layers.append(Layer(weights, biases, activation))
        
        return cls(layers=layers)
    
    def forward(self, inputs: List[float]) -> List[float]:
        """Forward pass through network."""
        current = inputs
        for layer in self.layers:
            current = layer.forward(current)
        return current
    
    def predict(self, inputs: List[float]) -> int:
        """Get prediction (index of max output)."""
        outputs = self.forward(inputs)
        return outputs.index(max(outputs))
    
    def mutate(self, rate: float = 0.1, magnitude: float = 0.5) -> 'NeuralNetwork':
        """Create mutated copy of network."""
        new_layers = [layer.mutate(rate, magnitude) for layer in self.layers]
        return NeuralNetwork(layers=new_layers)
    
    def crossover(self, other: 'NeuralNetwork') -> 'NeuralNetwork':
        """Create offspring by crossover."""
        new_layers = []
        for l1, l2 in zip(self.layers, other.layers):
            # Randomly select weights from each parent
            new_weights = []
            for w1_row, w2_row in zip(l1.weights, l2.weights):
                new_row = []
                for w1, w2 in zip(w1_row, w2_row):
                    new_row.append(w1 if random.random() < 0.5 else w2)
                new_weights.append(new_row)
            
            new_biases = []
            for b1, b2 in zip(l1.biases, l2.biases):
                new_biases.append(b1 if random.random() < 0.5 else b2)
            
            new_layers.append(Layer(new_weights, new_biases, l1.activation))
        
        return NeuralNetwork(layers=new_layers)
    
    def get_weights_flat(self) -> List[float]:
        """Get all weights as flat list."""
        weights = []
        for layer in self.layers:
            for row in layer.weights:
                weights.extend(row)
            weights.extend(layer.biases)
        return weights
    
    def set_weights_flat(self, weights: List[float]) -> None:
        """Set weights from flat list."""
        idx = 0
        for layer in self.layers:
            for i in range(len(layer.weights)):
                for j in range(len(layer.weights[i])):
                    layer.weights[i][j] = weights[idx]
                    idx += 1
            for i in range(len(layer.biases)):
                layer.biases[i] = weights[idx]
                idx += 1
    
    def weight_count(self) -> int:
        """Count total weights and biases."""
        count = 0
        for layer in self.layers:
            count += len(layer.weights) * len(layer.weights[0]) if layer.weights else 0
            count += len(layer.biases)
        return count
    
    def copy(self) -> 'NeuralNetwork':
        """Create deep copy of network."""
        new_layers = []
        for layer in self.layers:
            new_weights = [[w for w in row] for row in layer.weights]
            new_biases = [b for b in layer.biases]
            new_layers.append(Layer(new_weights, new_biases, layer.activation))
        return NeuralNetwork(layers=new_layers)


class AgentBrain:
    """
    Neural network brain for agents.
    Specialized for ECHOSEED agent decision-making.
    """
    
    # Input indices
    FOOD_DIR_X = 0
    FOOD_DIR_Y = 1
    FOOD_NEAR = 2
    THREAT_DIR_X = 3
    THREAT_DIR_Y = 4
    ENERGY = 5
    DENSITY = 6
    TIME = 7
    
    def __init__(
        self, 
        hidden_size: int = 8,
        input_size: int = 8,
        output_size: int = 2  # thrust, turn
    ):
        self.network = NeuralNetwork.create([input_size, hidden_size, output_size])
    
    def think(
        self,
        food_dir: Tuple[float, float],
        food_near: bool,
        threat_dir: Tuple[float, float],
        energy: float,
        density: float,
        time_input: float
    ) -> Tuple[float, float]:
        """Process inputs and return thrust and turn."""
        inputs = [
            food_dir[0],
            food_dir[1],
            1.0 if food_near else 0.0,
            threat_dir[0],
            threat_dir[1],
            energy,
            density,
            time_input
        ]
        
        outputs = self.network.forward(inputs)
        return outputs[0], outputs[1] if len(outputs) > 1 else 0.0
    
    def mutate(self, rate: float = 0.1) -> 'AgentBrain':
        """Create mutated copy."""
        new_brain = AgentBrain()
        new_brain.network = self.network.mutate(rate)
        return new_brain
    
    def crossover(self, other: 'AgentBrain') -> 'AgentBrain':
        """Create offspring brain."""
        new_brain = AgentBrain()
        new_brain.network = self.network.crossover(other.network)
        return new_brain
    
    def get_weights(self) -> List[float]:
        """Get all weights."""
        return self.network.get_weights_flat()
    
    def set_weights(self, weights: List[float]) -> None:
        """Set weights."""
        self.network.set_weights_flat(weights)