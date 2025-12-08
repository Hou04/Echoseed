
import { Entity, EntityType, WorldConfig, Vector2 } from '../../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../constants';

/**
 * ECHOSEED Ecology System
 * Simulates food webs, resource cycles, population dynamics, and ecosystem interactions
 */

// Species relationship types
export type RelationshipType = 'PREDATOR' | 'PREY' | 'COMPETITOR' | 'SYMBIONT' | 'NEUTRAL';

export interface SpeciesData {
    speciesId: string;
    population: number;
    avgEnergy: number;
    avgFitness: number;
    birthRate: number;
    deathRate: number;
    extinctionRisk: number; // 0-1 probability
    lastMutationTick: number;
}

export interface FoodWebLink {
    predatorId: string;
    preyId: string;
    interactionStrength: number; // How often this interaction occurs
}

export interface Territory {
    id: string;
    center: Vector2;
    radius: number;
    ownerId: string | null;
    resourceDensity: number;
    nestingSuitability: number;
}

export interface MigrationRoute {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    speciesId: string;
    entityCount: number;
    avgVelocity: Vector2;
}

export interface EcologyStats {
    speciesCount: number;
    totalPopulation: number;
    biodiversityIndex: number; // Shannon diversity index
    foodWebComplexity: number;
    averageExtinctionRisk: number;
    resourceAvailability: number;
}

export class EcologySystem {
    speciesData: Map<string, SpeciesData> = new Map();
    foodWebLinks: FoodWebLink[] = [];
    territories: Territory[] = [];
    migrationRoutes: MigrationRoute[] = [];

    // Resource grid for tracking renewable resources
    private resourceGrid: number[][] = [];
    private gridCellsX: number;
    private gridCellsY: number;
    private cellSize: number = 40;

    // Tracking for mutation hotspots
    mutationHotspots: { x: number; y: number; intensity: number }[] = [];

    constructor() {
        this.gridCellsX = Math.ceil(CANVAS_WIDTH / this.cellSize);
        this.gridCellsY = Math.ceil(CANVAS_HEIGHT / this.cellSize);
        this.initializeResourceGrid();
    }

    private initializeResourceGrid(): void {
        this.resourceGrid = [];
        for (let x = 0; x < this.gridCellsX; x++) {
            this.resourceGrid[x] = [];
            for (let y = 0; y < this.gridCellsY; y++) {
                // Initial resource distribution
                this.resourceGrid[x][y] = 50 + Math.random() * 50;
            }
        }
    }

    /**
     * Main update loop - analyze and update ecosystem state
     */
    update(entities: Entity[], config: WorldConfig, currentTick: number): void {
        this.analyzePopulations(entities);
        this.analyzeFoodWeb(entities, currentTick);
        this.updateResourceCycles(config);
        this.updateTerritories(entities);
        this.detectMigrationRoutes(entities);
        this.calculateExtinctionRisks(entities, currentTick);
        this.updateMutationHotspots(entities, currentTick);
    }

    /**
     * Analyze population statistics for each species
     */
    private analyzePopulations(entities: Entity[]): void {
        const speciesMap: Map<string, Entity[]> = new Map();

        // Group by species
        entities.forEach(e => {
            if (e.type !== EntityType.BIO_AGENT || !e.genome) return;

            const speciesId = e.genome.speciesId;
            if (!speciesMap.has(speciesId)) {
                speciesMap.set(speciesId, []);
            }
            speciesMap.get(speciesId)!.push(e);
        });

        // Calculate stats for each species
        speciesMap.forEach((members, speciesId) => {
            const existing = this.speciesData.get(speciesId);
            const prevPopulation = existing?.population || members.length;

            const avgEnergy = members.reduce((sum, e) => sum + e.energy, 0) / members.length;
            const avgFitness = members.reduce((sum, e) => sum + e.fitness, 0) / members.length;

            // Calculate birth/death rates
            const populationChange = members.length - prevPopulation;
            const birthRate = populationChange > 0 ? populationChange / Math.max(1, prevPopulation) : 0;
            const deathRate = populationChange < 0 ? -populationChange / Math.max(1, prevPopulation) : 0;

            this.speciesData.set(speciesId, {
                speciesId,
                population: members.length,
                avgEnergy,
                avgFitness,
                birthRate,
                deathRate,
                extinctionRisk: existing?.extinctionRisk || 0,
                lastMutationTick: existing?.lastMutationTick || 0
            });
        });

        // Remove extinct species (no members)
        this.speciesData.forEach((data, speciesId) => {
            if (!speciesMap.has(speciesId)) {
                this.speciesData.delete(speciesId);
            }
        });
    }

    /**
     * Analyze predator-prey interactions to build food web
     */
    private analyzeFoodWeb(entities: Entity[], currentTick: number): void {
        const interactions: Map<string, Map<string, number>> = new Map();

        const bioAgents = entities.filter(e => e.type === EntityType.BIO_AGENT && e.genome);

        // Detect potential predator-prey relationships based on diet and proximity
        bioAgents.forEach(predator => {
            if (!predator.genome || predator.genome.diet < 0.5) return; // Skip herbivores

            bioAgents.forEach(prey => {
                if (predator.id === prey.id || !prey.genome) return;
                if (prey.genome.diet > 0.5) return; // Carnivores don't eat carnivores (usually)

                // Check if within hunting range
                const dx = predator.physics.position.x - prey.physics.position.x;
                const dy = predator.physics.position.y - prey.physics.position.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < predator.genome.senseRadius) {
                    const predatorSpecies = predator.genome.speciesId;
                    const preySpecies = prey.genome.speciesId;

                    if (!interactions.has(predatorSpecies)) {
                        interactions.set(predatorSpecies, new Map());
                    }
                    const predatorInteractions = interactions.get(predatorSpecies)!;
                    const current = predatorInteractions.get(preySpecies) || 0;
                    predatorInteractions.set(preySpecies, current + 1);
                }
            });
        });

        // Update food web links
        this.foodWebLinks = [];
        interactions.forEach((preyMap, predatorId) => {
            preyMap.forEach((count, preyId) => {
                this.foodWebLinks.push({
                    predatorId,
                    preyId,
                    interactionStrength: count
                });
            });
        });
    }

    /**
     * Update resource regeneration cycles
     */
    private updateResourceCycles(config: WorldConfig): void {
        for (let x = 0; x < this.gridCellsX; x++) {
            for (let y = 0; y < this.gridCellsY; y++) {
                // Natural regeneration
                if (this.resourceGrid[x][y] < 100) {
                    this.resourceGrid[x][y] += config.resourceSpawnRate * 0.1;
                }

                // Decay for overabundance
                if (this.resourceGrid[x][y] > 100) {
                    this.resourceGrid[x][y] *= 0.99;
                }

                // Environmental stress reduces resources
                if (config.entropy > 0.5) {
                    this.resourceGrid[x][y] *= (1 - config.entropy * 0.01);
                }
            }
        }
    }

    /**
     * Update territory ownership based on entity positions
     */
    private updateTerritories(entities: Entity[]): void {
        const territorySize = 80;
        const territoriesX = Math.ceil(CANVAS_WIDTH / territorySize);
        const territoriesY = Math.ceil(CANVAS_HEIGHT / territorySize);

        // Count entities per territory cell
        const territoryCounts: Map<string, Map<string, number>> = new Map();

        entities.forEach(e => {
            if (e.type !== EntityType.BIO_AGENT || !e.genome) return;

            const tx = Math.floor(e.physics.position.x / territorySize);
            const ty = Math.floor(e.physics.position.y / territorySize);
            const key = `${tx},${ty}`;

            if (!territoryCounts.has(key)) {
                territoryCounts.set(key, new Map());
            }
            const speciesCounts = territoryCounts.get(key)!;
            const current = speciesCounts.get(e.genome.speciesId) || 0;
            speciesCounts.set(e.genome.speciesId, current + 1);
        });

        // Update territories
        this.territories = [];
        territoryCounts.forEach((speciesCounts, key) => {
            const [tx, ty] = key.split(',').map(Number);

            // Find dominant species
            let maxCount = 0;
            let ownerId: string | null = null;
            speciesCounts.forEach((count, speciesId) => {
                if (count > maxCount) {
                    maxCount = count;
                    ownerId = speciesId;
                }
            });

            const gx = Math.min(tx, this.gridCellsX - 1);
            const gy = Math.min(ty, this.gridCellsY - 1);

            this.territories.push({
                id: key,
                center: {
                    x: tx * territorySize + territorySize / 2,
                    y: ty * territorySize + territorySize / 2
                },
                radius: territorySize / 2,
                ownerId,
                resourceDensity: this.resourceGrid[gx]?.[gy] || 50,
                nestingSuitability: this.calculateNestingSuitability(tx * territorySize, ty * territorySize, territorySize)
            });
        });
    }

    private calculateNestingSuitability(x: number, y: number, size: number): number {
        // Consider distance from edges (safer nesting in center)
        const centerDistX = Math.abs(x + size / 2 - CANVAS_WIDTH / 2) / (CANVAS_WIDTH / 2);
        const centerDistY = Math.abs(y + size / 2 - CANVAS_HEIGHT / 2) / (CANVAS_HEIGHT / 2);
        const edgeProximity = 1 - Math.max(centerDistX, centerDistY);

        // Resource availability
        const gx = Math.floor(x / this.cellSize);
        const gy = Math.floor(y / this.cellSize);
        const resourceFactor = (this.resourceGrid[gx]?.[gy] || 50) / 100;

        return (edgeProximity * 0.5 + resourceFactor * 0.5);
    }

    /**
     * Detect migration patterns by analyzing velocity clusters
     */
    private detectMigrationRoutes(entities: Entity[]): void {
        this.migrationRoutes = [];

        // Group entities by species and region
        const speciesGroups: Map<string, { positions: Vector2[], velocities: Vector2[] }> = new Map();

        entities.forEach(e => {
            if (e.type !== EntityType.BIO_AGENT || !e.genome) return;

            const speciesId = e.genome.speciesId;
            if (!speciesGroups.has(speciesId)) {
                speciesGroups.set(speciesId, { positions: [], velocities: [] });
            }

            const group = speciesGroups.get(speciesId)!;
            group.positions.push({ ...e.physics.position });
            group.velocities.push({ ...e.physics.velocity });
        });

        // Detect coordinated movement (migration)
        speciesGroups.forEach((group, speciesId) => {
            if (group.positions.length < 3) return;

            // Calculate average velocity
            const avgVelocity: Vector2 = { x: 0, y: 0 };
            group.velocities.forEach(v => {
                avgVelocity.x += v.x;
                avgVelocity.y += v.y;
            });
            avgVelocity.x /= group.velocities.length;
            avgVelocity.y /= group.velocities.length;

            // Check if velocity is significant (actual movement)
            const speed = Math.sqrt(avgVelocity.x ** 2 + avgVelocity.y ** 2);
            if (speed < 1) return;

            // Calculate centroid
            const centroid: Vector2 = { x: 0, y: 0 };
            group.positions.forEach(p => {
                centroid.x += p.x;
                centroid.y += p.y;
            });
            centroid.x /= group.positions.length;
            centroid.y /= group.positions.length;

            // Create migration route
            this.migrationRoutes.push({
                startX: centroid.x,
                startY: centroid.y,
                endX: centroid.x + avgVelocity.x * 50,
                endY: centroid.y + avgVelocity.y * 50,
                speciesId,
                entityCount: group.positions.length,
                avgVelocity
            });
        });
    }

    /**
     * Calculate extinction risk for each species
     */
    private calculateExtinctionRisks(entities: Entity[], currentTick: number): void {
        this.speciesData.forEach((data, speciesId) => {
            let risk = 0;

            // Small population increases risk
            if (data.population < 3) risk += 0.4;
            else if (data.population < 5) risk += 0.2;
            else if (data.population < 10) risk += 0.1;

            // Low average energy increases risk
            if (data.avgEnergy < 30) risk += 0.3;
            else if (data.avgEnergy < 50) risk += 0.1;

            // High death rate increases risk
            if (data.deathRate > 0.2) risk += 0.2;

            // Low fitness increases risk
            if (data.avgFitness < 5) risk += 0.1;

            // Clamp to 0-1
            data.extinctionRisk = Math.max(0, Math.min(1, risk));
        });
    }

    /**
     * Track mutation hotspots (areas with high mutation activity)
     */
    private updateMutationHotspots(entities: Entity[], currentTick: number): void {
        // Reset previous hotspots
        this.mutationHotspots = [];

        // Grid-based mutation tracking
        const mutationGrid: Map<string, number> = new Map();

        entities.forEach(e => {
            if (e.type !== EntityType.BIO_AGENT || !e.genome) return;

            // Check if recently reproduced (parent)
            if (e.age < 10 && e.parentId) {
                const gx = Math.floor(e.physics.position.x / 50);
                const gy = Math.floor(e.physics.position.y / 50);
                const key = `${gx},${gy}`;

                const current = mutationGrid.get(key) || 0;
                mutationGrid.set(key, current + 1);
            }
        });

        // Convert to hotspots
        mutationGrid.forEach((count, key) => {
            if (count >= 2) {
                const [gx, gy] = key.split(',').map(Number);
                this.mutationHotspots.push({
                    x: gx * 50 + 25,
                    y: gy * 50 + 25,
                    intensity: Math.min(1, count / 5)
                });
            }
        });
    }

    /**
     * Get resource density at a world position
     */
    getResourceAt(worldX: number, worldY: number): number {
        const gx = Math.floor(worldX / this.cellSize);
        const gy = Math.floor(worldY / this.cellSize);

        if (gx < 0 || gx >= this.gridCellsX || gy < 0 || gy >= this.gridCellsY) {
            return 0;
        }

        return this.resourceGrid[gx][gy];
    }

    /**
     * Consume resources at a location
     */
    consumeResource(worldX: number, worldY: number, amount: number): number {
        const gx = Math.floor(worldX / this.cellSize);
        const gy = Math.floor(worldY / this.cellSize);

        if (gx < 0 || gx >= this.gridCellsX || gy < 0 || gy >= this.gridCellsY) {
            return 0;
        }

        const available = Math.min(this.resourceGrid[gx][gy], amount);
        this.resourceGrid[gx][gy] -= available;
        return available;
    }

    /**
     * Get overall ecosystem statistics
     */
    getEcologyStats(): EcologyStats {
        const speciesArray = Array.from(this.speciesData.values());
        const totalPopulation = speciesArray.reduce((sum, s) => sum + s.population, 0);

        // Shannon diversity index
        let diversityIndex = 0;
        if (totalPopulation > 0) {
            speciesArray.forEach(species => {
                const proportion = species.population / totalPopulation;
                if (proportion > 0) {
                    diversityIndex -= proportion * Math.log(proportion);
                }
            });
        }

        // Average extinction risk
        const avgExtinctionRisk = speciesArray.length > 0
            ? speciesArray.reduce((sum, s) => sum + s.extinctionRisk, 0) / speciesArray.length
            : 0;

        // Total resource availability
        let totalResources = 0;
        for (let x = 0; x < this.gridCellsX; x++) {
            for (let y = 0; y < this.gridCellsY; y++) {
                totalResources += this.resourceGrid[x][y];
            }
        }
        const maxResources = this.gridCellsX * this.gridCellsY * 100;

        return {
            speciesCount: speciesArray.length,
            totalPopulation,
            biodiversityIndex: diversityIndex,
            foodWebComplexity: this.foodWebLinks.length,
            averageExtinctionRisk: avgExtinctionRisk,
            resourceAvailability: totalResources / maxResources
        };
    }

    /**
     * Get species density heatmap data
     */
    getSpeciesDensityHeatmap(speciesId?: string): { x: number; y: number; value: number }[] {
        const densityGrid: Map<string, number> = new Map();

        // This will be populated from entities in the main loop
        // For now, return territories as density indicators
        return this.territories.map(t => ({
            x: t.center.x,
            y: t.center.y,
            value: t.ownerId === speciesId || !speciesId ? 1 : 0.2
        }));
    }

    /**
     * Reset ecology system
     */
    reset(): void {
        this.speciesData.clear();
        this.foodWebLinks = [];
        this.territories = [];
        this.migrationRoutes = [];
        this.mutationHotspots = [];
        this.initializeResourceGrid();
    }
}
