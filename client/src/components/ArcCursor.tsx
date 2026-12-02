import React, { useEffect, useRef } from 'react';

interface TrailNode {
  x: number;
  y: number;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface ArcCursorProps {
  coreColor?: string;
  glowColor?: string;
  sparkColor?: string;
  maxPoints?: number;
}

function drawJaggedBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number,
  segments = 5
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const nx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter;
    const ny = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
    ctx.lineTo(nx, ny);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function ArcCursor({
  coreColor = '#fef08a',
  glowColor = '#facc15',
  sparkColor = '#c4b5fd',
  maxPoints = 18,
}: ArcCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const trail: TrailNode[] = [];
    const sparks: Spark[] = [];
    let rafId = 0;
    let lastSpawnX = -999;
    let lastSpawnY = -999;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const dx = e.clientX - lastSpawnX;
      const dy = e.clientY - lastSpawnY;
      if (dx * dx + dy * dy < 36) return;
      lastSpawnX = e.clientX;
      lastSpawnY = e.clientY;
      trail.push({ x: e.clientX, y: e.clientY, life: 1 });
      if (trail.length > maxPoints) trail.shift();

      if (Math.random() < 0.45) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 2.2;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: Math.random() > 0.4 ? glowColor : sparkColor,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      trail.push({ x: e.clientX, y: e.clientY, life: 1.25 });
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.8 + Math.random() * 4.5;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: i % 2 === 0 ? glowColor : sparkColor,
        });
      }
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      // Decay trail
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.065;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }

      // Draw crackling electric arcs between consecutive trail nodes
      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const alpha = Math.max(0, Math.min(1, curr.life));
          const segDist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
          const jitter = Math.min(18, Math.max(4, segDist * 0.35));

          // Outer electric glow
          ctx.globalAlpha = alpha * 0.65;
          ctx.strokeStyle = glowColor;
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 2.6 * alpha;
          drawJaggedBolt(ctx, prev.x, prev.y, curr.x, curr.y, jitter, 4);

          // Crisp hot core
          ctx.globalAlpha = alpha * 0.95;
          ctx.strokeStyle = coreColor;
          ctx.shadowBlur = 4;
          ctx.lineWidth = 1.1 * alpha;
          drawJaggedBolt(ctx, prev.x, prev.y, curr.x, curr.y, jitter * 0.45, 4);

          // Occasional secondary fork arc
          if (Math.random() < 0.22 && segDist > 10) {
            ctx.globalAlpha = alpha * 0.45;
            ctx.strokeStyle = sparkColor;
            ctx.shadowColor = sparkColor;
            ctx.shadowBlur = 8;
            ctx.lineWidth = 1;
            drawJaggedBolt(
              ctx,
              curr.x,
              curr.y,
              curr.x + (Math.random() - 0.5) * 44,
              curr.y + (Math.random() - 0.5) * 44,
              10,
              3
            );
          }
        }
        ctx.restore();
      }

      // Draw & update micro-sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= 0.055;

        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.6 * s.life + 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [coreColor, glowColor, sparkColor, maxPoints]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50" />;
}

export default ArcCursor;
