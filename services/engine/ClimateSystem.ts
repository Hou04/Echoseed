
import { Entity, EntityType, WorldConfig, Vector2 } from '../../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../constants';

/**
 * ECHOSEED Climate System
 * Simulates temperature, humidity, and environmental conditions
 */

export interface ClimateCell {
    temperature: number;     // -50 to 50 Celsius
    humidity: number;        // 0 to 100%
    pressure: number;        // 900 to 1100 hPa
    windDirection: Vector2;  // Normalized wind vector
    windSpeed: number;       // 0 to 50 m/s
    elevation: number;       // 0 to 1000m
}

export interface ClimateGrid {
    cells: ClimateCell[][];
    width: number;
    height: number;
    cellSize: number;
}

export class ClimateSystem {
    grid: ClimateGrid;
    private cellsX: number;
    private cellsY: number;

    constructor(cellSize: number = 50) {
        this.cellsX = Math.ceil(CANVAS_WIDTH / cellSize);
        this.cellsY = Math.ceil(CANVAS_HEIGHT / cellSize);

        this.grid = {
            cells: [],
            width: this.cellsX,
            height: this.cellsY,
            cellSize
        };

        this.initializeGrid();
    }

    private initializeGrid(): void {
        this.grid.cells = [];

        for (let x = 0; x < this.cellsX; x++) {
            this.grid.cells[x] = [];
            for (let y = 0; y < this.cellsY; y++) {
                // Create initial climate conditions with some natural variation
                const baseTemp = 20 + (Math.random() - 0.5) * 10;
                const baseHumidity = 50 + (Math.random() - 0.5) * 30;

                // Elevation based on distance from center (simple bowl terrain)
                const centerX = this.cellsX / 2;
                const centerY = this.cellsY / 2;
                const distFromCenter = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                const elevation = distFromCenter * 20;

                this.grid.cells[x][y] = {
                    temperature: baseTemp - (elevation * 0.006), // Temperature lapse rate
                    humidity: Math.min(100, baseHumidity + (elevation * 0.02)),
                    pressure: 1013 - (elevation * 0.12), // Pressure decreases with altitude
                    windDirection: { x: Math.random() - 0.5, y: Math.random() - 0.5 },
                    windSpeed: Math.random() * 10,
                    elevation
                };
            }
        }
    }

    /**
     * Get climate conditions at a specific world position
     */
    getClimateAt(worldX: number, worldY: number): ClimateCell {
        const cellX = Math.floor(worldX / this.grid.cellSize);
        const cellY = Math.floor(worldY / this.grid.cellSize);

        // Clamp to grid bounds
        const x = Math.max(0, Math.min(this.cellsX - 1, cellX));
        const y = Math.max(0, Math.min(this.cellsY - 1, cellY));

        return this.grid.cells[x][y];
    }

    /**
     * Update climate simulation
     */
    update(config: WorldConfig, entities: Entity[]): void {
        // Heat diffusion between cells
        const newCells: ClimateCell[][] = JSON.parse(JSON.stringify(this.grid.cells));

        for (let x = 0; x < this.cellsX; x++) {
            for (let y = 0; y < this.cellsY; y++) {
                const cell = this.grid.cells[x][y];
                let tempSum = 0;
                let neighbors = 0;

                // Average with neighbors (heat conduction)
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dy = -1; dy <= 1; dy++) {
                        const nx = x + dx;
                        const ny = y + dy;
                        if (nx >= 0 && nx < this.cellsX && ny >= 0 && ny < this.cellsY) {
                            tempSum += this.grid.cells[nx][ny].temperature;
                            neighbors++;
                        }
                    }
                }

                // Diffusion coefficient based on world temperature config
                const diffusionRate = 0.1 * (config.temperature / 50);
                newCells[x][y].temperature = cell.temperature * (1 - diffusionRate) +
                    (tempSum / neighbors) * diffusionRate;

                // Evaporation/condensation cycle
                if (newCells[x][y].temperature > 25 && newCells[x][y].humidity > 30) {
                    newCells[x][y].humidity -= 0.1; // Evaporation
                } else if (newCells[x][y].temperature < 10 && newCells[x][y].humidity < 90) {
                    newCells[x][y].humidity += 0.1; // Condensation
                }

                // Wind simulation - simple convection
                const tempDiff = cell.temperature - (tempSum / neighbors);
                newCells[x][y].windSpeed = Math.abs(tempDiff) * 0.5;

                // Update wind direction based on pressure gradients
                if (x > 0 && x < this.cellsX - 1) {
                    const pressureDiffX = this.grid.cells[x - 1][y].pressure - this.grid.cells[x + 1][y].pressure;
                    newCells[x][y].windDirection.x = pressureDiffX * 0.01;
                }
                if (y > 0 && y < this.cellsY - 1) {
                    const pressureDiffY = this.grid.cells[x][y - 1].pressure - this.grid.cells[x][y + 1].pressure;
                    newCells[x][y].windDirection.y = pressureDiffY * 0.01;
                }
            }
        }

        // Apply entity heat signatures (agents generate heat)
        entities.forEach(entity => {
            if (entity.type === EntityType.BIO_AGENT) {
                const climate = this.getClimateAt(entity.physics.position.x, entity.physics.position.y);
                const cellX = Math.floor(entity.physics.position.x / this.grid.cellSize);
                const cellY = Math.floor(entity.physics.position.y / this.grid.cellSize);

                if (cellX >= 0 && cellX < this.cellsX && cellY >= 0 && cellY < this.cellsY) {
                    // Biological heat generation
                    newCells[cellX][cellY].temperature += 0.01 * (entity.energy / 100);
                }
            }
        });

        this.grid.cells = newCells;
    }

    /**
     * Get temperature heatmap data for visualization
     */
    getTemperatureHeatmap(): { x: number; y: number; value: number }[] {
        const data: { x: number; y: number; value: number }[] = [];

        for (let x = 0; x < this.cellsX; x++) {
            for (let y = 0; y < this.cellsY; y++) {
                const cell = this.grid.cells[x][y];
                data.push({
                    x: x * this.grid.cellSize + this.grid.cellSize / 2,
                    y: y * this.grid.cellSize + this.grid.cellSize / 2,
                    value: (cell.temperature + 50) / 100 // Normalize to 0-1
                });
            }
        }

        return data;
    }

    /**
     * Apply climate effects to an entity
     */
    applyClimateEffects(entity: Entity, config: WorldConfig): void {
        if (entity.type !== EntityType.BIO_AGENT) return;

        const climate = this.getClimateAt(entity.physics.position.x, entity.physics.position.y);

        // Wind pushes entities
        entity.physics.acceleration.x += climate.windDirection.x * climate.windSpeed * 0.001;
        entity.physics.acceleration.y += climate.windDirection.y * climate.windSpeed * 0.001;

        // Temperature affects metabolism
        const optimalTemp = 20;
        const tempStress = Math.abs(climate.temperature - optimalTemp) / 30;
        entity.energy -= tempStress * 0.05; // Energy cost for temperature regulation

        // Humidity affects water loss
        if (climate.humidity < 30) {
            entity.energy -= 0.02; // Dehydration in dry conditions
        }
    }

    /**
     * Reset to default climate
     */
    reset(): void {
        this.initializeGrid();
    }
}
