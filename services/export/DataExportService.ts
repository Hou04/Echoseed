
import { Entity, WorldConfig, SimulationStats, Experiment, CausalEvent, Genome } from '../../types';

/**
 * ECHOSEED Data Export Service
 * Provides scientific data export for research and reproducibility
 */

export interface TimeSeriesDataPoint {
    tick: number;
    timestamp: number;
    entityCount: number;
    avgEnergy: number;
    totalEntropy: number;
    speciesCount: number;
    biodiversityIndex: number;
    extinctionRisk: number;
    resourceAvailability: number;
}

export interface ExperimentSnapshot {
    experimentId: string;
    timestamp: number;
    config: WorldConfig;
    stats: SimulationStats;
    entities: Entity[];
    causalEvents: CausalEvent[];
    checksumHash: string;
}

export interface SpeciesSnapshot {
    speciesId: string;
    population: number;
    avgGenome: {
        speedTrait: number;
        senseRadius: number;
        metabolismRate: number;
        diet: number;
    };
    geographicCenter: { x: number; y: number };
    extinctionRisk: number;
}

export class DataExportService {
    private timeSeriesData: TimeSeriesDataPoint[] = [];
    private maxDataPoints: number = 10000;

    /**
     * Record a time series data point
     */
    recordDataPoint(
        tick: number,
        stats: SimulationStats,
        speciesCount: number,
        biodiversityIndex: number,
        extinctionRisk: number,
        resourceAvailability: number
    ): void {
        const dataPoint: TimeSeriesDataPoint = {
            tick,
            timestamp: Date.now(),
            entityCount: stats.entityCount,
            avgEnergy: stats.avgEnergy,
            totalEntropy: stats.totalEntropy,
            speciesCount,
            biodiversityIndex,
            extinctionRisk,
            resourceAvailability
        };

        this.timeSeriesData.push(dataPoint);

        // Limit memory usage
        if (this.timeSeriesData.length > this.maxDataPoints) {
            // Keep every 10th point for older data
            const keepEvery = 10;
            const compacted = this.timeSeriesData.filter((_, i) => i % keepEvery === 0 || i > this.maxDataPoints - 1000);
            this.timeSeriesData = compacted;
        }
    }

    /**
     * Export time series data as CSV
     */
    exportTimeSeriesCSV(): string {
        const headers = [
            'tick',
            'timestamp',
            'entityCount',
            'avgEnergy',
            'totalEntropy',
            'speciesCount',
            'biodiversityIndex',
            'extinctionRisk',
            'resourceAvailability'
        ];

        const rows = this.timeSeriesData.map(dp => [
            dp.tick,
            dp.timestamp,
            dp.entityCount,
            dp.avgEnergy.toFixed(2),
            dp.totalEntropy.toFixed(4),
            dp.speciesCount,
            dp.biodiversityIndex.toFixed(4),
            dp.extinctionRisk.toFixed(4),
            dp.resourceAvailability.toFixed(4)
        ].join(','));

        return [headers.join(','), ...rows].join('\n');
    }

    /**
     * Export time series data as JSON
     */
    exportTimeSeriesJSON(): string {
        return JSON.stringify({
            exportedAt: new Date().toISOString(),
            dataPoints: this.timeSeriesData
        }, null, 2);
    }

    /**
     * Export full experiment snapshot
     */
    exportExperimentSnapshot(
        experimentId: string,
        config: WorldConfig,
        stats: SimulationStats,
        entities: Entity[],
        causalEvents: CausalEvent[]
    ): ExperimentSnapshot {
        // Create a deterministic hash for reproducibility verification
        const checksumData = JSON.stringify({
            config,
            entityCount: entities.length,
            tick: stats.tick
        });
        const checksumHash = this.simpleHash(checksumData);

        return {
            experimentId,
            timestamp: Date.now(),
            config,
            stats,
            entities: entities.map(e => ({
                ...e,
                // Deep copy physics to avoid reference issues
                physics: { ...e.physics, position: { ...e.physics.position }, velocity: { ...e.physics.velocity }, acceleration: { ...e.physics.acceleration } },
                genome: e.genome ? { ...e.genome, brain: { weights: [...e.genome.brain.weights] } } : undefined
            })),
            causalEvents: [...causalEvents],
            checksumHash
        };
    }

    /**
     * Export species data for phylogenetic analysis
     */
    exportSpeciesData(entities: Entity[]): SpeciesSnapshot[] {
        const speciesMap: Map<string, Entity[]> = new Map();

        entities.forEach(e => {
            if (e.type !== 'BIO_AGENT' || !e.genome) return;

            const speciesId = e.genome.speciesId;
            if (!speciesMap.has(speciesId)) {
                speciesMap.set(speciesId, []);
            }
            speciesMap.get(speciesId)!.push(e);
        });

        const snapshots: SpeciesSnapshot[] = [];

        speciesMap.forEach((members, speciesId) => {
            if (members.length === 0) return;

            // Calculate averages
            let totalSpeed = 0, totalSense = 0, totalMetabolism = 0, totalDiet = 0;
            let totalX = 0, totalY = 0;

            members.forEach(m => {
                if (m.genome) {
                    totalSpeed += m.genome.speedTrait;
                    totalSense += m.genome.senseRadius;
                    totalMetabolism += m.genome.metabolismRate;
                    totalDiet += m.genome.diet;
                }
                totalX += m.physics.position.x;
                totalY += m.physics.position.y;
            });

            const n = members.length;

            // Calculate extinction risk
            let extinctionRisk = 0;
            if (n < 3) extinctionRisk = 0.8;
            else if (n < 5) extinctionRisk = 0.5;
            else if (n < 10) extinctionRisk = 0.2;

            snapshots.push({
                speciesId,
                population: n,
                avgGenome: {
                    speedTrait: totalSpeed / n,
                    senseRadius: totalSense / n,
                    metabolismRate: totalMetabolism / n,
                    diet: totalDiet / n
                },
                geographicCenter: { x: totalX / n, y: totalY / n },
                extinctionRisk
            });
        });

        return snapshots;
    }

    /**
     * Generate a DOI-style citation for an experiment
     */
    generateCitation(experiment: Experiment): { apa: string; bibtex: string } {
        const date = new Date(experiment.timestamp);
        const year = date.getFullYear();
        const dateStr = date.toISOString().split('T')[0];

        const apa = `${experiment.author}. (${year}). ${experiment.name}. ECHOSEED Simulation Platform. ${experiment.doi}. Retrieved ${dateStr}.`;

        const bibtex = `@misc{${experiment.id},
  author = {${experiment.author}},
  title = {${experiment.name}},
  year = {${year}},
  howpublished = {ECHOSEED Simulation Platform},
  doi = {${experiment.doi}},
  note = {Tags: ${experiment.tags.join(', ')}}
}`;

        return { apa, bibtex };
    }

    /**
     * Export genome lineage tree
     */
    exportGenomeLineage(entities: Entity[]): { nodes: any[]; edges: any[] } {
        const nodes: { id: string; speciesId: string; energy: number; fitness: number }[] = [];
        const edges: { source: string; target: string }[] = [];

        entities.forEach(e => {
            if (e.type !== 'BIO_AGENT') return;

            nodes.push({
                id: e.id,
                speciesId: e.genome?.speciesId || 'UNKNOWN',
                energy: e.energy,
                fitness: e.fitness
            });

            if (e.parentId) {
                edges.push({
                    source: e.parentId,
                    target: e.id
                });
            }
        });

        return { nodes, edges };
    }

    /**
     * Simple hash function for checksums
     */
    private simpleHash(str: string): string {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return 'ECHO-' + Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
    }

    /**
     * Get time series data for charting
     */
    getTimeSeriesData(): TimeSeriesDataPoint[] {
        return this.timeSeriesData;
    }

    /**
     * Clear all recorded data
     */
    reset(): void {
        this.timeSeriesData = [];
    }

    /**
     * Trigger file download in browser
     */
    downloadFile(content: string, filename: string, type: string = 'text/csv'): void {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}
