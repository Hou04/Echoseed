
// Engine Core Types

export enum EntityType {
  PARTICLE = 'PARTICLE',
  BIO_AGENT = 'BIO_AGENT',
  RESOURCE = 'RESOURCE',
  OBSTACLE = 'OBSTACLE'
}

export type EditorMode = 'POINTER' | 'DRAW_WALL' | 'PLANT_RESOURCE' | 'SPAWN_AGENT';
export type AgentOverride = 'FORCE_SEEK' | 'FORCE_FLEE' | null;

export interface Vector2 {
  x: number;
  y: number;
}

export interface PhysicsState {
  position: Vector2;
  velocity: Vector2;
  acceleration: Vector2;
  mass: number;
  radius: number;
}

export interface Brain {
  // Simple Perceptron Weights
  // Inputs: [Bias, EnergyPct, TargetDistPct, TargetAngle]
  // Outputs: [Thrust, Turn]
  // We store this as a flat array of weights.
  // indices 0-3: Weights for Thrust
  // indices 4-7: Weights for Turn
  weights: number[]; 
}

export interface Genome {
  speciesId: string; // Hash of the genetic structure
  speedTrait: number;
  senseRadius: number;
  metabolismRate: number;
  diet: number; // 0.0 = Herbivore (eats Resources), 1.0 = Carnivore (eats Agents)
  color: string; // HSL visual representation of the genome
  brain: Brain; // The evolved policy
}

export interface Entity {
  id: string;
  type: EntityType;
  physics: PhysicsState;
  genome?: Genome; // Only for BIO_AGENT
  energy: number;
  age: number;
  fitness: number; // Reward accumulation (RL)
  overrideAction?: AgentOverride; // Manual control override
  parentId?: string; // ID of the parent agent
}

export interface WorldConfig {
  gravity: number;
  friction: number;
  viscosity: number;
  temperature: number;
  entropy: number;
  mutationRate: number;
  geneticDrift: number; // Random fluctuation magnitude independent of selection
  resourceSpawnRate: number;
  learningRate: number; // Magnitude of brain weight mutation
  timeScale: number; // Simulation speed multiplier (1.0 = normal)
}

export interface SimulationStats {
  tick: number;
  entityCount: number;
  avgEnergy: number;
  totalEntropy: number;
  fps: number;
}

export interface WorldSpec {
  themeName: string;
  config: Partial<WorldConfig>;
  species: {
      name: string;
      diet: number;
      traits: { speed: number; sense: number; metabolism?: number };
      count: number;
  }[];
  resourceCount: number;
}

export interface LayerVisibility {
  bio: boolean;     // Biological Agents
  climate: boolean; // Resources/Environment
  physics: boolean; // Obstacles/Grid
}

// CAUSAL ANALYSIS TYPES
export type CausalEventType = 'SPAWN' | 'EAT' | 'DIE' | 'MUTATE';

export interface CausalEvent {
  id: string;
  tick: number;
  type: CausalEventType;
  actorId: string;
  targetId?: string;
  details?: string;
}

export interface CausalNode {
  id: string;
  type: EntityType;
  label: string;
  color: string;
  x?: number; // For graph layout
  y?: number;
  vx?: number;
  vy?: number;
}

export interface CausalLink {
  source: string;
  target: string;
  relation: string;
}
