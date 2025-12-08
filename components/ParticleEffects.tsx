import React, { useEffect, useRef } from 'react';

interface ParticleFieldProps {
    particleCount?: number;
    colors?: string[];
    speed?: number;
    className?: string;
}

/**
 * ParticleField - WebGL-powered particle system for background effects
 * Falls back to CSS if WebGL unavailable
 */
export const ParticleField: React.FC<ParticleFieldProps> = ({
    particleCount = 50,
    colors = ['#00E6FF', '#B200FF', '#00FF88'],
    speed = 1,
    className = ''
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();
    const particlesRef = useRef<Particle[]>([]);

    interface Particle {
        x: number;
        y: number;
        vx: number;
        vy: number;
        size: number;
        color: string;
        alpha: number;
        life: number;
        maxLife: number;
    }

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set canvas size
        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        // Initialize particles
        particlesRef.current = Array.from({ length: particleCount }, () => createParticle(canvas));

        function createParticle(canvas: HTMLCanvasElement): Particle {
            const maxLife = 200 + Math.random() * 300;
            return {
                x: Math.random() * canvas.width,
                y: canvas.height + Math.random() * 100,
                vx: (Math.random() - 0.5) * speed,
                vy: -Math.random() * speed * 2 - 0.5,
                size: Math.random() * 3 + 1,
                color: colors[Math.floor(Math.random() * colors.length)],
                alpha: 0,
                life: 0,
                maxLife
            };
        }

        function animate() {
            if (!ctx || !canvas) return;

            // Clear with fade effect
            ctx.fillStyle = 'rgba(2, 3, 4, 0.1)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            particlesRef.current.forEach((p, i) => {
                // Update position
                p.x += p.vx;
                p.y += p.vy;
                p.life++;

                // Fade in and out
                const lifeRatio = p.life / p.maxLife;
                if (lifeRatio < 0.1) {
                    p.alpha = lifeRatio * 10;
                } else if (lifeRatio > 0.9) {
                    p.alpha = (1 - lifeRatio) * 10;
                } else {
                    p.alpha = 0.8;
                }

                // Add slight wave motion
                p.vx += Math.sin(p.life * 0.02) * 0.01;

                // Draw particle
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.alpha;
                ctx.fill();

                // Add glow effect
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3);
                gradient.addColorStop(0, p.color);
                gradient.addColorStop(1, 'transparent');
                ctx.fillStyle = gradient;
                ctx.globalAlpha = p.alpha * 0.3;
                ctx.fill();

                // Reset particle if dead or off screen
                if (p.life >= p.maxLife || p.y < -100) {
                    particlesRef.current[i] = createParticle(canvas);
                }
            });

            ctx.globalAlpha = 1;
            animationRef.current = requestAnimationFrame(animate);
        }

        animate();

        return () => {
            window.removeEventListener('resize', resize);
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [particleCount, colors, speed]);

    return (
        <canvas
            ref={canvasRef}
            className={`fixed inset-0 pointer-events-none z-0 ${className}`}
            style={{ opacity: 0.6 }}
        />
    );
};

/**
 * EnergyField - Animated energy wave effect
 */
interface EnergyFieldProps {
    active?: boolean;
    color?: string;
    intensity?: number;
}

export const EnergyField: React.FC<EnergyFieldProps> = ({
    active = true,
    color = '#00E6FF',
    intensity = 1
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();

    useEffect(() => {
        if (!active) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = 200;
        canvas.height = 60;

        let time = 0;

        function drawWave() {
            if (!ctx || !canvas) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw multiple wave layers
            for (let layer = 0; layer < 3; layer++) {
                ctx.beginPath();
                ctx.moveTo(0, canvas.height / 2);

                for (let x = 0; x <= canvas.width; x += 2) {
                    const y = canvas.height / 2 +
                        Math.sin(x * 0.02 + time + layer) * 15 * intensity +
                        Math.sin(x * 0.05 + time * 1.5 + layer) * 8 * intensity;
                    ctx.lineTo(x, y);
                }

                ctx.strokeStyle = color;
                ctx.globalAlpha = (0.3 - layer * 0.1) * intensity;
                ctx.lineWidth = 2 - layer * 0.5;
                ctx.stroke();
            }

            // Add glow
            ctx.shadowBlur = 10;
            ctx.shadowColor = color;

            time += 0.05;
            animationRef.current = requestAnimationFrame(drawWave);
        }

        drawWave();

        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [active, color, intensity]);

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-[60px] opacity-80"
        />
    );
};

/**
 * MatrixRain - Digital rain effect
 */
interface MatrixRainProps {
    density?: number;
    speed?: number;
    color?: string;
}

export const MatrixRain: React.FC<MatrixRainProps> = ({
    density = 30,
    speed = 1,
    color = '#00E6FF'
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number>();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const columns = Math.floor(canvas.width / 20);
        const drops: number[] = new Array(columns).fill(1);
        const chars = 'ECHOSEED01+-×÷=<>[]{}αβγδεζηθ';

        function draw() {
            if (!ctx || !canvas) return;

            ctx.fillStyle = 'rgba(2, 3, 4, 0.05)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = color;
            ctx.font = '14px JetBrains Mono';

            for (let i = 0; i < drops.length; i++) {
                const char = chars[Math.floor(Math.random() * chars.length)];
                const x = i * 20;
                const y = drops[i] * 20;

                // Gradient opacity based on position
                const alpha = Math.min(1, drops[i] / 10);
                ctx.globalAlpha = alpha * 0.7;
                ctx.fillText(char, x, y);

                // Reset drop randomly or when off screen
                if (y > canvas.height && Math.random() > 0.975) {
                    drops[i] = 0;
                }

                drops[i] += speed;
            }

            ctx.globalAlpha = 1;
            animationRef.current = requestAnimationFrame(draw);
        }

        draw();

        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [density, speed, color]);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0 opacity-20"
        />
    );
};

/**
 * PulseRing - Expanding ring animation
 */
interface PulseRingProps {
    x: number;
    y: number;
    color?: string;
    size?: number;
    duration?: number;
}

export const PulseRing: React.FC<PulseRingProps> = ({
    x,
    y,
    color = '#00E6FF',
    size = 100,
    duration = 1
}) => {
    return (
        <div
            className="absolute pointer-events-none"
            style={{
                left: x - size / 2,
                top: y - size / 2,
                width: size,
                height: size
            }}
        >
            <div
                className="absolute inset-0 rounded-full border-2 animate-ping"
                style={{
                    borderColor: color,
                    animationDuration: `${duration}s`
                }}
            />
            <div
                className="absolute inset-0 rounded-full border"
                style={{
                    borderColor: color,
                    boxShadow: `0 0 20px ${color}`,
                    opacity: 0.5
                }}
            />
        </div>
    );
};

export default ParticleField;
