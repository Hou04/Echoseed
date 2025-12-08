
import React, { useMemo } from 'react';
import { ClimateGrid } from '../services/engine/ClimateSystem';
import { Thermometer, Droplets, Wind, MapPin, TrendingDown, Zap, AlertTriangle } from 'lucide-react';

interface ScientificOverlayProps {
    climateGrid: ClimateGrid;
    migrationRoutes: { startX: number; startY: number; endX: number; endY: number; speciesId: string; entityCount: number }[];
    mutationHotspots: { x: number; y: number; intensity: number }[];
    extinctionRisks: { speciesId: string; risk: number; population: number }[];
    territories: { id: string; center: { x: number; y: number }; radius: number; ownerId: string | null }[];
    visible: boolean;
    layerType: 'temperature' | 'humidity' | 'migration' | 'mutation' | 'extinction' | 'territories';
}

const ScientificOverlay: React.FC<ScientificOverlayProps> = ({
    climateGrid,
    migrationRoutes,
    mutationHotspots,
    extinctionRisks,
    territories,
    visible,
    layerType
}) => {
    if (!visible) return null;

    // Temperature heatmap rendering
    const temperatureOverlay = useMemo(() => {
        if (layerType !== 'temperature' || !climateGrid.cells) return null;

        return (
            <div className="absolute inset-0 pointer-events-none">
                {climateGrid.cells.map((col, x) =>
                    col.map((cell, y) => {
                        // Map temperature to color: cold (blue) to hot (red)
                        const normalizedTemp = Math.max(0, Math.min(1, (cell.temperature + 30) / 60));
                        const hue = (1 - normalizedTemp) * 240; // 240 (blue) to 0 (red)
                        const opacity = 0.3 + normalizedTemp * 0.2;

                        return (
                            <div
                                key={`temp-${x}-${y}`}
                                className="absolute"
                                style={{
                                    left: `${(x * climateGrid.cellSize / 800) * 100}%`,
                                    top: `${(y * climateGrid.cellSize / 600) * 100}%`,
                                    width: `${(climateGrid.cellSize / 800) * 100}%`,
                                    height: `${(climateGrid.cellSize / 600) * 100}%`,
                                    backgroundColor: `hsla(${hue}, 80%, 50%, ${opacity})`,
                                }}
                            />
                        );
                    })
                )}
            </div>
        );
    }, [climateGrid, layerType]);

    // Humidity overlay
    const humidityOverlay = useMemo(() => {
        if (layerType !== 'humidity' || !climateGrid.cells) return null;

        return (
            <div className="absolute inset-0 pointer-events-none">
                {climateGrid.cells.map((col, x) =>
                    col.map((cell, y) => {
                        const normalizedHumidity = cell.humidity / 100;
                        const opacity = 0.1 + normalizedHumidity * 0.4;

                        return (
                            <div
                                key={`hum-${x}-${y}`}
                                className="absolute"
                                style={{
                                    left: `${(x * climateGrid.cellSize / 800) * 100}%`,
                                    top: `${(y * climateGrid.cellSize / 600) * 100}%`,
                                    width: `${(climateGrid.cellSize / 800) * 100}%`,
                                    height: `${(climateGrid.cellSize / 600) * 100}%`,
                                    backgroundColor: `rgba(100, 149, 237, ${opacity})`,
                                }}
                            />
                        );
                    })
                )}
            </div>
        );
    }, [climateGrid, layerType]);

    // Migration routes overlay
    const migrationOverlay = useMemo(() => {
        if (layerType !== 'migration') return null;

        return (
            <svg className="absolute inset-0 pointer-events-none" viewBox="0 0 800 600">
                <defs>
                    <marker
                        id="arrowhead"
                        markerWidth="10"
                        markerHeight="7"
                        refX="9"
                        refY="3.5"
                        orient="auto"
                    >
                        <polygon points="0 0, 10 3.5, 0 7" fill="#00E6FF" />
                    </marker>
                </defs>
                {migrationRoutes.map((route, i) => (
                    <g key={`route-${i}`}>
                        <line
                            x1={route.startX}
                            y1={route.startY}
                            x2={route.endX}
                            y2={route.endY}
                            stroke="#00E6FF"
                            strokeWidth={Math.min(5, route.entityCount / 2)}
                            strokeOpacity={0.7}
                            markerEnd="url(#arrowhead)"
                            strokeDasharray="5,5"
                        />
                        <circle
                            cx={route.startX}
                            cy={route.startY}
                            r={5}
                            fill="#00FF88"
                            opacity={0.8}
                        />
                    </g>
                ))}
            </svg>
        );
    }, [migrationRoutes, layerType]);

    // Mutation hotspots overlay
    const mutationOverlay = useMemo(() => {
        if (layerType !== 'mutation') return null;

        return (
            <svg className="absolute inset-0 pointer-events-none" viewBox="0 0 800 600">
                <defs>
                    <radialGradient id="mutationGradient">
                        <stop offset="0%" stopColor="#B200FF" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="#B200FF" stopOpacity="0" />
                    </radialGradient>
                </defs>
                {mutationHotspots.map((hotspot, i) => (
                    <g key={`mutation-${i}`}>
                        <circle
                            cx={hotspot.x}
                            cy={hotspot.y}
                            r={30 + hotspot.intensity * 20}
                            fill="url(#mutationGradient)"
                        />
                        <circle
                            cx={hotspot.x}
                            cy={hotspot.y}
                            r={5}
                            fill="#B200FF"
                            className="animate-pulse"
                        />
                    </g>
                ))}
            </svg>
        );
    }, [mutationHotspots, layerType]);

    // Extinction risk overlay
    const extinctionOverlay = useMemo(() => {
        if (layerType !== 'extinction') return null;

        const highRiskSpecies = extinctionRisks.filter(s => s.risk > 0.3);

        return (
            <div className="absolute top-20 left-4 glass-panel p-4 rounded-lg max-w-xs">
                <div className="flex items-center gap-2 mb-3 text-red-400">
                    <AlertTriangle size={16} />
                    <span className="text-xs font-bold tracking-wider">EXTINCTION RISK MONITOR</span>
                </div>
                {highRiskSpecies.length === 0 ? (
                    <div className="text-sm text-green-400">All species stable</div>
                ) : (
                    <div className="space-y-2">
                        {highRiskSpecies.map(species => (
                            <div key={species.speciesId} className="flex items-center justify-between">
                                <span className="text-xs text-gray-300">{species.speciesId}</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500">Pop: {species.population}</span>
                                    <div
                                        className="h-2 w-16 bg-gray-700 rounded-full overflow-hidden"
                                    >
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{
                                                width: `${species.risk * 100}%`,
                                                backgroundColor: species.risk > 0.7 ? '#FF4444' : species.risk > 0.4 ? '#FFAA00' : '#FFFF00'
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }, [extinctionRisks, layerType]);

    // Territory overlay
    const territoryOverlay = useMemo(() => {
        if (layerType !== 'territories') return null;

        const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
        const speciesColors: Map<string, string> = new Map();
        let colorIndex = 0;

        return (
            <svg className="absolute inset-0 pointer-events-none" viewBox="0 0 800 600">
                {territories.map((territory, i) => {
                    if (!territory.ownerId) return null;

                    if (!speciesColors.has(territory.ownerId)) {
                        speciesColors.set(territory.ownerId, colors[colorIndex % colors.length]);
                        colorIndex++;
                    }
                    const color = speciesColors.get(territory.ownerId)!;

                    return (
                        <g key={territory.id}>
                            <circle
                                cx={territory.center.x}
                                cy={territory.center.y}
                                r={territory.radius}
                                fill={color}
                                fillOpacity={0.2}
                                stroke={color}
                                strokeWidth={2}
                                strokeOpacity={0.5}
                            />
                            <text
                                x={territory.center.x}
                                y={territory.center.y}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill={color}
                                fontSize="8"
                                fontFamily="monospace"
                            >
                                {territory.ownerId}
                            </text>
                        </g>
                    );
                })}
            </svg>
        );
    }, [territories, layerType]);

    return (
        <>
            {temperatureOverlay}
            {humidityOverlay}
            {migrationOverlay}
            {mutationOverlay}
            {extinctionOverlay}
            {territoryOverlay}
        </>
    );
};

export default ScientificOverlay;
