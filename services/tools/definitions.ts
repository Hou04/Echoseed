
import { FunctionDeclaration, Type } from "@google/genai";

export const editWorldTool: FunctionDeclaration = {
  name: "editWorld",
  description: "Modify the environmental properties of the simulation world such as temperature and resource abundance.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      temperature: {
        type: Type.NUMBER,
        description: "Global temperature in Celsius. Range -100 (Frozen) to 100 (Boiling)."
      },
      resourceSpawnRate: {
        type: Type.NUMBER,
        description: "Rate at which new resources spawn. Range 0.0 (Scarce) to 0.2 (Abundant)."
      }
    }
  }
};

export const evolveAgentsTool: FunctionDeclaration = {
  name: "evolveAgents",
  description: "Trigger specific evolutionary pressures or modify genetic parameters of biological agents.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      mutationRate: {
        type: Type.NUMBER,
        description: "Probability of physical genetic mutation. Range 0.0 (Stable) to 0.5 (Volatile)."
      },
      learningRate: {
        type: Type.NUMBER,
        description: "Rate of neural plasticity/weight mutation. Higher values mean faster adaptation but less stability. Range 0.1 to 1.0."
      },
      geneticDrift: {
        type: Type.NUMBER,
        description: "Magnitude of random genetic drift. Higher values cause random gene fluctuations independent of fitness, especially in small populations. Range 0.0 to 1.0."
      }
    }
  }
};

export const steerSimulationTool: FunctionDeclaration = {
  name: "steerSimulation",
  description: "Control the playback state and speed of the simulation engine.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: {
        type: Type.STRING,
        enum: ["PAUSE", "RESUME", "RESET", "SPEED"],
        description: "The action to perform on the simulation loop."
      },
      speed: {
        type: Type.NUMBER,
        description: "Time acceleration multiplier. 1.0 is normal speed, 10.0 is hyper-speed. Only used if action is SPEED or RESUME."
      }
    },
    required: ["action"]
  }
};

export const overridePhysicsTool: FunctionDeclaration = {
  name: "overridePhysics",
  description: "Override fundamental physics constants of the simulation universe like gravity and friction.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      gravity: {
        type: Type.NUMBER,
        description: "Gravitational force constant. Range 0.0 (Zero-G) to 2.0 (High-G)."
      },
      friction: {
        type: Type.NUMBER,
        description: "Atmospheric friction/drag coefficient. Range 0.8 (Thick Sludge) to 1.0 (Vacuum)."
      },
      viscosity: {
         type: Type.NUMBER,
         description: "Fluid viscosity. Range 0.0 to 1.0."
      }
    }
  }
};

export const createWorldTool: FunctionDeclaration = {
  name: "createWorld",
  description: "Generate a completely new simulation world based on a theme description. Use this when the user asks to create or generate a specific type of world (e.g. 'alien planet', 'desert', 'tundra').",
  parameters: {
    type: Type.OBJECT,
    properties: {
      themeName: { type: Type.STRING, description: "A creative name for the generated world (e.g. 'Neon Wasteland')." },
      config: {
        type: Type.OBJECT,
        properties: {
          gravity: { type: Type.NUMBER },
          friction: { type: Type.NUMBER },
          temperature: { type: Type.NUMBER },
          resourceSpawnRate: { type: Type.NUMBER },
          mutationRate: { type: Type.NUMBER },
        },
        required: ["gravity", "temperature"]
      },
      species: {
        type: Type.ARRAY,
        description: "List of 2-4 distinct biological species to inhabit the world.",
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            diet: { type: Type.NUMBER, description: "0.0 for Herbivore, 1.0 for Carnivore" },
            traits: {
              type: Type.OBJECT,
              properties: {
                speed: { type: Type.NUMBER, description: "Multiplier 0.5 to 2.5" },
                sense: { type: Type.NUMBER, description: "Radius 50 to 250" },
                metabolism: { type: Type.NUMBER, description: "Energy cost 0.05 to 0.3" }
              },
              required: ["speed", "sense"]
            },
            count: { type: Type.NUMBER, description: "Initial population 5-15" }
          }
        }
      },
      resourceCount: { type: Type.NUMBER, description: "Number of initial resources (20-100)" }
    },
    required: ["themeName", "config", "species", "resourceCount"]
  }
};

export const simulationTools = [editWorldTool, evolveAgentsTool, steerSimulationTool, overridePhysicsTool, createWorldTool];
