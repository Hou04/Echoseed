
import React, { useState, useEffect, useRef } from 'react';
import { WorldConfig, EditorMode, LayerVisibility } from '../types';
import { Play, Pause, RefreshCw, Zap, Cpu, Terminal, FastForward, MousePointer2, Box, Sprout, Bug, Leaf, ChevronDown, ChevronRight, Settings, Globe, Gauge, Layers, Eye, EyeOff, CloudRain, Dna, BookOpen, DollarSign } from 'lucide-react';
import { COLORS } from '../constants';

interface ControlPanelProps {
  config: WorldConfig;
  onConfigChange: (key: keyof WorldConfig, value: number) => void;
  onCommand: (prompt: string) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  onLoadPreset: () => void;
  isGenerating: boolean;
  commandLog?: string[];
  activeTool: EditorMode;
  setActiveTool: (mode: EditorMode) => void;
  layers: LayerVisibility;
  onToggleLayer: (layer: keyof LayerVisibility) => void;
  onOpenLab: () => void; 
  onOpenMarket: () => void; // New Prop
}

const Module: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }> = ({ title, icon, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="glass-panel rounded-lg overflow-hidden mb-3 transition-all duration-300">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between bg-white/5 hover:bg-white/10 transition-colors"
      >
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#00E6FF]">
          {icon} {title.toUpperCase()}
        </div>
        {isOpen ? <ChevronDown size={14} className="text-gray-500"/> : <ChevronRight size={14} className="text-gray-500"/>}
      </button>
      {isOpen && <div className="p-4 space-y-4 animate-in slide-in-from-top-2 duration-200">{children}</div>}
    </div>
  );
};

const SliderControl: React.FC<{ label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; color?: string }> = ({ label, value, min, max, step, onChange, color = COLORS.primary }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-[10px] text-gray-400 font-bold tracking-wider">
      <span>{label}</span>
      <span style={{ color }}>{value.toFixed(step < 0.1 ? 2 : 1)}</span>
    </div>
    <div className="relative h-4 flex items-center">
       {/* Background Track */}
       <div className="absolute w-full h-[2px] bg-[#333] rounded-full overflow-hidden"></div>
       {/* Active Track */}
       <div 
         className="absolute h-[2px]" 
         style={{ width: `${((value - min) / (max - min)) * 100}%`, backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
       ></div>
       <input 
        type="range" min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="relative z-10 w-full opacity-0 cursor-pointer"
      />
      {/* Thumb Indicator (Visual only, syncs with input) */}
      <div 
        className="absolute w-3 h-3 rotate-45 border pointer-events-none transition-all duration-75"
        style={{ 
            left: `calc(${((value - min) / (max - min)) * 100}% - 6px)`, 
            backgroundColor: color,
            borderColor: '#fff',
            boxShadow: `0 0 10px ${color}`
        }}
      ></div>
    </div>
  </div>
);

const ControlPanel: React.FC<ControlPanelProps> = ({ 
  config, onConfigChange, onCommand, isPaused, onTogglePause, onReset, onLoadPreset, isGenerating, commandLog = [], activeTool, setActiveTool, layers, onToggleLayer, onOpenLab, onOpenMarket
}) => {
  const [prompt, setPrompt] = useState('');
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [commandLog]);

  const handleExecute = () => {
    if (prompt.trim()) {
      onCommand(prompt);
      setPrompt('');
    }
  };

  return (
    <div className="h-full flex flex-col gap-2 overflow-y-auto pr-2 pb-10">
      
      {/* MAIN CONTROLLER */}
      <Module title="Sim Control" icon={<Settings size={14}/>} defaultOpen={true}>
        <div className="flex gap-2">
          <button 
            onClick={onTogglePause}
            className={`flex-1 py-3 rounded border font-bold text-xs tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${
              isPaused 
              ? 'border-[#FFD700] text-[#FFD700] bg-[#FFD700]/10 hover:bg-[#FFD700]/20' 
              : 'border-[#00E6FF] text-[#00E6FF] bg-[#00E6FF]/10 hover:bg-[#00E6FF]/20 shadow-[0_0_15px_rgba(0,230,255,0.2)]'
            }`}
          >
            {isPaused ? <><Play size={14} /> RESUME</> : <><Pause size={14} /> PAUSE</>}
          </button>
          <button 
            onClick={onReset}
            className="px-4 rounded border border-red-500/50 text-red-500 bg-red-500/10 hover:bg-red-500/20"
          >
            <RefreshCw size={14} />
          </button>
        </div>
        
        <SliderControl 
            label="TIME DILATION" 
            value={config.timeScale} min={1} max={10} step={1} 
            onChange={(v) => onConfigChange('timeScale', v)}
            color={COLORS.primary}
        />

        <div className="flex gap-2 mt-2">
            <button 
                onClick={onLoadPreset}
                className="flex-1 py-2 bg-white/5 border border-white/10 text-gray-400 text-[10px] rounded hover:bg-white/10 hover:text-white transition-colors flex items-center justify-center gap-2"
            >
                <Leaf size={12} className="text-[#00FF88]"/> PRESET
            </button>
            <button 
                onClick={onOpenLab}
                className="flex-1 py-2 bg-white/5 border border-white/10 text-gray-400 text-[10px] rounded hover:bg-[#B200FF]/20 hover:text-[#B200FF] hover:border-[#B200FF]/50 transition-colors flex items-center justify-center gap-2"
            >
                <BookOpen size={12}/> NOTEBOOK
            </button>
            <button 
                onClick={onOpenMarket}
                className="flex-1 py-2 bg-white/5 border border-white/10 text-gray-400 text-[10px] rounded hover:bg-[#FFD700]/20 hover:text-[#FFD700] hover:border-[#FFD700]/50 transition-colors flex items-center justify-center gap-2"
            >
                <DollarSign size={12}/> MARKET
            </button>
        </div>
      </Module>

      {/* VISUAL LAYERS */}
      <Module title="Visual Layers" icon={<Layers size={14}/>} defaultOpen={true}>
        <div className="grid grid-cols-3 gap-2">
           {[
             { id: 'bio', label: 'BIO', icon: Dna, color: COLORS.secondary },
             { id: 'climate', label: 'CLIMATE', icon: CloudRain, color: COLORS.primary },
             { id: 'physics', label: 'PHYSICS', icon: Box, color: '#e0e0e0' }
           ].map((layer) => (
             <button
                key={layer.id}
                onClick={() => onToggleLayer(layer.id as keyof LayerVisibility)}
                className={`p-2 rounded border flex flex-col items-center gap-1 transition-all ${
                  layers[layer.id as keyof LayerVisibility]
                  ? `bg-[${layer.color}]/20 border-[${layer.color}] text-[${layer.color}]`
                  : 'bg-white/5 border-white/10 text-gray-500 opacity-50'
                }`}
                style={{
                  borderColor: layers[layer.id as keyof LayerVisibility] ? layer.color : 'rgba(255,255,255,0.1)',
                  color: layers[layer.id as keyof LayerVisibility] ? layer.color : 'gray'
                }}
             >
                {layers[layer.id as keyof LayerVisibility] ? <Eye size={16}/> : <EyeOff size={16}/>}
                <span className="text-[9px] font-bold">{layer.label}</span>
             </button>
           ))}
        </div>
      </Module>

      {/* WORLD EDITOR */}
      <Module title="World Editor" icon={<Globe size={14}/>} defaultOpen={true}>
        <div className="grid grid-cols-4 gap-2">
          {[
              { id: 'POINTER', icon: MousePointer2, label: 'SELECT' },
              { id: 'DRAW_WALL', icon: Box, label: 'WALL' },
              { id: 'PLANT_RESOURCE', icon: Sprout, label: 'FOOD' },
              { id: 'SPAWN_AGENT', icon: Bug, label: 'LIFE' }
          ].map((tool) => (
             <button
                key={tool.id}
                onClick={() => setActiveTool(tool.id as EditorMode)}
                className={`aspect-square rounded flex flex-col items-center justify-center gap-1 border transition-all duration-200 ${
                    activeTool === tool.id 
                    ? 'border-[#00E6FF] bg-[#00E6FF]/20 text-[#00E6FF] shadow-[0_0_10px_rgba(0,230,255,0.3)]' 
                    : 'border-white/5 bg-white/5 text-gray-500 hover:border-white/20 hover:text-gray-300'
                }`}
             >
                <tool.icon size={16} />
                <span className="text-[8px] font-bold">{tool.label}</span>
             </button>
          ))}
        </div>
      </Module>

      {/* OMNI COMMAND */}
      <Module title="Omni-Command" icon={<Terminal size={14}/>} defaultOpen={true}>
         <div className="flex flex-col gap-2">
            <div 
              ref={logRef}
              className="h-32 bg-[#050508] border border-white/10 rounded p-2 overflow-y-auto font-mono text-[10px] space-y-1 shadow-inner"
            >
              <div className="text-gray-600 italic"> Echoseed v2.1.0 online...</div>
              {commandLog.map((log, i) => (
                <div key={i} className={`flex gap-2 ${log.startsWith('> ERROR') ? 'text-[#FF003C]' : 'text-[#00E6FF]'}`}>
                   <span className="opacity-50">{(i+1).toString().padStart(2, '0')}</span>
                   <span>{log}</span>
                </div>
              ))}
              {isGenerating && <div className="text-[#00E6FF] animate-pulse">_PROCESSING_REQUEST...</div>}
            </div>

            <div className="relative">
                <input 
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleExecute()}
                    placeholder="Enter natural language protocol..."
                    className="w-full bg-[#050508] border border-white/10 rounded px-3 py-2 pl-8 text-xs text-[#00FF88] placeholder-gray-700 focus:border-[#00FF88] focus:outline-none focus:shadow-[0_0_10px_rgba(0,255,136,0.2)]"
                />
                <span className="absolute left-3 top-2 text-[#00FF88] text-xs animate-pulse">{'>'}</span>
            </div>
         </div>
      </Module>

      {/* PHYSICS & BIO PARAMETERS */}
      <Module title="Parameters" icon={<Gauge size={14}/>}>
         <div className="space-y-4">
            <SliderControl 
                label="GRAVITY" value={config.gravity} min={0} max={2.0} step={0.05} 
                onChange={(v) => onConfigChange('gravity', v)} color="#B200FF"
            />
            <SliderControl 
                label="FRICTION" value={config.friction} min={0.8} max={1.0} step={0.001} 
                onChange={(v) => onConfigChange('friction', v)} color="#B200FF"
            />
            <SliderControl 
                label="TEMPERATURE" value={config.temperature} min={-100} max={100} step={1} 
                onChange={(v) => onConfigChange('temperature', v)} color="#B200FF"
            />
            <div className="h-px bg-white/10 my-2" />
            <SliderControl 
                label="MUTATION RATE" value={config.mutationRate} min={0} max={0.5} step={0.01} 
                onChange={(v) => onConfigChange('mutationRate', v)} color="#FF003C"
            />
            <SliderControl 
                label="GENETIC DRIFT" value={config.geneticDrift} min={0} max={1.0} step={0.05} 
                onChange={(v) => onConfigChange('geneticDrift', v)} color="#FF003C"
            />
         </div>
      </Module>

    </div>
  );
};

export default ControlPanel;
