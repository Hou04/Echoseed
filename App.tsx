
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CoreLoop } from './services/engine/CoreLoop';
import { interpretSimulationCommand, ToolCallResult } from './services/geminiService';
import { DEFAULT_WORLD_CONFIG, CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants';
import { WorldConfig, SimulationStats, EditorMode, EntityType, Genome, Entity, WorldSpec, LayerVisibility, TimeTravelStats, EconomyState, OrderSide } from './types';
import { loadTemperateForestPreset, generateWorldFromSpec } from './services/engine/WorldPresets';
import { LabService } from './services/collaboration/LabService';
import { ClimateGrid } from './services/engine/ClimateSystem';
import { EcologyStats } from './services/engine/EcologySystem';
import SimulationCanvas from './components/SimulationCanvas';
import ControlPanel from './components/ControlPanel';
import StatsPanel from './components/StatsPanel';
import AgentInspector from './components/AgentInspector';
import CausalGraphViewer from './components/CausalGraphViewer';
import TimeControlDeck from './components/TimeControlDeck';
import LabNotebook from './components/LabNotebook';
import MarketTerminal from './components/MarketTerminal';
import ScientificOverlay from './components/ScientificOverlay';
import EcologyPanel from './components/EcologyPanel';
import ClimatePanel from './components/ClimatePanel';
import DataExportPanel from './components/DataExportPanel';
import { Maximize2, Minimize2, Network, DollarSign, Leaf, Thermometer, Download } from 'lucide-react';

const App: React.FC = () => {
  // Engine State
  const engineRef = useRef<CoreLoop | null>(null);
  const labServiceRef = useRef<LabService>(new LabService());

  // React State for UI
  const [entities, setEntities] = useState<Entity[]>([]);
  const [stats, setStats] = useState<SimulationStats>({ tick: 0, entityCount: 0, avgEnergy: 0, totalEntropy: 0, fps: 0 });
  const [timeStats, setTimeStats] = useState<TimeTravelStats | null>(null);
  const [economyState, setEconomyState] = useState<EconomyState | null>(null);
  const [statsHistory, setStatsHistory] = useState<SimulationStats[]>([]);
  const [config, setConfig] = useState<WorldConfig>(DEFAULT_WORLD_CONFIG);
  const [isPaused, setIsPaused] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastCommandLog, setLastCommandLog] = useState<string[]>([]);

  // Scientific data state
  const [climateGrid, setClimateGrid] = useState<ClimateGrid | null>(null);
  const [ecologyStats, setEcologyStats] = useState<EcologyStats | null>(null);
  const [migrationRoutes, setMigrationRoutes] = useState<any[]>([]);
  const [mutationHotspots, setMutationHotspots] = useState<any[]>([]);
  const [extinctionRisks, setExtinctionRisks] = useState<any[]>([]);
  const [foodWeb, setFoodWeb] = useState<any[]>([]);
  const [territories, setTerritories] = useState<any[]>([]);

  // UX State
  const [cinematicMode, setCinematicMode] = useState(false);
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibility>({
    bio: true, climate: true, physics: true,
    temperature: false, humidity: false, migration: false,
    mutation: false, extinction: false, territories: false
  });
  const [showCausalGraph, setShowCausalGraph] = useState(false);
  const [showLabNotebook, setShowLabNotebook] = useState(false);
  const [showMarket, setShowMarket] = useState(false);
  const [showEcology, setShowEcology] = useState(false);
  const [showClimate, setShowClimate] = useState(false);
  const [showDataExport, setShowDataExport] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<string | null>(null);

  // Editor State
  const [activeTool, setActiveTool] = useState<EditorMode>('POINTER');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);

  // Initialize Engine
  useEffect(() => {
    engineRef.current = new CoreLoop(DEFAULT_WORLD_CONFIG);
    setEntities([...engineRef.current.entities]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simulation Loop
  useEffect(() => {
    let animationFrameId: number;

    const loop = () => {
      if (engineRef.current) {
        if (!isPaused) {
          engineRef.current.step();
        }

        // Update UI State (Run this even when paused so time travel updates visuals)
        setEntities([...engineRef.current.entities]);
        const currentStats = engineRef.current.stats;
        setStats(currentStats);
        setTimeStats(engineRef.current.getTimeStats());
        setEconomyState({ ...engineRef.current.getEconomyState() });

        // Update scientific data
        setClimateGrid(engineRef.current.getClimateGrid());
        setEcologyStats(engineRef.current.getEcologyStats());
        setMigrationRoutes(engineRef.current.getMigrationRoutes());
        setMutationHotspots(engineRef.current.getMutationHotspots());
        setExtinctionRisks(engineRef.current.getExtinctionRisks());
        setFoodWeb(engineRef.current.getFoodWeb());
        setTerritories(engineRef.current.getTerritories());

        if (!isPaused) {
          setStatsHistory(prev => {
            if (prev.length >= 100) return [...prev.slice(1), currentStats];
            return [...prev, currentStats];
          });
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPaused]);

  // Handlers
  const handleConfigChange = useCallback((key: keyof WorldConfig, value: number) => {
    setConfig(prev => {
      const newConfig = { ...prev, [key]: value };
      engineRef.current?.updateConfig(newConfig);
      return newConfig;
    });
  }, []);

  const handleGenomeUpdate = useCallback((id: string, updates: Partial<Genome>) => {
    engineRef.current?.updateAgentGenome(id, updates);
    if (engineRef.current) {
      setEntities([...engineRef.current.entities]);
    }
  }, []);

  const handleEntityUpdate = useCallback((id: string, updates: Partial<Entity>) => {
    engineRef.current?.updateAgentEntity(id, updates);
    if (engineRef.current) {
      setEntities([...engineRef.current.entities]);
    }
  }, []);

  const handleToggleLayer = (layer: keyof LayerVisibility) => {
    setLayerVisibility(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleTimeJump = (targetTick: number) => {
    if (engineRef.current) {
      setIsPaused(true);
      engineRef.current.timeJump(targetTick);
      setLastCommandLog(prev => [...prev, `> TIME JUMP: T-${targetTick}`]);
    }
  };

  const handlePlaceOrder = (side: OrderSide, amount: number) => {
    if (!engineRef.current || !economyState) return;
    const order = engineRef.current.economySystem.submitOrder(side, 'COMPUTE_CREDIT', amount, economyState.computeSpotPrice);
    setLastCommandLog(prev => [...prev, `> MARKET: ${side} ${amount} @ $${order.price.toFixed(2)}`]);
  };

  const handleMintDerivative = (targetTick: number, expiryOffset: number) => {
    if (!engineRef.current || !economyState) return;
    const contract = engineRef.current.economySystem.mintDerivatives(stats.tick, targetTick, stats.tick + expiryOffset);
    if (contract) {
      setLastCommandLog(prev => [...prev, `> DERIVATIVE: MINTED CALL [T-${targetTick}]`]);
    } else {
      setLastCommandLog(prev => [...prev, `> ERROR: INSUFFICIENT FUNDS`]);
    }
  };

  const handleWorldInteraction = (x: number, y: number) => {
    if (!engineRef.current) return;

    // Bounds check
    if (x < 0 || x > CANVAS_WIDTH || y < 0 || y > CANVAS_HEIGHT) return;

    if (activeTool === 'POINTER') {
      const clickRadius = 30;
      const clicked = engineRef.current.entities.find(e => {
        if (e.type !== EntityType.BIO_AGENT) return false;
        const dx = e.physics.position.x - x;
        const dy = e.physics.position.y - y;
        return (dx * dx + dy * dy) < (e.physics.radius + clickRadius) ** 2;
      });

      if (clicked) {
        setSelectedEntityId(clicked.id);
      } else {
        setSelectedEntityId(null);
      }
      return;
    }

    // Other Tools
    switch (activeTool) {
      case 'DRAW_WALL':
        engineRef.current.addEntity(EntityType.OBSTACLE, x, y);
        break;
      case 'PLANT_RESOURCE':
        engineRef.current.addEntity(EntityType.RESOURCE, x, y);
        break;
      case 'SPAWN_AGENT':
        engineRef.current.addEntity(EntityType.BIO_AGENT, x, y);
        break;
      default:
        break;
    }
    if (isPaused) {
      setEntities([...engineRef.current.entities]);
    }
  };

  const handleLoadPreset = () => {
    if (!engineRef.current) return;
    const { entities, config: newConfig } = loadTemperateForestPreset();
    const fullConfig = { ...DEFAULT_WORLD_CONFIG, ...newConfig };

    engineRef.current.loadPreset(entities, fullConfig);
    setConfig(fullConfig);
    setEntities(entities);
    setLastCommandLog(prev => [...prev, "> LOADED: TemperateForest_A"]);
    setSelectedEntityId(null);
  };

  const handleLoadExperiment = (loadedConfig: WorldConfig) => {
    if (!engineRef.current) return;
    setConfig(loadedConfig);
    engineRef.current.updateConfig(loadedConfig);
    engineRef.current.initializeWorld();
    setLastCommandLog(prev => [...prev, "> EXPERIMENT LOADED"]);
  };

  const executeToolCalls = (calls: ToolCallResult[]) => {
    const logs: string[] = [];
    let newConfig = { ...config };
    let engineUpdated = false;

    calls.forEach(call => {
      logs.push(`> EXEC: ${call.functionName}`);

      switch (call.functionName) {
        case 'editWorld':
        case 'overridePhysics':
        case 'evolveAgents':
          newConfig = { ...newConfig, ...call.args };
          engineUpdated = true;
          break;

        case 'steerSimulation':
          const action = call.args.action;
          if (action === 'PAUSE') setIsPaused(true);
          if (action === 'RESUME') setIsPaused(false);
          if (action === 'RESET') {
            handleReset();
            logs.push(`> SYSTEM RESET`);
          }
          if (call.args.speed) {
            newConfig.timeScale = call.args.speed;
            engineUpdated = true;
            logs.push(`> TIME DILATION: ${call.args.speed}x`);
          }
          break;

        case 'createWorld':
          setIsPaused(true);
          const spec = call.args as WorldSpec;
          const { entities, config: generatedConfig } = generateWorldFromSpec(spec);

          const fullConfig = { ...DEFAULT_WORLD_CONFIG, ...generatedConfig };
          engineRef.current?.loadPreset(entities, fullConfig);

          setConfig(fullConfig);
          setEntities(entities);
          setSelectedEntityId(null);

          logs.push(`> GENESIS COMPLETE: ${spec.themeName}`);
          setTimeout(() => setIsPaused(false), 500);
          break;
      }
    });

    if (engineUpdated) {
      setConfig(newConfig);
      engineRef.current?.updateConfig(newConfig);
    }
    setLastCommandLog(logs);
  };

  const handleCommand = async (prompt: string) => {
    setIsGenerating(true);
    setLastCommandLog([`> ANALYZING: "${prompt}"...`]);
    try {
      const toolCalls = await interpretSimulationCommand(prompt);
      if (toolCalls.length > 0) {
        executeToolCalls(toolCalls);
      } else {
        setLastCommandLog(prev => [...prev, "> NO ACTION REQUIRED"]);
      }
    } catch (e) {
      console.error(e);
      setLastCommandLog(prev => [...prev, "> ERROR: SYSTEM FAILURE"]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    engineRef.current?.initializeWorld();
    setStatsHistory([]);
    setSelectedEntityId(null);
    setLastCommandLog(prev => [...prev, "> WORLD RESET"]);
  };

  const selectedEntity = entities.find(e => e.id === selectedEntityId);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black text-[#e0e0e0] font-mono">

      {/* BACKGROUND SIMULATION LAYER (Full Screen) */}
      <div className="absolute inset-0 z-0">
        <SimulationCanvas
          entities={entities}
          mode={activeTool}
          onCanvasClick={handleWorldInteraction}
          layers={layerVisibility}
        />
      </div>

      {/* VIGNETTE & ATMOSPHERE */}
      <div className="absolute inset-0 pointer-events-none z-10 bg-[radial-gradient(circle_at_center,transparent_30%,#000000_100%)] opacity-80" />

      {/* HEADER HUD */}
      <header className={`absolute top-0 left-0 w-full z-30 flex justify-between items-center p-6 transition-transform duration-500 ${cinematicMode ? '-translate-y-full' : 'translate-y-0'}`}>
        <div className="glass-panel px-6 py-2 rounded-br-2xl flex items-center gap-4">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold tracking-[0.3em] text-white flex items-center gap-2">
              ECHOSEED <span className="text-[#00E6FF] animate-pulse">●</span>
            </h1>
            <span className="text-[10px] text-gray-400 tracking-widest">UNIVERSAL SIMULATION ENGINE</span>
          </div>
        </div>

        <div className="glass-panel px-4 py-2 rounded-bl-2xl flex items-center gap-4">
          {economyState && (
            <div className="flex items-center gap-4 border-r border-white/10 pr-4 mr-2">
              <div className="flex flex-col text-right">
                <span className="text-[9px] text-[#FFD700] font-bold">CAPITAL</span>
                <span className="text-xs">${economyState.balance.toFixed(0)}</span>
              </div>
              <div className="flex flex-col text-right">
                <span className="text-[9px] text-[#00E6FF] font-bold">COMPUTE</span>
                <span className={`text-xs ${economyState.computeInventory < 50 ? 'text-red-500 animate-pulse' : ''}`}>{economyState.computeInventory}t</span>
              </div>
            </div>
          )}

          <div className="text-right">
            <div className="text-[10px] text-[#00FF88] font-bold">SYSTEM NORMAL</div>
            <div className="text-[10px] text-gray-500">LATENCY: 12ms</div>
          </div>

          <div className="h-6 w-px bg-white/10 mx-2" />

          <button
            onClick={() => setShowCausalGraph(true)}
            className="text-gray-400 hover:text-[#00E6FF] transition-colors flex items-center gap-2"
            title="Causal Graph Analysis"
          >
            <Network size={18} /> <span className="text-[10px] font-bold">CAUSALITY</span>
          </button>

          <div className="h-6 w-px bg-white/10 mx-2" />

          <button
            onClick={() => setShowEcology(!showEcology)}
            className={`transition-colors flex items-center gap-2 ${showEcology ? 'text-[#00FF88]' : 'text-gray-400 hover:text-[#00FF88]'}`}
            title="Ecology Monitor"
          >
            <Leaf size={18} /> <span className="text-[10px] font-bold">ECOLOGY</span>
          </button>

          <button
            onClick={() => setShowClimate(!showClimate)}
            className={`transition-colors flex items-center gap-2 ${showClimate ? 'text-[#00E6FF]' : 'text-gray-400 hover:text-[#00E6FF]'}`}
            title="Climate Data"
          >
            <Thermometer size={18} /> <span className="text-[10px] font-bold">CLIMATE</span>
          </button>

          <button
            onClick={() => setShowDataExport(!showDataExport)}
            className={`transition-colors flex items-center gap-2 ${showDataExport ? 'text-[#B200FF]' : 'text-gray-400 hover:text-[#B200FF]'}`}
            title="Export Data"
          >
            <Download size={18} /> <span className="text-[10px] font-bold">EXPORT</span>
          </button>

          <div className="h-6 w-px bg-white/10 mx-2" />

          <button
            onClick={() => setCinematicMode(true)}
            className="text-gray-400 hover:text-white transition-colors"
            title="Enter Cinematic Mode"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </header>

      {/* FLOATING CONTROL HUB (RIGHT) */}
      <aside className={`absolute top-24 right-6 bottom-32 w-96 z-30 transition-transform duration-500 ${cinematicMode ? 'translate-x-[120%]' : 'translate-x-0'}`}>
        <ControlPanel
          config={config}
          onConfigChange={handleConfigChange}
          onCommand={handleCommand}
          isPaused={isPaused}
          onTogglePause={() => setIsPaused(!isPaused)}
          onReset={handleReset}
          onLoadPreset={handleLoadPreset}
          isGenerating={isGenerating}
          commandLog={lastCommandLog}
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          layers={layerVisibility}
          onToggleLayer={handleToggleLayer}
          onOpenLab={() => setShowLabNotebook(true)}
          onOpenMarket={() => setShowMarket(!showMarket)}
        />

        {/* TIME DECK */}
        <div className="mt-4 h-32 w-full animate-in slide-in-from-right duration-500">
          <TimeControlDeck
            currentTick={stats.tick}
            onRewind={handleTimeJump}
            timeStats={timeStats}
          />
        </div>
      </aside>

      {/* FLOATING TELEMETRY DECK (BOTTOM) */}
      <footer className={`absolute bottom-6 left-6 right-6 h-48 z-30 transition-transform duration-500 ${cinematicMode ? 'translate-y-[120%]' : 'translate-y-0'}`}>
        <StatsPanel history={statsHistory} current={stats} />
      </footer>

      {/* FLOATING INSPECTOR (Overlays Everything when Active) */}
      {selectedEntity && !cinematicMode && (
        <div className="absolute top-24 left-6 z-40">
          <AgentInspector
            entity={selectedEntity}
            onUpdate={handleGenomeUpdate}
            onEntityUpdate={handleEntityUpdate}
            onClose={() => setSelectedEntityId(null)}
          />
        </div>
      )}

      {/* CINEMATIC EXIT BUTTON */}
      {cinematicMode && (
        <button
          onClick={() => setCinematicMode(false)}
          className="absolute top-6 right-6 z-50 glass-panel p-3 rounded-full text-[#00E6FF] hover:bg-white/10 transition-colors animate-pulse-ring"
        >
          <Minimize2 size={24} />
        </button>
      )}

      {/* CAUSAL GRAPH OVERLAY */}
      {showCausalGraph && (
        <CausalGraphViewer
          events={engineRef.current?.causalLog || []}
          entities={entities}
          onClose={() => setShowCausalGraph(false)}
        />
      )}

      {/* LAB NOTEBOOK OVERLAY */}
      {showLabNotebook && (
        <LabNotebook
          labService={labServiceRef.current}
          currentConfig={config}
          currentTick={stats.tick}
          onLoadExperiment={handleLoadExperiment}
          onClose={() => setShowLabNotebook(false)}
        />
      )}

      {/* MARKET TERMINAL OVERLAY */}
      {showMarket && economyState && (
        <MarketTerminal
          state={economyState}
          currentTick={stats.tick}
          onPlaceOrder={handlePlaceOrder}
          onMintDerivative={handleMintDerivative}
          onClose={() => setShowMarket(false)}
        />
      )}

      {/* SCIENTIFIC OVERLAY */}
      {climateGrid && activeOverlay && (
        <ScientificOverlay
          climateGrid={climateGrid}
          migrationRoutes={migrationRoutes}
          mutationHotspots={mutationHotspots}
          extinctionRisks={extinctionRisks}
          territories={territories}
          visible={true}
          layerType={activeOverlay as any}
        />
      )}

      {/* ECOLOGY PANEL */}
      {showEcology && ecologyStats && (
        <div className="absolute top-24 left-6 z-40">
          <EcologyPanel
            stats={ecologyStats}
            foodWeb={foodWeb}
            onClose={() => setShowEcology(false)}
          />
        </div>
      )}

      {/* CLIMATE PANEL */}
      {showClimate && climateGrid && (
        <div className="absolute top-24 left-6 z-40">
          <ClimatePanel
            climate={climateGrid.cells[Math.floor(climateGrid.width / 2)]?.[Math.floor(climateGrid.height / 2)] || {
              temperature: 20, humidity: 50, pressure: 1013,
              windDirection: { x: 0, y: 0 }, windSpeed: 0, elevation: 0
            }}
            position={{ x: 400, y: 300 }}
            onClose={() => setShowClimate(false)}
          />
        </div>
      )}

      {/* DATA EXPORT PANEL */}
      {showDataExport && (
        <div className="absolute top-24 left-6 z-40">
          <DataExportPanel
            onExportCSV={() => engineRef.current?.downloadExport('csv')}
            onExportJSON={() => engineRef.current?.downloadExport('json')}
            currentTick={stats.tick}
            entityCount={stats.entityCount}
            onClose={() => setShowDataExport(false)}
          />
        </div>
      )}

    </div>
  );
};

export default App;
