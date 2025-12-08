/**
 * ECHOSEED Spatial Partitioning System
 * Quadtree implementation for efficient collision detection
 * Optimizes from O(n²) to O(n log n) for large populations
 */

import { Entity, Vector2 } from '../../types';

interface Rectangle {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface QuadTreeConfig {
    maxEntities: number;
    maxDepth: number;
}

const DEFAULT_CONFIG: QuadTreeConfig = {
    maxEntities: 8,
    maxDepth: 8
};

export class QuadTree {
    bounds: Rectangle;
    entities: Entity[] = [];
    children: QuadTree[] | null = null;
    depth: number;
    config: QuadTreeConfig;

    constructor(bounds: Rectangle, depth: number = 0, config: QuadTreeConfig = DEFAULT_CONFIG) {
        this.bounds = bounds;
        this.depth = depth;
        this.config = config;
    }

    /**
     * Clear the quadtree
     */
    clear(): void {
        this.entities = [];
        if (this.children) {
            this.children.forEach(child => child.clear());
            this.children = null;
        }
    }

    /**
     * Split node into 4 children
     */
    private subdivide(): void {
        const { x, y, width, height } = this.bounds;
        const halfW = width / 2;
        const halfH = height / 2;

        this.children = [
            new QuadTree({ x, y, width: halfW, height: halfH }, this.depth + 1, this.config),
            new QuadTree({ x: x + halfW, y, width: halfW, height: halfH }, this.depth + 1, this.config),
            new QuadTree({ x, y: y + halfH, width: halfW, height: halfH }, this.depth + 1, this.config),
            new QuadTree({ x: x + halfW, y: y + halfH, width: halfW, height: halfH }, this.depth + 1, this.config),
        ];
    }

    /**
     * Check if point is in bounds
     */
    private contains(pos: Vector2): boolean {
        return (
            pos.x >= this.bounds.x &&
            pos.x < this.bounds.x + this.bounds.width &&
            pos.y >= this.bounds.y &&
            pos.y < this.bounds.y + this.bounds.height
        );
    }

    /**
     * Check if bounds intersect
     */
    private intersects(range: Rectangle): boolean {
        return !(
            range.x > this.bounds.x + this.bounds.width ||
            range.x + range.width < this.bounds.x ||
            range.y > this.bounds.y + this.bounds.height ||
            range.y + range.height < this.bounds.y
        );
    }

    /**
     * Insert an entity into the quadtree
     */
    insert(entity: Entity): boolean {
        if (!this.contains(entity.physics.position)) {
            return false;
        }

        if (this.children === null) {
            if (this.entities.length < this.config.maxEntities || this.depth >= this.config.maxDepth) {
                this.entities.push(entity);
                return true;
            }

            this.subdivide();
            // Re-insert existing entities into children
            for (const e of this.entities) {
                for (const child of this.children!) {
                    if (child.insert(e)) break;
                }
            }
            this.entities = [];
        }

        for (const child of this.children!) {
            if (child.insert(entity)) return true;
        }

        return false;
    }

    /**
     * Query all entities within a range
     */
    query(range: Rectangle, found: Entity[] = []): Entity[] {
        if (!this.intersects(range)) {
            return found;
        }

        for (const entity of this.entities) {
            const pos = entity.physics.position;
            if (
                pos.x >= range.x &&
                pos.x < range.x + range.width &&
                pos.y >= range.y &&
                pos.y < range.y + range.height
            ) {
                found.push(entity);
            }
        }

        if (this.children) {
            for (const child of this.children) {
                child.query(range, found);
            }
        }

        return found;
    }

    /**
     * Query entities within radius of a point
     */
    queryRadius(center: Vector2, radius: number): Entity[] {
        const range: Rectangle = {
            x: center.x - radius,
            y: center.y - radius,
            width: radius * 2,
            height: radius * 2
        };

        const candidates = this.query(range);
        const radiusSq = radius * radius;

        return candidates.filter(entity => {
            const dx = entity.physics.position.x - center.x;
            const dy = entity.physics.position.y - center.y;
            return dx * dx + dy * dy <= radiusSq;
        });
    }

    /**
     * Find all potential collision pairs efficiently
     */
    findCollisionPairs(): [Entity, Entity][] {
        const pairs: [Entity, Entity][] = [];
        this._findPairsRecursive(pairs, new Set<string>());
        return pairs;
    }

    private _findPairsRecursive(pairs: [Entity, Entity][], checked: Set<string>): void {
        // Check entities in this node against each other
        for (let i = 0; i < this.entities.length; i++) {
            for (let j = i + 1; j < this.entities.length; j++) {
                const key = `${this.entities[i].id}-${this.entities[j].id}`;
                if (!checked.has(key)) {
                    checked.add(key);
                    if (this._checkCollision(this.entities[i], this.entities[j])) {
                        pairs.push([this.entities[i], this.entities[j]]);
                    }
                }
            }
        }

        // Recurse into children
        if (this.children) {
            for (const child of this.children) {
                child._findPairsRecursive(pairs, checked);
            }
        }
    }

    private _checkCollision(a: Entity, b: Entity): boolean {
        const dx = a.physics.position.x - b.physics.position.x;
        const dy = a.physics.position.y - b.physics.position.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.physics.radius + b.physics.radius;
        return distSq < minDist * minDist;
    }

    /**
     * Get all entities in the tree
     */
    getAllEntities(): Entity[] {
        const all: Entity[] = [...this.entities];
        if (this.children) {
            for (const child of this.children) {
                all.push(...child.getAllEntities());
            }
        }
        return all;
    }

    /**
     * Get statistics about the tree
     */
    getStats(): { nodeCount: number; entityCount: number; maxDepth: number } {
        let nodeCount = 1;
        let entityCount = this.entities.length;
        let maxDepth = this.depth;

        if (this.children) {
            for (const child of this.children) {
                const childStats = child.getStats();
                nodeCount += childStats.nodeCount;
                entityCount += childStats.entityCount;
                maxDepth = Math.max(maxDepth, childStats.maxDepth);
            }
        }

        return { nodeCount, entityCount, maxDepth };
    }
}

/**
 * Spatial hash grid for fixed-size cells (even faster for uniform distributions)
 */
export class SpatialHashGrid {
    cellSize: number;
    cells: Map<string, Entity[]> = new Map();
    width: number;
    height: number;

    constructor(worldWidth: number, worldHeight: number, cellSize: number = 50) {
        this.width = worldWidth;
        this.height = worldHeight;
        this.cellSize = cellSize;
    }

    private getCellKey(x: number, y: number): string {
        const cx = Math.floor(x / this.cellSize);
        const cy = Math.floor(y / this.cellSize);
        return `${cx},${cy}`;
    }

    clear(): void {
        this.cells.clear();
    }

    insert(entity: Entity): void {
        const key = this.getCellKey(entity.physics.position.x, entity.physics.position.y);
        if (!this.cells.has(key)) {
            this.cells.set(key, []);
        }
        this.cells.get(key)!.push(entity);
    }

    insertAll(entities: Entity[]): void {
        this.clear();
        for (const entity of entities) {
            this.insert(entity);
        }
    }

    /**
     * Get entities in the same or neighboring cells
     */
    getNearby(entity: Entity): Entity[] {
        const nearby: Entity[] = [];
        const pos = entity.physics.position;
        const cx = Math.floor(pos.x / this.cellSize);
        const cy = Math.floor(pos.y / this.cellSize);

        // Check 3x3 grid of cells around entity
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                const key = `${cx + dx},${cy + dy}`;
                const cell = this.cells.get(key);
                if (cell) {
                    for (const other of cell) {
                        if (other.id !== entity.id) {
                            nearby.push(other);
                        }
                    }
                }
            }
        }

        return nearby;
    }

    /**
     * Find all collision pairs efficiently using spatial hashing
     */
    findCollisionPairs(): [Entity, Entity][] {
        const pairs: [Entity, Entity][] = [];
        const checked = new Set<string>();

        for (const [_, entities] of this.cells) {
            for (const entity of entities) {
                const nearby = this.getNearby(entity);
                for (const other of nearby) {
                    // Ensure we don't check same pair twice
                    const key = entity.id < other.id
                        ? `${entity.id}-${other.id}`
                        : `${other.id}-${entity.id}`;

                    if (!checked.has(key)) {
                        checked.add(key);
                        if (this.checkCollision(entity, other)) {
                            pairs.push([entity, other]);
                        }
                    }
                }
            }
        }

        return pairs;
    }

    private checkCollision(a: Entity, b: Entity): boolean {
        const dx = a.physics.position.x - b.physics.position.x;
        const dy = a.physics.position.y - b.physics.position.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.physics.radius + b.physics.radius;
        return distSq < minDist * minDist;
    }

    /**
     * Query entities within radius
     */
    queryRadius(center: Vector2, radius: number): Entity[] {
        const nearby: Entity[] = [];
        const radiusSq = radius * radius;

        const minCx = Math.floor((center.x - radius) / this.cellSize);
        const maxCx = Math.floor((center.x + radius) / this.cellSize);
        const minCy = Math.floor((center.y - radius) / this.cellSize);
        const maxCy = Math.floor((center.y + radius) / this.cellSize);

        for (let cx = minCx; cx <= maxCx; cx++) {
            for (let cy = minCy; cy <= maxCy; cy++) {
                const key = `${cx},${cy}`;
                const cell = this.cells.get(key);
                if (cell) {
                    for (const entity of cell) {
                        const dx = entity.physics.position.x - center.x;
                        const dy = entity.physics.position.y - center.y;
                        if (dx * dx + dy * dy <= radiusSq) {
                            nearby.push(entity);
                        }
                    }
                }
            }
        }

        return nearby;
    }
}
