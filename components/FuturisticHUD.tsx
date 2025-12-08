import React, { useState, useEffect, useRef } from 'react';
import { Activity, Cpu, Database, Wifi, Shield, Zap, Eye, Terminal } from 'lucide-react';

interface FuturisticHUDProps {
    isSimulationRunning: boolean;
    tick: number;
    agentCount: number;
    speciesCount: number;
    fps: number;
    cpuUsage?: number;
}

/**
 * FuturisticHUD - A cyberpunk-style heads-up display overlay
 * Features holographic effects, glitch animations, and real-time data streams
 */
export const FuturisticHUD: React.FC<FuturisticHUDProps> = ({
    isSimulationRunning,
    tick,
    agentCount,
    speciesCount,
    fps,
    cpuUsage = 0
}) => {
    const [glitchActive, setGlitchActive] = useState(false);
    const [particles] = useState(() =>
        Array.from({ length: 20 }, (_, i) => ({
            id: i,
            x: Math.random() * 100,
            y: Math.random() * 100,
            delay: Math.random() * 5
        }))
    );

    // Random glitch effect
    useEffect(() => {
        const glitchInterval = setInterval(() => {
            if (Math.random() < 0.1) {
                setGlitchActive(true);
                setTimeout(() => setGlitchActive(false), 150);
            }
        }, 2000);
        return () => clearInterval(glitchInterval);
    }, []);

    return (
        <>
            {/* Floating Particles Background */}
            <div className="particles pointer-events-none fixed inset-0 z-0">
                {particles.map(p => (
                    <div
                        key={p.id}
                        className="particle"
                        style={{
                            left: `${p.x}%`,
                            bottom: '0',
                            animationDelay: `${p.delay}s`
                        }}
                    />
                ))}
            </div>

            {/* Top Left - System Status */}
            <div className="fixed top-4 left-4 z-50">
                <div className="glass-panel-ultra rounded-lg p-4 min-w-[200px] relative holographic">
                    {/* HUD Corners */}
                    <div className="hud-corner hud-corner-tl" />
                    <div className="hud-corner hud-corner-tr" />
                    <div className="hud-corner hud-corner-bl" />
                    <div className="hud-corner hud-corner-br" />

                    <div className="flex items-center gap-2 mb-3">
                        <div className={`status-dot ${isSimulationRunning ? '' : 'warning'}`} />
                        <span className={`text-xs uppercase tracking-widest ${glitchActive ? 'glitch' : ''}`}
                            data-text="ECHOSEED">
                            ECHOSEED
                        </span>
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500 flex items-center gap-1">
                                <Activity size={10} /> STATUS
                            </span>
                            <span className={`text-glow-${isSimulationRunning ? 'green' : 'cyan'}`}>
                                {isSimulationRunning ? 'ACTIVE' : 'STANDBY'}
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500 flex items-center gap-1">
                                <Cpu size={10} /> TICK
                            </span>
                            <span className="text-glow-cyan font-mono">{tick.toString().padStart(6, '0')}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500 flex items-center gap-1">
                                <Zap size={10} /> FPS
                            </span>
                            <span className={`font-mono ${fps < 30 ? 'text-yellow-400' : 'text-glow-green'}`}>
                                {fps}
                            </span>
                        </div>
                    </div>

                    <div className="mt-3 energy-bar" style={{ width: `${Math.min(100, fps / 60 * 100)}%` }} />
                </div>
            </div>

            {/* Top Right - Entity Monitor */}
            <div className="fixed top-4 right-4 z-50">
                <div className="glass-panel-ultra rounded-lg p-4 min-w-[180px] neon-border">
                    <div className="text-xs uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                        <Eye size={12} className="text-cyan-400" />
                        BIOME SCAN
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="text-center">
                            <div className="text-2xl font-bold text-shimmer">{agentCount}</div>
                            <div className="text-[10px] text-gray-500 uppercase">Entities</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-glow-purple">{speciesCount}</div>
                            <div className="text-[10px] text-gray-500 uppercase">Species</div>
                        </div>
                    </div>

                    <div className="mt-3 h-1 bg-gray-800 rounded overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-green-500 transition-all duration-500"
                            style={{ width: `${Math.min(100, agentCount / 10)}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Bottom Left - Quick Stats */}
            <div className="fixed bottom-4 left-4 z-50">
                <div className="glass-panel rounded-lg px-4 py-2 flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                        <Database size={12} className="text-cyan-400" />
                        <span className="text-gray-400">MEM:</span>
                        <span className="text-glow-cyan font-mono">
                            {(performance as any).memory?.usedJSHeapSize
                                ? `${Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024)}MB`
                                : 'N/A'
                            }
                        </span>
                    </div>
                    <div className="w-px h-4 bg-gray-700" />
                    <div className="flex items-center gap-2">
                        <Shield size={12} className="text-green-400" />
                        <span className="text-gray-400">OPT:</span>
                        <span className="text-glow-green font-mono">SPATIAL</span>
                    </div>
                </div>
            </div>

            {/* Bottom Right - Mode Indicator */}
            <div className="fixed bottom-4 right-4 z-50">
                <div className="glass-panel rounded-lg px-4 py-2 cyber-btn">
                    <div className="flex items-center gap-2 text-xs">
                        <Terminal size={12} className="text-purple-400" />
                        <span className="typing-cursor text-glow-purple">SIMULATION MODE</span>
                    </div>
                </div>
            </div>

            {/* Scanline Overlay Enhancement */}
            <div className="fixed inset-0 pointer-events-none z-[9998] data-stream opacity-30" />
        </>
    );
};

/**
 * HolographicPanel - A panel with holographic shimmer effect
 */
interface HolographicPanelProps {
    title: string;
    children: React.ReactNode;
    className?: string;
    icon?: React.ReactNode;
}

export const HolographicPanel: React.FC<HolographicPanelProps> = ({
    title,
    children,
    className = '',
    icon
}) => {
    return (
        <div className={`glass-panel-ultra rounded-xl p-4 relative holographic ${className}`}>
            {/* Corner Decorations */}
            <div className="absolute top-0 left-0 w-6 h-6 border-l-2 border-t-2 border-cyan-500/50 rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-6 h-6 border-r-2 border-t-2 border-cyan-500/50 rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-l-2 border-b-2 border-cyan-500/50 rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-r-2 border-b-2 border-cyan-500/50 rounded-br-lg" />

            {/* Header */}
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-cyan-500/20">
                {icon && <span className="text-cyan-400">{icon}</span>}
                <h3 className="text-sm font-bold tracking-widest text-shimmer uppercase">{title}</h3>
            </div>

            {/* Content */}
            <div className="relative z-10">
                {children}
            </div>
        </div>
    );
};

/**
 * CyberButton - Futuristic button with hover effects
 */
interface CyberButtonProps {
    children: React.ReactNode;
    onClick?: () => void;
    variant?: 'primary' | 'secondary' | 'danger';
    className?: string;
    disabled?: boolean;
}

export const CyberButton: React.FC<CyberButtonProps> = ({
    children,
    onClick,
    variant = 'primary',
    className = '',
    disabled = false
}) => {
    const variantStyles = {
        primary: 'border-cyan-500/50 hover:border-cyan-400 hover:shadow-cyan-500/30',
        secondary: 'border-purple-500/50 hover:border-purple-400 hover:shadow-purple-500/30',
        danger: 'border-red-500/50 hover:border-red-400 hover:shadow-red-500/30'
    };

    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`
        cyber-btn px-4 py-2 rounded text-xs uppercase tracking-wider
        transition-all duration-300 
        ${variantStyles[variant]}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${className}
      `}
        >
            {children}
        </button>
    );
};

/**
 * DataStream - Animated data display
 */
interface DataStreamProps {
    label: string;
    value: string | number;
    color?: 'cyan' | 'green' | 'purple';
    trend?: 'up' | 'down' | 'stable';
}

export const DataStream: React.FC<DataStreamProps> = ({
    label,
    value,
    color = 'cyan',
    trend
}) => {
    const colorClasses = {
        cyan: 'text-glow-cyan',
        green: 'text-glow-green',
        purple: 'text-glow-purple'
    };

    const trendIcons = {
        up: '▲',
        down: '▼',
        stable: '◆'
    };

    return (
        <div className="flex items-center justify-between py-1 px-2 rounded bg-black/30">
            <span className="text-gray-500 text-xs uppercase">{label}</span>
            <div className="flex items-center gap-2">
                {trend && (
                    <span className={`text-[10px] ${trend === 'up' ? 'text-green-400' :
                            trend === 'down' ? 'text-red-400' :
                                'text-gray-400'
                        }`}>
                        {trendIcons[trend]}
                    </span>
                )}
                <span className={`font-mono text-sm ${colorClasses[color]}`}>{value}</span>
            </div>
        </div>
    );
};

/**
 * RadarDisplay - Circular radar visualization
 */
interface RadarDisplayProps {
    data: { angle: number; distance: number; type: string }[];
    size?: number;
}

export const RadarDisplay: React.FC<RadarDisplayProps> = ({ data, size = 100 }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const centerX = size / 2;
        const centerY = size / 2;
        const radius = size / 2 - 5;

        // Clear and draw background
        ctx.clearRect(0, 0, size, size);

        // Concentric circles
        ctx.strokeStyle = 'rgba(0, 230, 255, 0.2)';
        ctx.lineWidth = 1;
        [0.25, 0.5, 0.75, 1].forEach(r => {
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius * r, 0, Math.PI * 2);
            ctx.stroke();
        });

        // Cross lines
        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(centerX, size);
        ctx.moveTo(0, centerY);
        ctx.lineTo(size, centerY);
        ctx.strokeStyle = 'rgba(0, 230, 255, 0.1)';
        ctx.stroke();

        // Draw data points
        data.forEach(point => {
            const x = centerX + Math.cos(point.angle) * (point.distance * radius);
            const y = centerY + Math.sin(point.angle) * (point.distance * radius);

            ctx.fillStyle = point.type === 'agent' ? '#00FF88' : '#00E6FF';
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Sweep line
        const time = Date.now() / 1000;
        const sweepAngle = (time * Math.PI) % (Math.PI * 2);

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(
            centerX + Math.cos(sweepAngle) * radius,
            centerY + Math.sin(sweepAngle) * radius
        );
        ctx.strokeStyle = 'rgba(0, 230, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

    }, [data, size]);

    return (
        <div className="radar-sweep rounded-full p-1 bg-black/50 border border-cyan-500/30">
            <canvas ref={canvasRef} width={size} height={size} className="rounded-full" />
        </div>
    );
};

export default FuturisticHUD;
