
import { Entity, WorldConfig, SimulationStats, CausalEvent, TimeFrame, TimelineBranch, RewindPolicy } from '../../types';

export class TimeSystem {
  branches: Map<string, TimelineBranch> = new Map();
  currentBranchId: string;
  chronalEnergy: number = 1000; // Starting budget
  rewindPolicy: RewindPolicy = 'ENTROPY';
  
  // Paradox Prevention
  maxBranches: number = 10;
  
  constructor() {
    this.currentBranchId = 'root';
    this.branches.set('root', {
      id: 'root',
      parentId: null,
      startTick: 0,
      frames: [],
      active: true
    });
  }

  public recordFrame(
    tick: number, 
    entities: Entity[], 
    config: WorldConfig, 
    stats: SimulationStats, 
    causalLog: CausalEvent[]
  ): void {
    const branch = this.branches.get(this.currentBranchId);
    if (!branch) return;

    // Optimization: Only save keyframes every X ticks, or deep copy heavily.
    // For this simulation scale, we deep copy every frame (memory heavy, but accurate for demo).
    // In production, use Delta Compression.
    const snapshot: TimeFrame = {
      tick,
      entities: JSON.parse(JSON.stringify(entities)), // Deep copy
      config: { ...config },
      stats: { ...stats },
      causalLog: [...causalLog],
      timestamp: Date.now()
    };

    branch.frames.push(snapshot);
    
    // Regenerate Chronal Energy slowly (Time heals)
    if (this.chronalEnergy < 1000) this.chronalEnergy += 0.5;
  }

  public getFrame(tick: number): TimeFrame | null {
    // Traverse back up the tree to find the frame
    let branchId: string | null = this.currentBranchId;
    
    while (branchId) {
      const branch = this.branches.get(branchId);
      if (!branch) break;

      const frame = branch.frames.find(f => f.tick === tick);
      if (frame) return JSON.parse(JSON.stringify(frame)); // Return copy to prevent mutation of history

      if (tick < branch.startTick) {
        branchId = branch.parentId;
      } else {
        // Tick implies it should be in this branch but isn't.
        break;
      }
    }
    return null;
  }

  public calculateRewindCost(currentTick: number, targetTick: number, currentEntropy: number): number {
    const deltaT = currentTick - targetTick;
    if (deltaT <= 0) return 0;

    switch (this.rewindPolicy) {
      case 'FREE': return 0;
      case 'LINEAR': return deltaT * 0.5;
      case 'EXPONENTIAL': return Math.pow(deltaT, 1.2) * 0.1;
      case 'ENTROPY': 
        // Harder to rewind high entropy (chaos) back to order
        return deltaT * (currentEntropy + 1) * 0.5;
      default: return deltaT;
    }
  }

  /**
   * Attempts to jump to a specific tick.
   * If modifying history, it spawns a NEW BRANCH to avoid Grandfather Paradoxes.
   */
  public rewind(targetTick: number, currentEntropy: number): TimeFrame | null {
    const frame = this.getFrame(targetTick);
    if (!frame) return null;

    const cost = this.calculateRewindCost(frame.tick + 10, targetTick, currentEntropy); // approx current tick
    if (cost > this.chronalEnergy) {
      console.warn("Insufficient Chronal Energy for Time Travel");
      return null;
    }

    this.chronalEnergy -= cost;

    // BRANCHING LOGIC:
    // We do not overwrite history. We create a new branch starting at this tick.
    const newBranchId = `branch_${targetTick}_${Math.random().toString(36).substr(2, 5)}`;
    
    // Find the parent branch that contained this tick
    let parentBranchId = this.currentBranchId;
    let scanner: string | null = this.currentBranchId;
    while (scanner) {
        const b = this.branches.get(scanner);
        if (b && b.startTick <= targetTick) {
            parentBranchId = b.id;
            break;
        }
        scanner = b ? b.parentId : null;
    }

    const newBranch: TimelineBranch = {
      id: newBranchId,
      parentId: parentBranchId,
      startTick: targetTick,
      frames: [], // Starts empty, will fill as we simulate forward
      active: true
    };

    this.branches.set(newBranchId, newBranch);
    this.currentBranchId = newBranchId;

    return frame;
  }

  public getTreeStructure(): TimelineBranch[] {
    return Array.from(this.branches.values());
  }
}
