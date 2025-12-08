
import React, { useRef, useEffect } from 'react';
import { Entity, EditorMode, LayerVisibility } from '../types';
import { SceneManager } from '../frontend/threejs_scene';
import { Crosshair, Grid } from 'lucide-react';

interface SimulationCanvasProps {
  entities: Entity[];
  mode: EditorMode;
  onCanvasClick: (x: number, y: number) => void;
  layers: LayerVisibility;
}

const SimulationCanvas: React.FC<SimulationCanvasProps> = ({ entities, mode, onCanvasClick, layers }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneManagerRef = useRef<SceneManager | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    sceneManagerRef.current = new SceneManager(containerRef.current);
    return () => {
      if (sceneManagerRef.current) {
        sceneManagerRef.current.dispose();
      }
    };
  }, []);

  useEffect(() => {
    if (sceneManagerRef.current) {
      sceneManagerRef.current.updateState(entities);
    }
  }, [entities]);

  useEffect(() => {
    if (sceneManagerRef.current) {
        sceneManagerRef.current.updateVisibility(layers);
    }
  }, [layers]);

  const handleClick = (e: React.MouseEvent) => {
    if (!containerRef.current || !sceneManagerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const point = sceneManagerRef.current.getInteractionPoint(x, y);
    if (point) onCanvasClick(point.x, point.y);
  };

  return (
    <div 
      ref={containerRef} 
      className={`w-full h-full bg-[#020304] relative ${
        mode !== 'POINTER' ? 'cursor-crosshair' : 'cursor-default'
      }`}
      onMouseDown={handleClick} 
    >
       {/* GRID OVERLAY */}
       {layers.physics && <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />}

       {/* HUD CORNERS */}
       <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-[#00E6FF]/30 pointer-events-none" />
       <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-[#00E6FF]/30 pointer-events-none" />
       <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-[#00E6FF]/30 pointer-events-none" />
       <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-[#00E6FF]/30 pointer-events-none" />

       {/* CENTER RETICLE (Faint) */}
       <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
          <Crosshair size={48} className="text-[#00E6FF]" />
       </div>

       {/* MODE INDICATOR */}
       <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 glass-panel px-4 py-1 rounded-full text-[10px] text-[#00E6FF] font-bold tracking-widest pointer-events-none">
          TOOL: {mode}
       </div>
    </div>
  );
};

export default SimulationCanvas;
