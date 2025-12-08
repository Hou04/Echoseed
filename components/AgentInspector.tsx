import React from 'react';
import { Entity, Genome, AgentOverride } from '../types';
import { X, Dna, BrainCircuit, Activity, Fingerprint, Utensils, ShieldAlert, Crosshair } from 'lucide-react';
import { BRAIN_WEIGHT_LABELS, COLORS } from '../constants';

interface AgentInspectorProps {
  entity: Entity;
  onUpdate: (id: string, genome: Partial<Genome>) => void;
  onEntityUpdate?: (id: string, updates: Partial<Entity>) => void;
  onClose: () => void;
}

const AgentInspector: React.FC<AgentInspectorProps> = ({ entity, onUpdate, onEntityUpdate, onClose }) => {
  if (!entity.genome) return null;

  const handleTraitChange = (key: keyof Genome, value: number) => {
    // Cast to any/Partial<Genome> because keyof Genome includes non-number types (e.g. string speciesId),
    // but here we are only updating number traits via sliders.
    onUpdate(entity.id, { [key]: value } as any);
  };

  const handleWeightChange = (index: number, value: number) => {
    if (!entity.genome) return;
    const newWeights = [...entity.genome.brain.weights];
    newWeights[index] = value;
    onUpdate(entity.id, { brain: { weights: newWeights } });
  };

  const handleOverride = (action: AgentOverride) => {
      if (onEntityUpdate) onEntityUpdate(entity.id, { overrideAction: action });
  };

  return (
    <div className="glass-panel w-80 rounded-lg p-0 text-xs font-mono overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
      
      {/* Header */}
      <div className="bg-white/5 p-3 flex justify-between items-center border-b border-white/10">
         <div className="flex items-center gap-2 text-[#00E6FF] font-bold">
            <Fingerprint size={16} /> 
            <span className="tracking-widest">SPECIMEN ANALYSIS</span>
         </div>
         <button onClick={onClose} className="text-gray-500 hover:text-white"><X size={16}/></button>
      </div>

      <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
        
        {/* ID & Color */}
        <div className="flex gap-3 items-center">
            <div 
                className="w-10 h-10 rounded border border-white/20 shadow-[0_0_15px_rgba(0,0,0,0.5)]"
                style={{ backgroundColor: entity.genome.color, boxShadow: `0 0 15px ${entity.genome.color}40` }}
            ></div>
            <div>
                <div className="text-lg font-bold text-white leading-none">{entity.genome.speciesId}</div>
                <div className="text-[10px] text-gray-500">{entity.id.split('_').pop()}</div>
            </div>
        </div>

        {/* Override Protocols */}
        <div className="space-y-2">
            <div className="text-[10px] text-gray-500 font-bold tracking-widest uppercase">Direct Control Override</div>
            <div className="grid grid-cols-2 gap-2">
                 <button 
                    onClick={() => handleOverride(entity.overrideAction === 'FORCE_SEEK' ? null : 'FORCE_SEEK')}
                    className={`p-2 rounded border flex flex-col items-center gap-1 transition-all ${
                        entity.overrideAction === 'FORCE_SEEK' 
                        ? 'bg-[#00E6FF]/20 border-[#00E6FF] text-[#00E6FF] shadow-[0_0_10px_rgba(0,230,255,0.3)]' 
                        : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10'
                    }`}
                >
                    <Crosshair size={14}/> SEEK
                </button>
                 <button 
                    onClick={() => handleOverride(entity.overrideAction === 'FORCE_FLEE' ? null : 'FORCE_FLEE')}
                    className={`p-2 rounded border flex flex-col items-center gap-1 transition-all ${
                        entity.overrideAction === 'FORCE_FLEE' 
                        ? 'bg-[#FF003C]/20 border-[#FF003C] text-[#FF003C] shadow-[0_0_10px_rgba(255,0,60,0.3)]' 
                        : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10'
                    }`}
                >
                    <ShieldAlert size={14}/> FLEE
                </button>
            </div>
        </div>

        {/* Physical Traits */}
        <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-[#00FF88] font-bold">
                <Dna size={14} /> TRAIT EXPRESSION
            </div>
            
            {[
                { label: 'Diet Strategy', key: 'diet', min: 0, max: 1, color: '#FF003C', format: (v: number) => v > 0.5 ? 'CARNIVORE' : 'HERBIVORE' },
                { label: 'Speed', key: 'speedTrait', min: 0.1, max: 3.0, color: COLORS.secondary },
                { label: 'Sense Radius', key: 'senseRadius', min: 20, max: 300, color: COLORS.secondary },
            ].map((trait: any) => (
                <div key={trait.label}>
                    <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                        <span>{trait.label}</span>
                        <span style={{ color: trait.color }}>{trait.format ? trait.format(entity.genome![trait.key as keyof Genome] as number) : (entity.genome![trait.key as keyof Genome] as number).toFixed(2)}</span>
                    </div>
                    <input 
                        type="range" min={trait.min} max={trait.max} step={0.05}
                        value={entity.genome![trait.key as keyof Genome] as number}
                        onChange={(e) => handleTraitChange(trait.key, parseFloat(e.target.value))}
                        className="w-full"
                    />
                </div>
            ))}
        </div>

        {/* Brain */}
        <div className="space-y-3 pt-2 border-t border-white/10">
             <div className="flex items-center gap-2 text-[#B200FF] font-bold">
                <BrainCircuit size={14} /> NEURAL NETWORK
            </div>
            <div className="space-y-2">
                {entity.genome.brain.weights.map((w, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <span className="w-24 text-[9px] text-gray-500 truncate">{BRAIN_WEIGHT_LABELS[i]}</span>
                        <input 
                            type="range" min="-1" max="1" step="0.1"
                            value={w}
                            onChange={(e) => handleWeightChange(i, parseFloat(e.target.value))}
                            className="flex-1"
                        />
                    </div>
                ))}
            </div>
        </div>

      </div>
    </div>
  );
};

export default AgentInspector;