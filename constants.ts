
import { WorldConfig } from './types';

export const DEFAULT_WORLD_CONFIG: WorldConfig = {
  gravity: 0.1, // Adjusted for 2D canvas scale
  friction: 0.98,
  viscosity: 0.05,
  temperature: 20, // Celsius
  entropy: 0,
  mutationRate: 0.05,
  geneticDrift: 0.0,
  resourceSpawnRate: 0.02,
  learningRate: 0.1, // Default neural mutation rate
  timeScale: 1.0
};

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const SIMULATION_TICK_RATE = 60; // Target FPS
export const MAX_SUB_STEPS = 10; // Prevent main thread freezing

// Futuristic UI Palette
export const COLORS = {
  primary: '#00E6FF', // Neon Cyan
  secondary: '#00FF88', // Quantum Green
  accent: '#B200FF', // Plasma Purple
  danger: '#FF003C', // Alert Red
  background: '#020304', // Deep Space Black
  panel: 'rgba(2, 3, 4, 0.65)', // Glass Panel
  grid: '#1a1a1a',
  text: '#e0e0e0',
  textDim: '#6b7280'
};

export const BRAIN_WEIGHT_LABELS = [
  "Bias -> Thrust",
  "Energy -> Thrust",
  "Food Dist -> Thrust",
  "Food Angle -> Thrust",
  "Bias -> Turn",
  "Energy -> Turn",
  "Food Dist -> Turn",
  "Food Angle -> Turn"
];
