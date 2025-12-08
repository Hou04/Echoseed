
import { Entity, EntityType, WorldConfig, SimulationStats, Genome, CausalEvent } from '../../types';
import { PhysicsSystem } from './PhysicsSystem';
import { BiologySystem } from './BiologySystem';
import { CANVAS_WIDTH, CANVAS_HEIGHT, MAX_SUB_STEPS } from '../../constants';

export class CoreLoop {
  entities: Entity[] = [];
  config: WorldConfig;
  stats: SimulationStats;
  tickCount: number = 0;
  causalLog: CausalEvent[] = [];

  constructor(config: WorldConfig) {
    this.config = config;
    this.stats = {
      tick: 0,
      entityCount: 0,
      avgEnergy: 0,
      totalEntropy: 0,
      fps: 60
    };
    this.initializeWorld();
  }

  initializeWorld() {
    this.entities = [];
    this.causalLog = [];
    // Spawn initial agents
    for (let i = 0; i < 20; i++) {
      this.addEntity(EntityType.BIO_AGENT, Math.random() * CANVAS_WIDTH, Math.random() * CANVAS_HEIGHT);
    }
  }

  addEntity(type: EntityType, x: number, y: number, customGenome?: Genome, parentId?: string) {
    const id = `${type}_${this.tickCount}_${Math.random().toString(36).substr(2, 5)}`;
    let entity: Entity;

    if (type === EntityType.BIO_AGENT) {
      entity = {
        id,
        type: EntityType.BIO_AGENT,
        physics: {
          position: { x, y },
          velocity: { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 },
          acceleration: { x: 0, y: 0 },
          mass: 1,
          radius: 5
        },
        genome: customGenome || BiologySystem.createRandomGenome(),
        energy: 100,
        age: 0,
        fitness: 0,
        parentId: parentId
      };
      
      this.causalLog.push({
          id: `evt_${this.tickCount}_${id}`,
          tick: this.tickCount,
          type: 'SPAWN',
          actorId: id,
          details: parentId ? `Born from ${parentId}` : 'Genesis'
      });

    } else if (type === EntityType.RESOURCE) {
      entity = {
        id,
        type: EntityType.RESOURCE,
        physics: {
          position: { x, y },
          velocity: { x: 0, y: 0 },
          acceleration: { x: 0, y: 0 },
          mass: 0.5,
          radius: 3
        },
        energy: 30,
        age: 0,
        fitness: 0
      };
    } else if (type === EntityType.OBSTACLE) {
       entity = {
        id,
        type: EntityType.OBSTACLE,
        physics: {
          position: { x, y },
          velocity: { x: 0, y: 0 },
          acceleration: { x: 0, y: 0 },
          mass: 1000, // Infinite mass effectively
          radius: 15 // Wall size
        },
        energy: 0,
        age: 0,
        fitness: 0
      };
    } else {
      return;
    }
    
    this.entities.push(entity);
  }

  updateAgentGenome(id: string, updates: Partial<Genome>) {
    const agent = this.entities.find(e => e.id === id);
    if (agent && agent.genome) {
      // 1. Merge updates
      const newGenome = { ...agent.genome, ...updates };
      
      // 2. Recalculate Phenotype (Species/Color) based on new genetics
      if (updates.brain || updates.speedTrait || updates.diet) {
          const { speciesId, color } = BiologySystem.assessPhenotype(
              newGenome.brain.weights, 
              newGenome.speedTrait,
              newGenome.diet
          );
          newGenome.speciesId = speciesId;
          newGenome.color = color;
      }

      agent.genome = newGenome;
      
      this.causalLog.push({
          id: `evt_mut_${this.tickCount}_${id}`,
          tick: this.tickCount,
          type: 'MUTATE',
          actorId: id,
          details: 'Manual Intervention'
      });
    }
  }

  updateAgentEntity(id: string, updates: Partial<Entity>) {
      const idx = this.entities.findIndex(e => e.id === id);
      if (idx !== -1) {
          this.entities[idx] = { ...this.entities[idx], ...updates };
      }
  }

  spawnResource() {
    if (Math.random() < this.config.resourceSpawnRate) {
      this.addEntity(EntityType.RESOURCE, Math.random() * CANVAS_WIDTH, Math.random() * CANVAS_HEIGHT);
    }
  }

  /**
   * Main Step Function
   * Implements sub-stepping for accelerated time stability.
   */
  step() {
    // Clamp steps to avoid freezing the browser
    let steps = Math.floor(this.config.timeScale);
    if (steps < 1) steps = 1;
    if (steps > MAX_SUB_STEPS) steps = MAX_SUB_STEPS;

    // BATCHING: We run the simulation logic 'steps' times...
    for (let s = 0; s < steps; s++) {
      this.tickCount++;
      this.spawnResource();

      const newEntities: Entity[] = [];
      const bioAgentCount = this.entities.filter(e => e.type === EntityType.BIO_AGENT).length;

      // Process Entities
      for (const entity of this.entities) {
        // Physics
        PhysicsSystem.applyForces(entity, this.config);
        PhysicsSystem.update(entity, 1.0); // dt is always 1.0 for stability

        // Biology & AI
        if (entity.type === EntityType.BIO_AGENT) {
          BiologySystem.updateAgent(entity, this.entities, this.config);
          
          // Reproduction
          const offspring = BiologySystem.reproduce(entity, this.config, bioAgentCount);
          if (offspring) {
              offspring.parentId = entity.id; // Track lineage
              newEntities.push(offspring);
              
              this.causalLog.push({
                  id: `evt_spawn_${this.tickCount}_${offspring.id}`,
                  tick: this.tickCount,
                  type: 'SPAWN',
                  actorId: offspring.id,
                  targetId: entity.id,
                  details: 'Natural Reproduction'
              });
          }
        }

        entity.age++;
      }

      // Check Predation for Causal Log (Simplified: BiologySystem marks energy=-100)
      this.entities.forEach(e => {
          if (e.energy <= -100 && e.type === EntityType.BIO_AGENT) {
             // Find who killed it? In current simplified logic, we don't store killer ID on victim.
             // We can infer it or improve BiologySystem later.
             // For now, let's just log the death.
             this.causalLog.push({
                 id: `evt_die_${this.tickCount}_${e.id}`,
                 tick: this.tickCount,
                 type: 'DIE',
                 actorId: e.id,
                 details: 'Killed'
             });
          }
      });
      
      // Resolve Obstacle Collisions
      PhysicsSystem.resolveCollisions(this.entities);

      // Cleanup Dead/Consumed
      this.entities = this.entities.filter(e => e.energy > 0).concat(newEntities);
    }

    // BATCHING: ...but we only calculate stats and prepare render state ONCE per frame.
    this.updateStats();
  }

  updateStats() {
    const bioAgents = this.entities.filter(e => e.type === EntityType.BIO_AGENT);
    const totalEnergy = bioAgents.reduce((acc, cur) => acc + cur.energy, 0);
    const avgFitness = bioAgents.length > 0 ? bioAgents.reduce((acc, cur) => acc + cur.fitness, 0) / bioAgents.length : 0;
    
    this.stats = {
      tick: this.tickCount,
      entityCount: bioAgents.length,
      avgEnergy: bioAgents.length > 0 ? totalEnergy / bioAgents.length : 0,
      totalEntropy: avgFitness, 
      fps: 60 
    };
  }

  updateConfig(newConfig: Partial<WorldConfig>) {
    this.config = { ...this.config, ...newConfig };
  }
  
  loadPreset(entities: Entity[], config: WorldConfig) {
      this.entities = entities;
      this.config = config;
      this.tickCount = 0;
      this.causalLog = [];
  }
}
