"""
ECHOSEED AI Package
Artificial intelligence systems for agent behavior and learning.
"""

from .neural import (
    NeuralNetwork,
    Layer,
    AgentBrain,
    sigmoid,
    tanh,
    relu
)

from .neuroevolution import (
    Individual,
    Species,
    NEAT,
    PopulationEvolver
)

from .rl import (
    QLearning,
    PolicyGradient,
    ReplayBuffer,
    MultiAgentRL,
    Experience
)

__all__ = [
    # Neural
    'NeuralNetwork', 'Layer', 'AgentBrain',
    'sigmoid', 'tanh', 'relu',
    # Neuroevolution
    'Individual', 'Species', 'NEAT', 'PopulationEvolver',
    # RL
    'QLearning', 'PolicyGradient', 'ReplayBuffer', 
    'MultiAgentRL', 'Experience'
]