
import React, { useEffect, useRef, useState } from 'react';
import { CausalEvent, CausalNode, CausalLink, Entity, EntityType } from '../types';
import { Network, X, ZoomIn, ZoomOut, RefreshCw } from 'lucide-react';

interface CausalGraphViewerProps {
  events: CausalEvent[];
  entities: Entity[];
  onClose: () => void;
}

const CausalGraphViewer: React.FC<CausalGraphViewerProps> = ({ events, entities, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nodes, setNodes] = useState<CausalNode[]>([]);
  const [links, setLinks] = useState<CausalLink[]>([]);
  const [zoom, setZoom] = useState(1.0);
  const [filterType, setFilterType] = useState<'ALL' | 'PREDATION' | 'LINEAGE'>('ALL');

  // 1. Build Graph from History
  useEffect(() => {
    const newNodes: Map<string, CausalNode> = new Map();
    const newLinks: CausalLink[] = [];

    // Add current entities as base nodes
    entities.forEach(e => {
      if (e.type === EntityType.BIO_AGENT) {
        newNodes.set(e.id, {
          id: e.id,
          type: e.type,
          label: e.genome?.speciesId || e.id,
          color: e.genome?.color || '#fff',
          x: Math.random() * 800,
          y: Math.random() * 600,
          vx: 0, 
          vy: 0
        });
      }
    });

    // Process Events to build links and historical nodes
    events.forEach(ev => {
        if (!newNodes.has(ev.actorId)) {
            newNodes.set(ev.actorId, {
                id: ev.actorId,
                type: EntityType.BIO_AGENT,
                label: 'Unknown',
                color: '#666',
                x: Math.random() * 800,
                y: Math.random() * 600,
                vx: 0, vy: 0
            });
        }

        if (ev.targetId && !newNodes.has(ev.targetId)) {
             newNodes.set(ev.targetId, {
                id: ev.targetId,
                type: EntityType.BIO_AGENT, // Assumed
                label: 'Dead',
                color: '#333',
                x: Math.random() * 800,
                y: Math.random() * 600,
                vx: 0, vy: 0
            });
        }

        if (ev.type === 'EAT' && ev.targetId) {
            if (filterType === 'ALL' || filterType === 'PREDATION') {
                newLinks.push({ source: ev.actorId, target: ev.targetId, relation: 'ate' });
            }
        }
    });

    // Lineage Links (Parent -> Child)
    if (filterType === 'ALL' || filterType === 'LINEAGE') {
        entities.forEach(e => {
            if (e.parentId && newNodes.has(e.parentId) && newNodes.has(e.id)) {
                newLinks.push({ source: e.parentId, target: e.id, relation: 'parent' });
            }
        });
    }

    setNodes(Array.from(newNodes.values()));
    setLinks(newLinks);
  }, [events, entities, filterType]);

  // 2. Physics Simulation (Simple Force Directed)
  useEffect(() => {
    let animationId: number;
    
    const simulate = () => {
        const width = 800;
        const height = 600;
        const repulsion = 500;
        const springLength = 100;
        const k = 0.05; // Spring constant

        // Forces
        for (let i = 0; i < nodes.length; i++) {
            const nodeA = nodes[i];
            
            // Repulsion (Coulomb)
            for (let j = i + 1; j < nodes.length; j++) {
                const nodeB = nodes[j];
                const dx = nodeA.x! - nodeB.x!;
                const dy = nodeA.y! - nodeB.y!;
                const distSq = dx * dx + dy * dy + 0.1;
                const dist = Math.sqrt(distSq);
                
                const force = repulsion / distSq;
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;

                nodeA.vx! += fx;
                nodeA.vy! += fy;
                nodeB.vx! -= fx;
                nodeB.vy! -= fy;
            }

            // Center Gravity
            nodeA.vx! += (width / 2 - nodeA.x!) * 0.001;
            nodeA.vy! += (height / 2 - nodeA.y!) * 0.001;
        }

        // Spring Forces (Hooke)
        links.forEach(link => {
            const source = nodes.find(n => n.id === link.source);
            const target = nodes.find(n => n.id === link.target);
            if (source && target) {
                const dx = target.x! - source.x!;
                const dy = target.y! - source.y!;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const force = (dist - springLength) * k;
                
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;

                source.vx! += fx;
                source.vy! += fy;
                target.vx! -= fx;
                target.vy! -= fy;
            }
        });

        // Velocity Integration & Damping
        nodes.forEach(node => {
            node.vx! *= 0.9;
            node.vy! *= 0.9;
            node.x! += node.vx!;
            node.y! += node.vy!;
        });

        render();
        animationId = requestAnimationFrame(simulate);
    };

    const render = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);

        // Draw Links
        links.forEach(link => {
            const source = nodes.find(n => n.id === link.source);
            const target = nodes.find(n => n.id === link.target);
            if (source && target) {
                ctx.beginPath();
                ctx.moveTo(source.x!, source.y!);
                ctx.lineTo(target.x!, target.y!);
                ctx.strokeStyle = link.relation === 'ate' ? 'rgba(255, 0, 60, 0.4)' : 'rgba(0, 255, 136, 0.4)';
                ctx.lineWidth = link.relation === 'ate' ? 2 : 1;
                ctx.stroke();
            }
        });

        // Draw Nodes
        nodes.forEach(node => {
            ctx.beginPath();
            ctx.arc(node.x!, node.y!, 5, 0, Math.PI * 2);
            ctx.fillStyle = node.color;
            ctx.shadowColor = node.color;
            ctx.shadowBlur = 10;
            ctx.fill();
            
            // Label
            ctx.fillStyle = '#aaa';
            ctx.font = '10px monospace';
            ctx.shadowBlur = 0;
            ctx.fillText(node.label.substring(0,6), node.x! + 8, node.y! + 3);
        });

        ctx.restore();
    };

    simulate();
    return () => cancelAnimationFrame(animationId);
  }, [nodes, links, zoom]);


  return (
    <div className="absolute inset-0 bg-black/90 backdrop-blur-xl z-50 flex flex-col p-6 animate-in fade-in duration-300">
        <div className="flex justify-between items-center mb-4">
             <div className="flex items-center gap-3">
                 <div className="p-2 bg-[#00E6FF]/20 rounded border border-[#00E6FF] text-[#00E6FF]">
                     <Network size={24} />
                 </div>
                 <div>
                     <h2 className="text-xl font-bold text-white tracking-[0.2em]">CAUSAL GRAPH</h2>
                     <p className="text-xs text-gray-500">RELATIONAL FORCE-DIRECTED ANALYSIS</p>
                 </div>
             </div>
             <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
                 <X size={24} />
             </button>
        </div>

        <div className="flex-1 relative border border-white/10 rounded-lg overflow-hidden bg-[#020304]">
             <canvas ref={canvasRef} width={800} height={600} className="w-full h-full object-contain" />
             
             {/* Controls */}
             <div className="absolute bottom-4 right-4 flex flex-col gap-2">
                 <button onClick={() => setZoom(z => z + 0.1)} className="p-2 glass-panel rounded hover:text-[#00E6FF]"><ZoomIn size={16}/></button>
                 <button onClick={() => setZoom(z => Math.max(0.1, z - 0.1))} className="p-2 glass-panel rounded hover:text-[#00E6FF]"><ZoomOut size={16}/></button>
             </div>

             <div className="absolute top-4 left-4 flex gap-2">
                 {['ALL', 'PREDATION', 'LINEAGE'].map(t => (
                     <button 
                        key={t}
                        onClick={() => setFilterType(t as any)}
                        className={`px-3 py-1 rounded text-[10px] font-bold border transition-colors ${filterType === t ? 'bg-[#00E6FF]/20 border-[#00E6FF] text-[#00E6FF]' : 'bg-black/50 border-white/10 text-gray-500'}`}
                     >
                         {t}
                     </button>
                 ))}
             </div>
        </div>
        
        <div className="mt-4 grid grid-cols-3 gap-4 text-xs font-mono text-gray-400">
            <div className="glass-panel p-3">
                <span className="block text-[#00FF88] font-bold">NODES</span>
                {nodes.length} ENTITIES
            </div>
            <div className="glass-panel p-3">
                <span className="block text-[#FF003C] font-bold">EDGES</span>
                {links.length} INTERACTIONS
            </div>
            <div className="glass-panel p-3">
                <span className="block text-[#B200FF] font-bold">TOPOLOGY</span>
                {links.filter(l => l.relation === 'ate').length > links.filter(l => l.relation === 'parent').length ? 'COMPETITIVE' : 'COOPERATIVE'}
            </div>
        </div>
    </div>
  );
};

export default CausalGraphViewer;
