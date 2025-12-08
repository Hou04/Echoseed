
import { Entity, EntityType, WorldConfig, Genome } from '../../types';

export class BiologySystem {
  
  /**
   * Analyzes the genome to determine Species ID and Visual Phenotype (Color).
   */
  public static assessPhenotype(weights: number[], speedTrait: number, diet: number): { speciesId: string, color: string } {
    // 1. Calculate Species ID (Genetic Signature)
    const quantize = (n: number) => (Math.round(n * 2) / 2).toFixed(1);
    const signature = weights.map(quantize).join(',') + '|' + quantize(speedTrait) + '|' + quantize(diet);
    
    // Hash the signature
    let hash = 0;
    for (let i = 0; i < signature.length; i++) {
        hash = ((hash << 5) - hash) + signature.charCodeAt(i);
        hash |= 0;
    }
    const speciesId = "SPC-" + Math.abs(hash).toString(16).toUpperCase().slice(0, 4);

    // 2. Calculate Color (Phenotypic Visual)
    const thrustSum = weights.slice(0, 4).reduce((a, b) => a + b, 0);
    const turnSum = weights.slice(4, 8).reduce((a, b) => a + b, 0);
    
    // Map Strategy to Hue 
    const angle = Math.atan2(turnSum, thrustSum); 
    let hue = (angle * (180 / Math.PI)); 
    if(hue < 0) hue += 360;

    // Diet Shifts Hue: Herbivores (Green/Blue) vs Carnivores (Red/Magenta)
    // We offset the calculated hue based on diet
    if (diet > 0.6) {
        hue = 0 + (hue * 0.2); // Shift towards Red (0)
    } else {
        hue = 120 + (hue * 0.2); // Shift towards Green (120)
    }

    // Map Magnitude to Saturation
    const magnitude = Math.sqrt(thrustSum*thrustSum + turnSum*turnSum);
    const sat = Math.min(100, Math.max(50, magnitude * 30));

    const color = `hsl(${Math.round(hue)}, ${Math.round(sat)}%, 60%)`;

    return { speciesId, color };
  }

  public static createRandomGenome(): Genome {
    const weights = [];
    for(let i=0; i<8; i++) {
        weights.push((Math.random() * 2) - 1);
    }
    
    const speed = 0.5 + Math.random();
    const diet = Math.random(); // Random diet
    const { speciesId, color } = this.assessPhenotype(weights, speed, diet);

    return {
      speciesId,
      color,
      speedTrait: speed,
      senseRadius: 100,
      metabolismRate: 0.1,
      diet,
      brain: { weights }
    };
  }

  private static calculateReward(agent: Entity, energyDelta: number): number {
    let r = 0.1; 
    if (energyDelta > 0) r += energyDelta;
    return r;
  }

  static updateAgent(agent: Entity, entities: Entity[], config: WorldConfig): void {
    if (agent.type !== EntityType.BIO_AGENT || !agent.genome) return;

    const isCarnivore = agent.genome.diet > 0.5;

    // 1. SENSORS (Inputs) & OVERRIDE TARGETING
    let nearestTarget: Entity | null = null;
    let nearestThreat: Entity | null = null; // Used for Flee override
    let minDist = agent.genome.senseRadius;
    let minThreatDist = agent.genome.senseRadius;
    let foundTarget = false;

    // If overriding, we might scan differently, but for efficiency we do one pass
    const isForcedSeek = agent.overrideAction === 'FORCE_SEEK';
    const isForcedFlee = agent.overrideAction === 'FORCE_FLEE';

    for (const other of entities) {
      if (other.id === agent.id) continue;
      
      const dx = other.physics.position.x - agent.physics.position.x;
      const dy = other.physics.position.y - agent.physics.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > agent.genome.senseRadius * 1.5) continue; // Optimization

      // -- Normal Behavior / Forced Seek Logic --
      let isValidTarget = false;
      if (isForcedSeek) {
          // If forced seek, look for resources regardless of diet
          if (other.type === EntityType.RESOURCE) isValidTarget = true;
      } else {
          // Natural behavior
          if (isCarnivore) {
            if (other.type === EntityType.BIO_AGENT && other.physics.mass < agent.physics.mass * 1.2) {
                isValidTarget = true;
            }
          } else {
            if (other.type === EntityType.RESOURCE) isValidTarget = true;
          }
      }

      if (isValidTarget && dist < minDist) {
        minDist = dist;
        nearestTarget = other;
        foundTarget = true;
      }

      // -- Forced Flee Logic --
      if (isForcedFlee && other.type === EntityType.BIO_AGENT) {
          if (dist < minThreatDist) {
              minThreatDist = dist;
              nearestThreat = other;
          }
      }
    }

    const inputBias = 1.0;
    const inputEnergy = Math.min(agent.energy / 200, 1.0);
    const inputDist = foundTarget ? minDist / agent.genome.senseRadius : 1.0;
    
    let inputAngle = 0;
    // Calculate angle to standard target
    if (foundTarget && nearestTarget) {
      const dx = nearestTarget.physics.position.x - agent.physics.position.x;
      const dy = nearestTarget.physics.position.y - agent.physics.position.y;
      const targetAngle = Math.atan2(dy, dx);
      const currentAngle = Math.atan2(agent.physics.velocity.y, agent.physics.velocity.x) || 0;
      
      let angleDiff = targetAngle - currentAngle;
      while (angleDiff <= -Math.PI) angleDiff += Math.PI * 2;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      
      inputAngle = angleDiff / Math.PI; // -1 to 1
    }

    // 2. DECISION MAKING (Brain vs Override)
    let outputThrust = 0;
    let outputTurn = 0;

    if (agent.overrideAction) {
        // --- OVERRIDE LOGIC ---
        if (agent.overrideAction === 'FORCE_SEEK') {
            if (nearestTarget) {
                // Steer directly towards target
                outputThrust = 1.0;
                // Reuse inputAngle which is already angle to nearestTarget
                outputTurn = inputAngle * 2.0; // Strong steering
            } else {
                // Scan surroundings if no target found
                outputThrust = 0.5;
                outputTurn = 1.0; // Spin to find food
            }
        } else if (agent.overrideAction === 'FORCE_FLEE') {
             if (nearestThreat) {
                // Steer AWAY from threat
                const dx = agent.physics.position.x - nearestThreat.physics.position.x;
                const dy = agent.physics.position.y - nearestThreat.physics.position.y;
                const fleeAngle = Math.atan2(dy, dx); // Vector pointing away
                const currentAngle = Math.atan2(agent.physics.velocity.y, agent.physics.velocity.x) || 0;
                
                let angleDiff = fleeAngle - currentAngle;
                while (angleDiff <= -Math.PI) angleDiff += Math.PI * 2;
                while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

                outputThrust = 1.0;
                outputTurn = angleDiff * 2.0;
             } else {
                 outputThrust = 0; // Safe
                 outputTurn = 0;
             }
        }

    } else {
        // --- NEURAL NETWORK LOGIC ---
        const w = agent.genome.brain.weights;
        
        // Output 1: Thrust
        const thrustSum = 
        (w[0] * inputBias) + 
        (w[1] * inputEnergy) + 
        (w[2] * inputDist) + 
        (w[3] * inputAngle);
        outputThrust = Math.max(-1.0, Math.min(1.0, thrustSum));

        // Output 2: Turn
        const turnSum = 
        (w[4] * inputBias) + 
        (w[5] * inputEnergy) + 
        (w[6] * inputDist) + 
        (w[7] * inputAngle);
        outputTurn = Math.max(-1.0, Math.min(1.0, turnSum));
    }

    // 3. ACTUATORS
    if (Math.abs(outputTurn) > 0.01 || Math.abs(outputThrust) > 0.01) {
        const currentSpeed = Math.sqrt(agent.physics.velocity.x**2 + agent.physics.velocity.y**2) + 0.01;
        const currentAngle = Math.atan2(agent.physics.velocity.y, agent.physics.velocity.x);
        // Overrides get tighter turning radius and BOOSTED speed
        const turnSpeed = agent.overrideAction ? 0.3 : 0.2;
        const speedBoost = agent.overrideAction ? 1.5 : 1.0;

        const newAngle = currentAngle + (outputTurn * turnSpeed); 
        
        agent.physics.velocity.x = Math.cos(newAngle) * currentSpeed;
        agent.physics.velocity.y = Math.sin(newAngle) * currentSpeed;
    }

    // Force application (Acceleration)
    // Override gives 50% extra force to simulate "Adrenaline"
    const overrideBoost = agent.overrideAction ? 1.5 : 1.0;
    const forceMag = outputThrust * agent.genome.speedTrait * 0.2 * overrideBoost;
    
    const angle = Math.atan2(agent.physics.velocity.y, agent.physics.velocity.x);
    agent.physics.acceleration.x += Math.cos(angle) * forceMag;
    agent.physics.acceleration.y += Math.sin(angle) * forceMag;


    // 4. METABOLISM & FEEDING
    const startEnergy = agent.energy;
    // Overriding is exhausting
    const efficiency = agent.overrideAction ? 1.5 : 1.0;
    const metabolicCost = (agent.genome.metabolismRate + (Math.abs(outputThrust) * 0.1)) * efficiency;
    agent.energy -= metabolicCost;

    if (foundTarget && nearestTarget && minDist < (agent.physics.radius + nearestTarget.physics.radius)) {
      // Feeding Logic
      const nutrition = nearestTarget.energy;
      agent.energy += nutrition;
      
      // Kill/Consume target
      if (nearestTarget.type === EntityType.BIO_AGENT) {
        nearestTarget.energy = -100; // Kill agent
      } else {
        nearestTarget.energy = -1; // Consume resource
      }
    }

    const energyDelta = agent.energy - startEnergy;
    agent.fitness += BiologySystem.calculateReward(agent, energyDelta);
  }

  static reproduce(agent: Entity, config: WorldConfig, currentPopulation: number): Entity | null {
    if (agent.energy > 200) { 
      agent.energy -= 100;
      
      // Genetic Drift Logic
      // Scale drift magnitude inversely with population size.
      // E.g., Pop 5 -> Factor 2.0 | Pop 100 -> Factor 0.1
      const driftMagnitude = config.geneticDrift * (10 / Math.max(1, currentPopulation));

      const mutate = (val: number, rate: number, drift: number) => {
          // Standard mutation
          let newVal = val + (Math.random() - 0.5) * rate;
          // Genetic Drift (Random Walk)
          if (drift > 0) {
             newVal += (Math.random() - 0.5) * drift;
          }
          return newVal;
      };

      // 1. Mutate Physical Traits
      const newSpeed = Math.abs(mutate(agent.genome!.speedTrait, config.mutationRate, driftMagnitude));
      const newSense = Math.abs(mutate(agent.genome!.senseRadius, config.mutationRate * 100, driftMagnitude * 50));
      const newDiet = Math.max(0, Math.min(1, mutate(agent.genome!.diet, config.mutationRate, driftMagnitude)));
      
      // 2. Mutate Brain
      const newWeights = agent.genome!.brain.weights.map(w => mutate(w, config.learningRate, driftMagnitude));

      // 3. Recalculate Phenotype
      const { speciesId, color } = this.assessPhenotype(newWeights, newSpeed, newDiet);

      const offspring: Entity = {
        id: `bio_${Date.now()}_${Math.random()}`,
        type: EntityType.BIO_AGENT,
        physics: {
          position: { ...agent.physics.position },
          velocity: { x: (Math.random() - 0.5), y: (Math.random() - 0.5) },
          acceleration: { x: 0, y: 0 },
          mass: agent.physics.mass,
          radius: agent.physics.radius
        },
        genome: {
          speciesId,
          color,
          speedTrait: newSpeed,
          senseRadius: newSense,
          metabolismRate: agent.genome!.metabolismRate,
          diet: newDiet,
          brain: { weights: newWeights }
        },
        energy: 50,
        age: 0,
        fitness: 0,
        overrideAction: null
      };
      return offspring;
    }
    return null;
  }
}
