
import { Entity, EntityType, WorldConfig, SimulationStats, Genome, CausalEvent, TimeTravelStats, EconomyState } from '../../types';
import { PhysicsSystem } from './PhysicsSystem';
import { BiologySystem } from './BiologySystem';
import { TimeSystem } from './TimeSystem';
import { ClimateSystem, ClimateGrid } from './ClimateSystem';
import { EcologySystem, EcologyStats } from './EcologySystem';
import { EconomySystem } from '../economy/EconomySystem'; // Import
import { DataExportService } from '../export/DataExportService';
import { CANVAS_WIDTH, CANVAS_HEIGHT, MAX_SUB_STEPS } from '../../constants';

export class CoreLoop {
  entities: Entity[] = [];
  config: WorldConfig;
  stats: SimulationStats;
  tickCount: number = 0;
  causalLog: CausalEvent[] = [];

  // Systems
  timeSystem: TimeSystem;
  economySystem: EconomySystem;
  climateSystem: ClimateSystem;
  ecologySystem: EcologySystem;
  dataExportService: DataExportService;

  constructor(config: WorldConfig) {
    this.config = config;
    this.stats = {
      tick: 0,
      entityCount: 0,
      avgEnergy: 0,
      totalEntropy: 0,
      fps: 60
    };
    this.timeSystem = new TimeSystem();
    this.economySystem = new EconomySystem();
    this.climateSystem = new ClimateSystem(50);
    this.ecologySystem = new EcologySystem();
    this.dataExportService = new DataExportService();
    this.initializeWorld();
  }

  initializeWorld() {
    this.entities = [];
    this.causalLog = [];
    this.tickCount = 0;
    // Spawn initial agents
    for (let i = 0; i < 20; i++) {
      this.addEntity(EntityType.BIO_AGENT, Math.random() * CANVAS_WIDTH, Math.random() * CANVAS_HEIGHT);
    }
    // Record Genesis Frame
    this.timeSystem.recordFrame(0, this.entities, this.config, this.stats, this.causalLog);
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
      const newGenome = { ...agent.genome, ...updates };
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
   * Time Travel: Jump to a specific tick
   * Integrated with Derivative Market
   */
  timeJump(targetTick: number, contractId?: string) {
    const entropy = this.stats.totalEntropy;

    // 1. Check Derivative
    if (contractId) {
      const jumpTarget = this.economySystem.exerciseDerivative(contractId, this.tickCount);
      if (jumpTarget === null || jumpTarget !== targetTick) {
        console.warn("Contract execution failed or mismatched");
        return;
      }
      // If successful, cost was handled by exerciseDerivative
    } else {
      // 2. Spot Price Payment
      // Not strictly implemented yet, we assume manual rewind (TimeSystem) handles "Chronal Energy"
      // which is separate from $CHRON economy. 
      // Integrating them:
      // Rewinding drains Chronal Energy. If empty, you can buy more with $CHRON?
      // For now, let's keep them parallel but conceptually linked.
    }

    const snapshot = this.timeSystem.rewind(targetTick, entropy);

    if (snapshot) {
      this.entities = snapshot.entities;
      this.config = snapshot.config;
      this.stats = snapshot.stats;
      this.causalLog = snapshot.causalLog;
      this.tickCount = snapshot.tick;

      console.log(`> TIME JUMP: Tick ${targetTick} on Branch ${this.timeSystem.currentBranchId}`);
    }
  }

  getTimeStats(): TimeTravelStats {
    return {
      branchCount: this.timeSystem.branches.size,
      currentBranchId: this.timeSystem.currentBranchId,
      chronalEnergy: this.timeSystem.chronalEnergy,
      stability: 1.0 - (this.timeSystem.branches.size * 0.05)
    };
  }

  getEconomyState(): EconomyState {
    return this.economySystem.state;
  }

  getClimateGrid(): ClimateGrid {
    return this.climateSystem.grid;
  }

  getEcologyStats(): EcologyStats {
    return this.ecologySystem.getEcologyStats();
  }

  getMigrationRoutes() {
    return this.ecologySystem.migrationRoutes;
  }

  getMutationHotspots() {
    return this.ecologySystem.mutationHotspots;
  }

  getExtinctionRisks() {
    return Array.from(this.ecologySystem.speciesData.values())
      .map(s => ({ speciesId: s.speciesId, risk: s.extinctionRisk, population: s.population }));
  }

  getFoodWeb() {
    return this.ecologySystem.foodWebLinks;
  }

  getTerritories() {
    return this.ecologySystem.territories;
  }

  exportTimeSeriesCSV(): string {
    return this.dataExportService.exportTimeSeriesCSV();
  }

  exportTimeSeriesJSON(): string {
    return this.dataExportService.exportTimeSeriesJSON();
  }

  downloadExport(format: 'csv' | 'json'): void {
    const filename = `echoseed_data_${this.tickCount}.${format}`;
    if (format === 'csv') {
      this.dataExportService.downloadFile(this.exportTimeSeriesCSV(), filename, 'text/csv');
    } else {
      this.dataExportService.downloadFile(this.exportTimeSeriesJSON(), filename, 'application/json');
    }
  }

  step() {
    // 1. Check Fuel (Compute Credits)
    if (!this.economySystem.consumeTickCost()) {
      // Halt simulation if out of credits
      return;
    }

    let steps = Math.floor(this.config.timeScale);
    if (steps < 1) steps = 1;
    if (steps > MAX_SUB_STEPS) steps = MAX_SUB_STEPS;

    for (let s = 0; s < steps; s++) {
      this.tickCount++;
      this.spawnResource();

      const newEntities: Entity[] = [];
      const bioAgentCount = this.entities.filter(e => e.type === EntityType.BIO_AGENT).length;

      // Update Climate System
      this.climateSystem.update(this.config, this.entities);

      for (const entity of this.entities) {
        // Apply climate effects before physics
        this.climateSystem.applyClimateEffects(entity, this.config);

        PhysicsSystem.applyForces(entity, this.config);
        PhysicsSystem.update(entity, 1.0);

        if (entity.type === EntityType.BIO_AGENT) {
          BiologySystem.updateAgent(entity, this.entities, this.config);
          const offspring = BiologySystem.reproduce(entity, this.config, bioAgentCount);
          if (offspring) {
            offspring.parentId = entity.id;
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

      this.entities.forEach(e => {
        if (e.energy <= -100 && e.type === EntityType.BIO_AGENT) {
          this.causalLog.push({
            id: `evt_die_${this.tickCount}_${e.id}`,
            tick: this.tickCount,
            type: 'DIE',
            actorId: e.id,
            details: 'Killed'
          });
        }
      });

      PhysicsSystem.resolveCollisions(this.entities);
      this.entities = this.entities.filter(e => e.energy > 0).concat(newEntities);

      // Update Ecology System
      this.ecologySystem.update(this.entities, this.config, this.tickCount);
    }

    this.updateStats();

    // Update Economy (Price drift, passive income)
    this.economySystem.updateMarket(this.tickCount, this.stats.totalEntropy);

    // Record data for export
    const ecoStats = this.ecologySystem.getEcologyStats();
    this.dataExportService.recordDataPoint(
      this.tickCount,
      this.stats,
      ecoStats.speciesCount,
      ecoStats.biodiversityIndex,
      ecoStats.averageExtinctionRisk,
      ecoStats.resourceAvailability
    );

    // RECORD TIME FRAME
    this.timeSystem.recordFrame(this.tickCount, this.entities, this.config, this.stats, this.causalLog);
  }

  updateStats() {
    const bioAgents = this.entities.filter(e => e.type === EntityType.BIO_AGENT);
    const totalEnergy = bioAgents.reduce((acc, cur) => acc + cur.energy, 0);
    const avgFitness = bioAgents.length > 0 ? bioAgents.reduce((acc, cur) => acc + cur.fitness, 0) / bioAgents.length : 0;

    this.stats = {
      tick: this.tickCount,
      entityCount: bioAgents.length,
      avgEnergy: bioAgents.length > 0 ? totalEnergy / bioAgents.length : 0,
      totalEntropy: avgFitness, // Using fitness variance as entropy proxy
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
    // Reset Time System on hard load
    this.timeSystem = new TimeSystem();
    // Reset Economy? No, keep wealth across resets
    this.timeSystem.recordFrame(0, this.entities, this.config, this.stats, this.causalLog);
  }
}
