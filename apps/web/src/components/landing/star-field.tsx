'use client';

import React, { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  twinklePhase: number;
}

/**
 * Lightweight Canvas 2D animated star field drifting gently outward from center.
 * - Zero Three.js dependency.
 * - Caps devicePixelRatio at 2.
 * - Pauses automatically when tab is hidden.
 * - Honors prefers-reduced-motion.
 */
export function StarField({ className = '', speed = 1 }: { className?: string; speed?: number }): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const driftSpeed = Number.isFinite(speed) ? Math.min(3, Math.max(0, speed)) : 1;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let stars: Star[] = [];

    const createStar = (randomDepth = true): Star => {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 0.45 + 0.02;
      return {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        z: randomDepth ? Math.random() * 0.9 + 0.1 : 1,
        size: Math.random() * 1.15 + 0.35,
        alpha: Math.random() * 0.5 + 0.25,
        twinklePhase: Math.random() * Math.PI * 2,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 640 ? 55 : 110;
      stars = Array.from({ length: count }, () => createStar(true));
    };

    const drawFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.38;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!s) continue;

        if (!prefersReduced) {
          s.z -= 0.00055 * driftSpeed;
          if (s.z <= 0.08) {
            stars[i] = createStar(false);
            continue;
          }
        }

        const scale = 1 / s.z;
        const px = cx + s.x * scale * width * 0.42;
        const py = cy + s.y * scale * height * 0.55;

        if (px < -10 || px > width + 10 || py < -10 || py > height * 0.78) {
          if (!prefersReduced) stars[i] = createStar(false);
          continue;
        }

        const twinkle = prefersReduced ? 1 : 0.78 + 0.22 * Math.sin(time * 0.0012 + s.twinklePhase);
        const depthFade = Math.min(1, (1 - s.z) * 2.2);
        const radius = Math.min(1.8, s.size * (0.55 + depthFade * 0.55));
        const finalAlpha = s.alpha * depthFade * twinkle * 0.85;

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(215, 236, 255, ${finalAlpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    let running = true;
    const loop = (time: number) => {
      if (!running) return;
      drawFrame(time);
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(rafId);
      } else if (!prefersReduced) {
        running = true;
        rafId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    rafId = window.requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
