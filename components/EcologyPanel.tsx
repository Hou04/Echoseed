
import React from 'react';
import { EcologyStats } from '../services/engine/EcologySystem';
import { Leaf, Users, Network, TrendingUp, AlertTriangle, Droplet } from 'lucide-react';

interface EcologyPanelProps {
    stats: EcologyStats;
    foodWeb: { predatorId: string; preyId: string; interactionStrength: number }[];
    onClose: () => void;
}

const EcologyPanel: React.FC<EcologyPanelProps> = ({ stats, foodWeb, onClose }) => {
    // Get unique species from food web
    const allSpecies = new Set<string>();
    foodWeb.forEach(link => {
        allSpecies.add(link.predatorId);
        allSpecies.add(link.preyId);
    });

    return (
        <div className="glass-panel rounded-xl p-4 w-80 max-h-[400px] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <Leaf className="text-[#00FF88]" size={18} />
                    <span className="text-sm font-bold tracking-wider text-white">ECOLOGY MONITOR</span>
                </div>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-white transition-colors"
                >
                    ×
                </button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                        <Users size={12} className="text-[#00E6FF]" />
                        <span className="text-[9px] text-gray-400">SPECIES</span>
                    </div>
                    <div className="text-lg font-bold text-white">{stats.speciesCount}</div>
                </div>

                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                        <Users size={12} className="text-[#00E6FF]" />
                        <span className="text-[9px] text-gray-400">POPULATION</span>
                    </div>
                    <div className="text-lg font-bold text-white">{stats.totalPopulation}</div>
                </div>

                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                        <TrendingUp size={12} className="text-[#00FF88]" />
                        <span className="text-[9px] text-gray-400">BIODIVERSITY</span>
                    </div>
                    <div className="text-lg font-bold text-[#00FF88]">{stats.biodiversityIndex.toFixed(2)}</div>
                </div>

                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                        <Network size={12} className="text-[#B200FF]" />
                        <span className="text-[9px] text-gray-400">FOOD WEB</span>
                    </div>
                    <div className="text-lg font-bold text-[#B200FF]">{stats.foodWebComplexity}</div>
                </div>

                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                        <AlertTriangle size={12} className="text-red-400" />
                        <span className="text-[9px] text-gray-400">EXTINCTION RISK</span>
                    </div>
                    <div className={`text-lg font-bold ${stats.averageExtinctionRisk > 0.3 ? 'text-red-400' : 'text-green-400'}`}>
                        {(stats.averageExtinctionRisk * 100).toFixed(0)}%
                    </div>
                </div>

                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                        <Droplet size={12} className="text-blue-400" />
                        <span className="text-[9px] text-gray-400">RESOURCES</span>
                    </div>
                    <div className="text-lg font-bold text-blue-400">
                        {(stats.resourceAvailability * 100).toFixed(0)}%
                    </div>
                </div>
            </div>

            {/* Food Web Visualization */}
            {foodWeb.length > 0 && (
                <div className="border-t border-white/10 pt-3">
                    <div className="text-[10px] text-gray-400 mb-2 font-bold">FOOD WEB INTERACTIONS</div>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                        {foodWeb.slice(0, 10).map((link, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs">
                                <span className="text-red-400 w-16 truncate">{link.predatorId}</span>
                                <span className="text-gray-500">→</span>
                                <span className="text-green-400 w-16 truncate">{link.preyId}</span>
                                <span className="text-gray-500">({link.interactionStrength})</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default EcologyPanel;
