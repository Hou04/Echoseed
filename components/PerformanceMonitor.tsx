import React, { useState, useEffect, useRef } from 'react';
import { Activity, Cpu, HardDrive, Clock, Gauge, TrendingUp, TrendingDown } from 'lucide-react';

interface PerformanceData {
    fps: number;
    frameTime: number;
    entityCount: number;
    memoryUsed: number;
    tickRate: number;
    collisionChecks: number;
}

/**
 * PerformanceMonitor - Real-time performance tracking and display
 * Optimized for minimal overhead
 */
export const PerformanceMonitor: React.FC<{
    isVisible?: boolean;
    onFpsUpdate?: (fps: number) => void;
}> = ({ isVisible = true, onFpsUpdate }) => {
    const [data, setData] = useState<PerformanceData>({
        fps: 60,
        frameTime: 16.67,
        entityCount: 0,
        memoryUsed: 0,
        tickRate: 0,
        collisionChecks: 0
    });

    const frameCountRef = useRef(0);
    const lastTimeRef = useRef(performance.now());
    const fpsHistoryRef = useRef<number[]>([]);

    useEffect(() => {
        let animationId: number;

        const measureFrame = () => {
            frameCountRef.current++;
            const now = performance.now();
            const elapsed = now - lastTimeRef.current;

            if (elapsed >= 1000) {
                const fps = Math.round((frameCountRef.current * 1000) / elapsed);
                fpsHistoryRef.current.push(fps);
                if (fpsHistoryRef.current.length > 60) {
                    fpsHistoryRef.current.shift();
                }

                // Get memory if available
                let memoryUsed = 0;
                if ((performance as any).memory) {
                    memoryUsed = Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024);
                }

                setData(prev => ({
                    ...prev,
                    fps,
                    frameTime: +(1000 / fps).toFixed(2),
                    memoryUsed
                }));

                if (onFpsUpdate) {
                    onFpsUpdate(fps);
                }

                frameCountRef.current = 0;
                lastTimeRef.current = now;
            }

            animationId = requestAnimationFrame(measureFrame);
        };

        measureFrame();

        return () => {
            cancelAnimationFrame(animationId);
        };
    }, [onFpsUpdate]);

    if (!isVisible) return null;

    const avgFps = fpsHistoryRef.current.length > 0
        ? Math.round(fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length)
        : 60;

    const fpsStatus = data.fps >= 55 ? 'good' : data.fps >= 30 ? 'warning' : 'critical';
    const statusColors = {
        good: 'text-green-400',
        warning: 'text-yellow-400',
        critical: 'text-red-400'
    };

    return (
        <div className="glass-panel-ultra rounded-lg p-3 text-xs font-mono space-y-2 min-w-[180px]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-gray-400 uppercase tracking-wider flex items-center gap-1">
                    <Gauge size={12} /> Performance
                </span>
                <div className={`status-dot ${fpsStatus === 'good' ? '' : fpsStatus === 'warning' ? 'warning' : 'danger'}`} />
            </div>

            {/* FPS Display */}
            <div className="flex items-center justify-between">
                <span className="text-gray-500 flex items-center gap-1">
                    <Activity size={10} /> FPS
                </span>
                <div className="flex items-center gap-2">
                    <span className={`${statusColors[fpsStatus]} font-bold`}>{data.fps}</span>
                    <span className="text-gray-600">/ 60</span>
                </div>
            </div>

            {/* FPS Graph */}
            <div className="h-8 flex items-end gap-px">
                {fpsHistoryRef.current.slice(-30).map((fps, i) => (
                    <div
                        key={i}
                        className="flex-1 transition-all duration-100"
                        style={{
                            height: `${Math.min(100, (fps / 60) * 100)}%`,
                            backgroundColor: fps >= 55 ? '#00FF88' : fps >= 30 ? '#FFAA00' : '#FF4444',
                            opacity: 0.3 + (i / 30) * 0.7
                        }}
                    />
                ))}
            </div>

            {/* Frame Time */}
            <div className="flex items-center justify-between">
                <span className="text-gray-500 flex items-center gap-1">
                    <Clock size={10} /> Frame
                </span>
                <span className="text-glow-cyan">{data.frameTime}ms</span>
            </div>

            {/* Memory */}
            <div className="flex items-center justify-between">
                <span className="text-gray-500 flex items-center gap-1">
                    <HardDrive size={10} /> Memory
                </span>
                <span className="text-glow-purple">{data.memoryUsed}MB</span>
            </div>

            {/* Average FPS */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <span className="text-gray-500">Avg FPS</span>
                <div className="flex items-center gap-1">
                    {avgFps >= data.fps ? (
                        <TrendingUp size={10} className="text-green-400" />
                    ) : (
                        <TrendingDown size={10} className="text-red-400" />
                    )}
                    <span className="text-gray-300">{avgFps}</span>
                </div>
            </div>
        </div>
    );
};

/**
 * usePerformance - Hook for performance tracking
 */
export function usePerformance() {
    const [fps, setFps] = useState(60);
    const [isOptimal, setIsOptimal] = useState(true);

    const frameCountRef = useRef(0);
    const lastTimeRef = useRef(performance.now());

    useEffect(() => {
        let animationId: number;

        const measure = () => {
            frameCountRef.current++;
            const now = performance.now();

            if (now - lastTimeRef.current >= 1000) {
                const currentFps = Math.round(
                    (frameCountRef.current * 1000) / (now - lastTimeRef.current)
                );
                setFps(currentFps);
                setIsOptimal(currentFps >= 50);
                frameCountRef.current = 0;
                lastTimeRef.current = now;
            }

            animationId = requestAnimationFrame(measure);
        };

        measure();

        return () => cancelAnimationFrame(animationId);
    }, []);

    return { fps, isOptimal };
}

/**
 * Profiler - Component for profiling code sections
 */
export class Profiler {
    private static marks: Map<string, number> = new Map();
    private static measurements: Map<string, number[]> = new Map();

    static start(name: string): void {
        this.marks.set(name, performance.now());
    }

    static end(name: string): number {
        const startTime = this.marks.get(name);
        if (!startTime) return 0;

        const duration = performance.now() - startTime;

        if (!this.measurements.has(name)) {
            this.measurements.set(name, []);
        }

        const measurements = this.measurements.get(name)!;
        measurements.push(duration);

        // Keep only last 100 measurements
        if (measurements.length > 100) {
            measurements.shift();
        }

        return duration;
    }

    static getAverage(name: string): number {
        const measurements = this.measurements.get(name);
        if (!measurements || measurements.length === 0) return 0;
        return measurements.reduce((a, b) => a + b, 0) / measurements.length;
    }

    static getStats(name: string): { avg: number; min: number; max: number; count: number } {
        const measurements = this.measurements.get(name);
        if (!measurements || measurements.length === 0) {
            return { avg: 0, min: 0, max: 0, count: 0 };
        }

        return {
            avg: measurements.reduce((a, b) => a + b, 0) / measurements.length,
            min: Math.min(...measurements),
            max: Math.max(...measurements),
            count: measurements.length
        };
    }

    static clear(name?: string): void {
        if (name) {
            this.marks.delete(name);
            this.measurements.delete(name);
        } else {
            this.marks.clear();
            this.measurements.clear();
        }
    }

    static getAllStats(): Record<string, { avg: number; min: number; max: number; count: number }> {
        const result: Record<string, { avg: number; min: number; max: number; count: number }> = {};
        for (const name of this.measurements.keys()) {
            result[name] = this.getStats(name);
        }
        return result;
    }
}

/**
 * AutoOptimizer - Automatically adjust settings based on performance
 */
export class AutoOptimizer {
    private targetFps: number;
    private currentLevel: number = 3; // 1-5 quality levels
    private fpsHistory: number[] = [];
    private onQualityChange: (level: number) => void;

    constructor(targetFps: number = 55, onQualityChange: (level: number) => void = () => { }) {
        this.targetFps = targetFps;
        this.onQualityChange = onQualityChange;
    }

    update(fps: number): void {
        this.fpsHistory.push(fps);
        if (this.fpsHistory.length > 30) {
            this.fpsHistory.shift();
        }

        // Only adjust after collecting enough data
        if (this.fpsHistory.length < 10) return;

        const avgFps = this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length;

        // Adjust quality based on performance
        if (avgFps < this.targetFps - 10 && this.currentLevel > 1) {
            this.currentLevel--;
            this.onQualityChange(this.currentLevel);
            this.fpsHistory = []; // Reset after change
        } else if (avgFps > this.targetFps + 5 && this.currentLevel < 5) {
            this.currentLevel++;
            this.onQualityChange(this.currentLevel);
            this.fpsHistory = [];
        }
    }

    getQualityLevel(): number {
        return this.currentLevel;
    }

    getRecommendations(): string[] {
        const recommendations: string[] = [];

        if (this.currentLevel <= 2) {
            recommendations.push('Reduce particle count');
            recommendations.push('Disable post-processing effects');
        }
        if (this.currentLevel <= 3) {
            recommendations.push('Lower entity render detail');
        }

        return recommendations;
    }
}

export default PerformanceMonitor;
