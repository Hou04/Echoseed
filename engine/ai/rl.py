"""
ECHOSEED Reinforcement Learning System
Q-learning and policy gradient methods for agent learning.
"""

import random
import math
from dataclasses import dataclass, field
from typing import List, Tuple, Dict, Optional
from collections import defaultdict


@dataclass
class Experience:
    """A single experience tuple for replay."""
    state: Tuple
    action: int
    reward: float
    next_state: Tuple
    done: bool


class QLearning:
    """
    Tabular Q-Learning for discrete state/action spaces.
    """
    
    def __init__(
        self,
        num_actions: int,
        learning_rate: float = 0.1,
        discount_factor: float = 0.99,
        epsilon: float = 1.0,
        epsilon_decay: float = 0.995,
        epsilon_min: float = 0.01
    ):
        self.num_actions = num_actions
        self.alpha = learning_rate
        self.gamma = discount_factor
        self.epsilon = epsilon
        self.epsilon_decay = epsilon_decay
        self.epsilon_min = epsilon_min
        
        # Q-table: state -> action values
        self.q_table: Dict[Tuple, List[float]] = defaultdict(
            lambda: [0.0] * num_actions
        )
    
    def discretize_state(self, continuous_state: List[float], bins: int = 10) -> Tuple:
        """Convert continuous state to discrete for tabular Q-learning."""
        return tuple(int(x * bins) for x in continuous_state)
    
    def select_action(self, state: Tuple, training: bool = True) -> int:
        """Select action using epsilon-greedy policy."""
        if training and random.random() < self.epsilon:
            return random.randint(0, self.num_actions - 1)
        
        q_values = self.q_table[state]
        max_q = max(q_values)
        # Break ties randomly
        max_actions = [i for i, q in enumerate(q_values) if q == max_q]
        return random.choice(max_actions)
    
    def update(
        self, 
        state: Tuple, 
        action: int, 
        reward: float, 
        next_state: Tuple, 
        done: bool
    ) -> float:
        """Update Q-value using Bellman equation."""
        current_q = self.q_table[state][action]
        
        if done:
            target = reward
        else:
            target = reward + self.gamma * max(self.q_table[next_state])
        
        # Q-learning update
        new_q = current_q + self.alpha * (target - current_q)
        self.q_table[state][action] = new_q
        
        # Decay epsilon
        if self.epsilon > self.epsilon_min:
            self.epsilon *= self.epsilon_decay
        
        return abs(new_q - current_q)  # TD error
    
    def train_episode(
        self, 
        env_step_fn, 
        env_reset_fn,
        max_steps: int = 1000
    ) -> Tuple[float, int]:
        """Train for one episode."""
        state = env_reset_fn()
        state = self.discretize_state(state)
        
        total_reward = 0.0
        steps = 0
        
        for _ in range(max_steps):
            action = self.select_action(state)
            next_state, reward, done = env_step_fn(action)
            next_state = self.discretize_state(next_state)
            
            self.update(state, action, reward, next_state, done)
            
            total_reward += reward
            steps += 1
            state = next_state
            
            if done:
                break
        
        return total_reward, steps


class ReplayBuffer:
    """Experience replay buffer for DQN-style learning."""
    
    def __init__(self, capacity: int = 10000):
        self.capacity = capacity
        self.buffer: List[Experience] = []
        self.position = 0
    
    def push(
        self, 
        state: Tuple, 
        action: int, 
        reward: float, 
        next_state: Tuple, 
        done: bool
    ) -> None:
        """Add experience to buffer."""
        experience = Experience(state, action, reward, next_state, done)
        
        if len(self.buffer) < self.capacity:
            self.buffer.append(experience)
        else:
            self.buffer[self.position] = experience
        
        self.position = (self.position + 1) % self.capacity
    
    def sample(self, batch_size: int) -> List[Experience]:
        """Sample a batch of experiences."""
        return random.sample(self.buffer, min(batch_size, len(self.buffer)))
    
    def __len__(self) -> int:
        return len(self.buffer)


class PolicyGradient:
    """
    Simple policy gradient (REINFORCE) implementation.
    Uses a softmax policy over discrete actions.
    """
    
    def __init__(
        self,
        state_size: int,
        num_actions: int,
        learning_rate: float = 0.01
    ):
        self.state_size = state_size
        self.num_actions = num_actions
        self.alpha = learning_rate
        
        # Policy parameters (linear policy)
        self.weights = [
            [random.gauss(0, 0.1) for _ in range(state_size)]
            for _ in range(num_actions)
        ]
    
    def _compute_logits(self, state: List[float]) -> List[float]:
        """Compute action logits from state."""
        logits = []
        for action_weights in self.weights:
            logit = sum(w * s for w, s in zip(action_weights, state))
            logits.append(logit)
        return logits
    
    def _softmax(self, logits: List[float]) -> List[float]:
        """Compute softmax probabilities."""
        max_logit = max(logits)
        exp_logits = [math.exp(l - max_logit) for l in logits]
        sum_exp = sum(exp_logits)
        return [e / sum_exp for e in exp_logits]
    
    def select_action(self, state: List[float]) -> Tuple[int, List[float]]:
        """Select action using softmax policy."""
        logits = self._compute_logits(state)
        probs = self._softmax(logits)
        
        # Sample from distribution
        r = random.random()
        cumsum = 0.0
        for i, p in enumerate(probs):
            cumsum += p
            if r < cumsum:
                return i, probs
        return len(probs) - 1, probs
    
    def update(
        self, 
        trajectory: List[Tuple[List[float], int, float]]
    ) -> None:
        """Update policy using REINFORCE."""
        # Calculate returns
        returns = []
        G = 0.0
        gamma = 0.99
        
        for _, _, reward in reversed(trajectory):
            G = reward + gamma * G
            returns.insert(0, G)
        
        # Normalize returns
        if len(returns) > 1:
            mean_return = sum(returns) / len(returns)
            std_return = math.sqrt(sum((r - mean_return)**2 for r in returns) / len(returns))
            if std_return > 0:
                returns = [(r - mean_return) / std_return for r in returns]
        
        # Update weights
        for (state, action, _), G in zip(trajectory, returns):
            probs = self._softmax(self._compute_logits(state))
            
            for a in range(self.num_actions):
                for j in range(len(state)):
                    if a == action:
                        self.weights[a][j] += self.alpha * G * (1 - probs[a]) * state[j]
                    else:
                        self.weights[a][j] -= self.alpha * G * probs[a] * state[j]


class MultiAgentRL:
    """
    Multi-agent reinforcement learning coordinator.
    Manages learning for multiple agents simultaneously.
    """
    
    def __init__(
        self, 
        num_agents: int,
        num_actions: int,
        independent: bool = True
    ):
        self.num_agents = num_agents
        self.num_actions = num_actions
        self.independent = independent
        
        # Create individual learners
        self.learners: List[QLearning] = [
            QLearning(num_actions) for _ in range(num_agents)
        ]
    
    def select_actions(self, states: List[Tuple]) -> List[int]:
        """Select actions for all agents."""
        return [
            learner.select_action(state)
            for learner, state in zip(self.learners, states)
        ]
    
    def update_all(
        self,
        states: List[Tuple],
        actions: List[int],
        rewards: List[float],
        next_states: List[Tuple],
        dones: List[bool]
    ) -> None:
        """Update all agents."""
        for i, learner in enumerate(self.learners):
            learner.update(
                states[i], actions[i], rewards[i], 
                next_states[i], dones[i]
            )
    
    def get_collective_policy(self) -> Dict[Tuple, List[int]]:
        """Get joint policy from all agents."""
        # Simplified: return most common action per state
        collective = defaultdict(lambda: [0] * self.num_actions)
        
        for learner in self.learners:
            for state, q_values in learner.q_table.items():
                best_action = q_values.index(max(q_values))
                collective[state][best_action] += 1
        
        return {
            state: actions.index(max(actions))
            for state, actions in collective.items()
        }