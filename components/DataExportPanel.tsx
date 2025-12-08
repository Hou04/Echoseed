
import React, { useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Copy, Check, Clipboard } from 'lucide-react';

interface DataExportPanelProps {
    onExportCSV: () => void;
    onExportJSON: () => void;
    currentTick: number;
    entityCount: number;
    onClose: () => void;
}

const DataExportPanel: React.FC<DataExportPanelProps> = ({
    onExportCSV,
    onExportJSON,
    currentTick,
    entityCount,
    onClose
}) => {
    const [copied, setCopied] = useState(false);

    const generateDOI = () => {
        const date = new Date();
        const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
        const hash = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `10.echoseed/${dateStr}-${hash}`;
    };

    const doi = generateDOI();

    const handleCopyDOI = () => {
        navigator.clipboard.writeText(doi);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const generateCitation = () => {
        const date = new Date();
        const year = date.getFullYear();
        return `ECHOSEED Simulation. (${year}). Experiment Data Export at T-${currentTick}. Digital Object Identifier: ${doi}`;
    };

    return (
        <div className="glass-panel rounded-xl p-4 w-80">
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <Download className="text-[#00E6FF]" size={18} />
                    <span className="text-sm font-bold tracking-wider text-white">DATA EXPORT</span>
                </div>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-white transition-colors"
                >
                    ×
                </button>
            </div>

            {/* Current State */}
            <div className="bg-black/30 rounded-lg p-3 mb-4">
                <div className="flex justify-between text-xs mb-2">
                    <span className="text-gray-400">Current Tick</span>
                    <span className="text-[#00E6FF] font-bold">{currentTick.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Entities Tracked</span>
                    <span className="text-[#00FF88] font-bold">{entityCount.toLocaleString()}</span>
                </div>
            </div>

            {/* Export Buttons */}
            <div className="space-y-2 mb-4">
                <button
                    onClick={onExportCSV}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 text-white py-2 px-4 rounded-lg transition-all duration-200"
                >
                    <FileSpreadsheet size={16} />
                    <span className="text-sm font-medium">Export CSV</span>
                </button>

                <button
                    onClick={onExportJSON}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white py-2 px-4 rounded-lg transition-all duration-200"
                >
                    <FileJson size={16} />
                    <span className="text-sm font-medium">Export JSON</span>
                </button>
            </div>

            {/* DOI Citation */}
            <div className="border-t border-white/10 pt-4">
                <div className="text-[10px] text-gray-400 mb-2 font-bold">CITATION</div>

                <div className="bg-black/30 rounded-lg p-2 mb-2">
                    <div className="flex items-center justify-between gap-2">
                        <code className="text-[10px] text-[#00E6FF] break-all">{doi}</code>
                        <button
                            onClick={handleCopyDOI}
                            className="flex-shrink-0 text-gray-400 hover:text-white transition-colors"
                        >
                            {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        </button>
                    </div>
                </div>

                <div className="text-[9px] text-gray-500 leading-relaxed">
                    {generateCitation()}
                </div>
            </div>

            {/* Info */}
            <div className="mt-4 text-[9px] text-gray-500 text-center">
                Exports include time-series data, species stats, and ecosystem metrics
            </div>
        </div>
    );
};

export default DataExportPanel;
