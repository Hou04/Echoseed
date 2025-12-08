
import { Entity, EntityType, Genome, WorldConfig, WorldSpec } from '../../types';
import { BiologySystem } from './BiologySystem';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../constants';

// Scientific JSON Description as requested
export const TEMPERATE_FOREST_A = {
  "metadata": {
    "name": "TemperateForest_A",
    "version": "1.0",
    "type": "EcosystemSeed"
  },
  "spatial": {
    "bounds": { "lat_min": 45.0, "lat_max": 45.1, "long_min": -73.0, "long_max": -72.9 },
    "area_km2": 100
  },
  "climate": {
    "mean_temp_k": 285.15, // ~12°C
    "precipitation_mm": 750,
    "humidity": 0.65
  },
  "soil": {
    "type": "alfisol",
    "ph": 6.5,
    "fertility_factor": 1.2
  },
  "PFTs": [
    { "name": "Broadleaf Deciduous", "growth_rate": 0.8, "biomass_density": 0.6 },
    { "name": "Needleleaf Evergreen", "growth_rate": 0.5, "biomass_density": 0.3 },
    { "name": "Understory Ferns", "growth_rate": 1.2, "biomass_density": 0.1 }
  ],
  "species": [
    {
      "name": "Cervus_Model_A",
      "role": "Herbivore",
      "diet": 0.0,
      "metabolic_cost": 0.15,
      "reproduction_rate": 0.02,
      "traits": { "speed": 1.2, "sense": 150 },
      "genome_template": {
          "weights": [1, 0, 1, 0, 0, 0, -0.5, 0.5] // Seek food strongly
      }
    },
    {
      "name": "Lepus_Model_B",
      "role": "Herbivore",
      "diet": 0.0,
      "metabolic_cost": 0.1,
      "reproduction_rate": 0.05,
      "traits": { "speed": 1.5, "sense": 100 },
      "genome_template": {
          "weights": [0.8, -0.5, 1, 0, 0.5, 0, -1, 1] // Erratic movement
      }
    },
    {
      "name": "Canis_Model_X",
      "role": "Predator",
      "diet": 1.0,
      "metabolic_cost": 0.25,
      "reproduction_rate": 0.01,
      "traits": { "speed": 1.4, "sense": 200 },
      "genome_template": {
          "weights": [1.5, 0, 1, 0.2, 0, 0, 1, 0] // Aggressive pursuit
      }
    }
  ],
  "initial_resources": {
      "distribution": "clustered",
      "count": 50
  }
};

export const loadTemperateForestPreset = (): { entities: Entity[], config: Partial<WorldConfig> } => {
  const seed = TEMPERATE_FOREST_A;
  const entities: Entity[] = [];

  // 1. Map Climate to Engine Config
  const config: Partial<WorldConfig> = {
    temperature: seed.climate.mean_temp_k - 273.15,
    resourceSpawnRate: (seed.climate.precipitation_mm / 1000) * 0.05, 
    mutationRate: 0.02, 
    geneticDrift: 0.05 // Small drift by default in organic presets
  };

  // 2. Spawn Resources
  for (let i = 0; i < seed.initial_resources.count; i++) {
    entities.push({
      id: `res_${i}`,
      type: EntityType.RESOURCE,
      physics: {
        position: { x: Math.random() * CANVAS_WIDTH, y: Math.random() * CANVAS_HEIGHT },
        velocity: { x: 0, y: 0 },
        acceleration: { x: 0, y: 0 },
        mass: 0.5,
        radius: 3 + Math.random() * 3
      },
      energy: 30 + Math.random() * 20,
      age: 0,
      fitness: 0
    });
  }

  // 3. Spawn Species
  seed.species.forEach((s, idx) => {
    const count = s.role === 'Predator' ? 3 : 8; 
    
    for(let i=0; i<count; i++) {
        const brainWeights = [...s.genome_template.weights];
        const { speciesId, color } = BiologySystem.assessPhenotype(brainWeights, s.traits.speed, s.diet);
        
        const genome: Genome = {
            speciesId: s.name, 
            color,
            speedTrait: s.traits.speed,
            senseRadius: s.traits.sense,
            metabolismRate: s.metabolic_cost,
            diet: s.diet,
            brain: { weights: brainWeights }
        };

        entities.push({
            id: `bio_${s.name}_${i}`,
            type: EntityType.BIO_AGENT,
            physics: {
                position: { x: Math.random() * CANVAS_WIDTH, y: Math.random() * CANVAS_HEIGHT },
                velocity: { x: (Math.random()-0.5), y: (Math.random()-0.5) },
                acceleration: { x: 0, y: 0 },
                mass: s.role === 'Predator' ? 2 : 1, 
                radius: s.role === 'Predator' ? 8 : 5
            },
            genome,
            energy: 150,
            age: 0,
            fitness: 0
        });
    }
  });

  return { entities, config };
};

export const generateWorldFromSpec = (spec: WorldSpec): { entities: Entity[], config: Partial<WorldConfig> } => {
    const entities: Entity[] = [];
    const config = spec.config;
    // Ensure drift is set if provided, else default to 0
    config.geneticDrift = config.geneticDrift ?? 0.0;

    // 1. Spawn Resources
    for(let i=0; i<spec.resourceCount; i++) {
        entities.push({
            id: `gen_res_${i}`,
            type: EntityType.RESOURCE,
            physics: {
                position: { x: Math.random() * CANVAS_WIDTH, y: Math.random() * CANVAS_HEIGHT },
                velocity: { x: 0, y: 0 },
                acceleration: { x: 0, y: 0 },
                mass: 0.5,
                radius: 3 + Math.random() * 4
            },
            energy: 30 + Math.random() * 20,
            age: 0,
            fitness: 0
        });
    }

    // 2. Spawn Species
    spec.species.forEach(s => {
        for(let i=0; i<s.count; i++) {
            // Generate Brain Weights based on diet strategy
            // Herbivores (0.0): Seek Resources (Input Index 2 is Dist)
            // Carnivores (1.0): Seek Agents
            // We randomize but bias the turn/thrust to be functional
            const weights = [];
            for(let w=0; w<8; w++) weights.push((Math.random() * 2) - 1);
            
            // Heuristic bias for survival
            weights[2] = 1.0; // Distance -> Thrust (Move when far? Or Close? Neural nets are weird)
            weights[7] = 0.8; // Angle -> Turn (Turn towards target)

            const { speciesId, color } = BiologySystem.assessPhenotype(weights, s.traits.speed, s.diet);

            const genome: Genome = {
                speciesId: s.name,
                color,
                speedTrait: s.traits.speed,
                senseRadius: s.traits.sense,
                metabolismRate: s.traits.metabolism || 0.1,
                diet: s.diet,
                brain: { weights }
            };

            const isPredator = s.diet > 0.5;

            entities.push({
                id: `gen_${s.name}_${i}`,
                type: EntityType.BIO_AGENT,
                physics: {
                    position: { x: Math.random() * CANVAS_WIDTH, y: Math.random() * CANVAS_HEIGHT },
                    velocity: { x: (Math.random()-0.5), y: (Math.random()-0.5) },
                    acceleration: { x: 0, y: 0 },
                    mass: isPredator ? 2.0 : 1.0,
                    radius: isPredator ? 7 : 5
                },
                genome,
                energy: 150,
                age: 0,
                fitness: 0
            });
        }
    });

    return { entities, config };
};
