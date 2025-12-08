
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
  weights: number[];
}

export interface Genome {
  speciesId: string;
  speedTrait: number;
  senseRadius: number;
  metabolismRate: number;
  diet: number;
  color: string;
  brain: Brain;
}

export interface Entity {
  id: string;
  type: EntityType;
  physics: PhysicsState;
  genome?: Genome;
  energy: number;
  age: number;
  fitness: number;
  overrideAction?: AgentOverride;
  parentId?: string;
}

export interface WorldConfig {
  gravity: number;
  friction: number;
  viscosity: number;
  temperature: number;
  entropy: number;
  mutationRate: number;
  geneticDrift: number;
  resourceSpawnRate: number;
  learningRate: number;
  timeScale: number;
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
  bio: boolean;
  climate: boolean;
  physics: boolean;
  // Scientific overlays
  temperature: boolean;
  humidity: boolean;
  migration: boolean;
  mutation: boolean;
  extinction: boolean;
  territories: boolean;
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
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface CausalLink {
  source: string;
  target: string;
  relation: string;
}

// --- TEMPORAL MECHANICS ---

export type RewindPolicy = 'FREE' | 'LINEAR' | 'EXPONENTIAL' | 'ENTROPY';

export interface TimeFrame {
  tick: number;
  entities: Entity[];
  config: WorldConfig;
  stats: SimulationStats;
  causalLog: CausalEvent[];
  timestamp: number;
}

export interface TimelineBranch {
  id: string;
  parentId: string | null;
  startTick: number;
  frames: TimeFrame[]; // Sparse storage or diffs in production, full frames here for simplicity
  active: boolean; // Is this the currently simulated reality?
}

export interface TimeTravelStats {
  branchCount: number;
  currentBranchId: string;
  chronalEnergy: number; // The "cost" budget available for manipulation
  stability: number; // 0.0 - 1.0 (Paradox risk)
}

// --- COLLABORATION LAYER ---

export interface Experiment {
  id: string;
  parentId: string | null; // For lineage/forking
  name: string;
  author: string;
  timestamp: number;
  config: WorldConfig;
  tags: string[];
  doi: string; // Digital Object Identifier
  notes: string;
}

export interface Annotation {
  id: string;
  experimentId: string;
  tick: number;
  targetId?: string; // Specific entity or global if undefined
  content: string;
  author: string;
  timestamp: number;
}

export interface CitationFormat {
  apa: string;
  bibtex: string;
}

// --- ECONOMY & MARKET ---

export type AssetType = 'COMPUTE_CREDIT' | 'DATA_PACKET';
export type OrderSide = 'BUY' | 'SELL';
export type OrderStatus = 'OPEN' | 'FILLED' | 'CANCELLED';

export interface MarketOrder {
  id: string;
  side: OrderSide;
  asset: AssetType;
  amount: number;
  price: number;
  timestamp: number;
  status: OrderStatus;
}

export interface RewindDerivative {
  id: string;
  targetTick: number;
  strikePrice: number; // The locked-in cost to rewind to this tick
  premium: number; // Initial cost to buy the contract
  expiryTick: number; // Contract void after this tick
}

export interface EconomyState {
  balance: number; // $CHRON
  computeInventory: number; // Ticks available to run
  computeSpotPrice: number; // Current price per 100 ticks
  entropyTaxRate: number; // % burn per 100 ticks
  marketHistory: { tick: number, price: number }[];
  activeOrders: MarketOrder[];
  portfolio: RewindDerivative[];
}
