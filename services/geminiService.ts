
import { GoogleGenAI, Tool } from "@google/genai";
import { WorldConfig } from "../types";
import { DEFAULT_WORLD_CONFIG } from "../constants";
import { simulationTools } from "./tools/definitions";

export interface ToolCallResult {
  functionName: string;
  args: Record<string, any>;
}

export const generateWorldConfig = async (prompt: string): Promise<WorldConfig> => {
  // Fallback wrapper for legacy calls if needed, but we primarily use interpretSimulationCommand now
  const result = await interpretSimulationCommand(prompt);
  // This is a simplified fallback that returns default if we can't easily map back to a full config
  return DEFAULT_WORLD_CONFIG; 
};

export const interpretSimulationCommand = async (prompt: string): Promise<ToolCallResult[]> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API Key not found.");
    return [];
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // Config for tools
    const toolConfig: Tool = {
      functionDeclarations: simulationTools
    };

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Interpret the following user command and call the appropriate simulation tools to execute it: "${prompt}"`,
      config: {
        tools: [toolConfig],
        systemInstruction: "You are the ECHOSEED Simulation Controller. You have direct control over physics, biology, and time. Execute the user's will by calling the appropriate functions. If the user describes a world theme (e.g. 'Mars', 'Swamp', 'Ice Age'), use the 'createWorld' tool to generate it completely.",
      }
    });

    const toolCalls: ToolCallResult[] = [];

    // Check for candidates and function calls
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.functionCall) {
          toolCalls.push({
            functionName: part.functionCall.name,
            args: part.functionCall.args as Record<string, any>
          });
        }
      }
    }

    return toolCalls;

  } catch (error) {
    console.error("Gemini Tool Execution Error:", error);
    return [];
  }
};
