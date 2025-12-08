
import React from 'react';
import { Rewind, FastForward, GitBranch, History, AlertTriangle } from 'lucide-react';
import { TimeTravelStats } from '../types';

interface TimeControlDeckProps {
  currentTick: number;
  onRewind: (tick: number) => void;
  timeStats: TimeTravelStats | null;
}

const TimeControlDeck: React.FC<TimeControlDeckProps> = ({ currentTick, onRewind, timeStats }) => {
  if (!timeStats) return null;

  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = parseInt(e.target.value);
    if (target < currentTick) {
        onRewind(target);
    }
  };

  const stabilityColor = timeStats.stability > 0.7 ? '#00FF88' : timeStats.stability > 0.3 ? '#FFD700' : '#FF003C';

  return (
    <div className="glass-panel w-full h-full flex flex-col p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <History size={64} className="text-[#00E6FF]"/>
      </div>

      <div className="flex justify-between items-center mb-2">
         <div className="flex items-center gap-2 text-[#00E6FF] font-bold text-xs tracking-[0.2em]">
             <GitBranch size={14}/> TEMPORAL BRANCH: {timeStats.currentBranchId.substring(0, 8)}...
         </div>
         <div className="flex items-center gap-2 text-xs font-mono">
             <span className="text-gray-500">CHRONAL ENERGY</span>
             <span className={`${timeStats.chronalEnergy < 200 ? 'text-[#FF003C] animate-pulse' : 'text-[#00E6FF]'}`}>
                 {timeStats.chronalEnergy.toFixed(0)} J
             </span>
         </div>
      </div>

      {/* Scrubber Area */}
      <div className="flex items-center gap-4 mt-2">
         <button className="text-[#00E6FF] hover:text-white transition-colors" title="Jump to Genesis">
             <Rewind size={16} onClick={() => onRewind(0)} />
         </button>
         
         <div className="relative flex-1 h-6 flex items-center group">
             {/* Timeline Track */}
             <div className="absolute w-full h-1 bg-[#333] rounded-full overflow-hidden">
                 <div 
                   className="h-full bg-gradient-to-r from-[#00E6FF] to-[#B200FF] opacity-50"
                   style={{ width: '100%' }} // Represents full known history
                 ></div>
             </div>
             
             {/* Scrubber Input */}
             <input 
                type="range" 
                min={0} 
                max={currentTick + 100} // Allow seeing a bit ahead? No, paradox.
                value={currentTick} 
                onChange={handleScrubberChange}
                className="relative z-10 w-full h-full opacity-0 cursor-pointer"
             />

             {/* Visual Playhead */}
             <div 
                className="absolute h-3 w-1 bg-white shadow-[0_0_10px_white] pointer-events-none transition-all duration-75"
                style={{ left: `calc(${Math.min(100, (currentTick / (currentTick + 1)) * 100)}% - 2px)` }} 
             ></div>
             
             {/* Tick Marker */}
             <div className="absolute top-6 left-0 w-full text-center text-[9px] text-gray-500 font-mono">
                 TICK: {currentTick}
             </div>
         </div>

         <button className="text-gray-500 cursor-not-allowed">
             <FastForward size={16} />
         </button>
      </div>

      {/* Stability Warning */}
      <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-bold" style={{ color: stabilityColor }}>
              <AlertTriangle size={12} />
              REALITY STABILITY: {(timeStats.stability * 100).toFixed(0)}%
          </div>
          <div className="text-[9px] text-gray-500">
              ACTIVE BRANCHES: {timeStats.branchCount}
          </div>
      </div>

      {/* Branch Visualization (Abstract) */}
      <div className="mt-2 h-8 w-full flex items-end gap-1 opacity-50">
          {Array.from({ length: Math.min(20, timeStats.branchCount) }).map((_, i) => (
              <div 
                key={i} 
                className="w-1 bg-[#00E6FF]" 
                style={{ height: `${Math.random() * 100}%`, opacity: i === 0 ? 1 : 0.3 }}
              />
          ))}
      </div>

    </div>
  );
};

export default TimeControlDeck;
