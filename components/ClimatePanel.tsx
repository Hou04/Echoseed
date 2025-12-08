
import React from 'react';
import { ClimateCell } from '../services/engine/ClimateSystem';
import { Thermometer, Droplets, Wind, Mountain, Gauge } from 'lucide-react';

interface ClimatePanelProps {
    climate: ClimateCell;
    position: { x: number; y: number };
    onClose: () => void;
}

const ClimatePanel: React.FC<ClimatePanelProps> = ({ climate, position, onClose }) => {
    const getTemperatureColor = (temp: number) => {
        if (temp < 0) return 'text-blue-400';
        if (temp < 15) return 'text-cyan-400';
        if (temp < 25) return 'text-green-400';
        if (temp < 35) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getHumidityColor = (humidity: number) => {
        if (humidity < 30) return 'text-yellow-400';
        if (humidity < 60) return 'text-green-400';
        return 'text-blue-400';
    };

    const windSpeed = climate.windSpeed.toFixed(1);
    const windDirection = Math.atan2(climate.windDirection.y, climate.windDirection.x) * (180 / Math.PI);

    return (
        <div className="glass-panel rounded-xl p-4 w-64">
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <Thermometer className="text-[#00E6FF]" size={18} />
                    <span className="text-sm font-bold tracking-wider text-white">CLIMATE DATA</span>
                </div>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-white transition-colors"
                >
                    ×
                </button>
            </div>

            <div className="text-[10px] text-gray-500 mb-3">
                Position: ({Math.round(position.x)}, {Math.round(position.y)})
            </div>

            <div className="space-y-3">
                {/* Temperature */}
                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Thermometer size={14} className={getTemperatureColor(climate.temperature)} />
                            <span className="text-xs text-gray-400">Temperature</span>
                        </div>
                        <span className={`text-lg font-bold ${getTemperatureColor(climate.temperature)}`}>
                            {climate.temperature.toFixed(1)}°C
                        </span>
                    </div>
                    <div className="mt-2 h-1 bg-gray-700 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-blue-500 via-green-500 to-red-500 transition-all"
                            style={{ width: `${Math.max(0, Math.min(100, (climate.temperature + 30) / 0.6))}%` }}
                        />
                    </div>
                </div>

                {/* Humidity */}
                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Droplets size={14} className={getHumidityColor(climate.humidity)} />
                            <span className="text-xs text-gray-400">Humidity</span>
                        </div>
                        <span className={`text-lg font-bold ${getHumidityColor(climate.humidity)}`}>
                            {climate.humidity.toFixed(0)}%
                        </span>
                    </div>
                    <div className="mt-2 h-1 bg-gray-700 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-blue-400 transition-all"
                            style={{ width: `${climate.humidity}%` }}
                        />
                    </div>
                </div>

                {/* Pressure */}
                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Gauge size={14} className="text-purple-400" />
                            <span className="text-xs text-gray-400">Pressure</span>
                        </div>
                        <span className="text-lg font-bold text-purple-400">
                            {climate.pressure.toFixed(0)} hPa
                        </span>
                    </div>
                </div>

                {/* Wind */}
                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Wind
                                size={14}
                                className="text-cyan-400 transition-transform"
                                style={{ transform: `rotate(${windDirection}deg)` }}
                            />
                            <span className="text-xs text-gray-400">Wind</span>
                        </div>
                        <span className="text-lg font-bold text-cyan-400">
                            {windSpeed} m/s
                        </span>
                    </div>
                </div>

                {/* Elevation */}
                <div className="bg-black/30 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Mountain size={14} className="text-amber-400" />
                            <span className="text-xs text-gray-400">Elevation</span>
                        </div>
                        <span className="text-lg font-bold text-amber-400">
                            {climate.elevation.toFixed(0)}m
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClimatePanel;
