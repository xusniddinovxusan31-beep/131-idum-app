import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useWinterSeason } from '../context/WinterSeasonContext';

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftPhase: number;
  driftSpeed: number;
  opacity: number;
  isCrystal: boolean;
  isGoldTint: boolean;
  rotation: number;
  rotationSpeed: number;
}

function drawSixPointCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * r, sin * r);
    const midX = cos * r * 0.58;
    const midY = sin * r * 0.58;
    const bLen = r * 0.3;
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + Math.cos(angle + 0.65) * bLen, midY + Math.sin(angle + 0.65) * bLen);
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + Math.cos(angle - 0.65) * bLen, midY + Math.sin(angle - 0.65) * bLen);
  }
  ctx.stroke();
  ctx.restore();
}

function drawSoftSnowFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colorRgb: string,
  alpha: number
) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 1.45);
  grad.addColorStop(0, `rgba(${colorRgb}, ${alpha})`);
  grad.addColorStop(0.55, `rgba(${colorRgb}, ${alpha * 0.55})`);
  grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fill();
}

export const WinterSnowOverlay: React.FC = () => {
  const { newYearMode, snowEnabled } = useWinterSeason();
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!newYearMode || !snowEnabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastTime = performance.now();

    const configureCanvasSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    configureCanvasSize();

    // Gentle ambient density so snowfall enhances winter atmosphere without clutter
    const targetCount = width < 640 ? 28 : width < 1024 ? 42 : 54;
    const flakes: Flake[] = Array.from({ length: targetCount }, (_, idx) => {
      const isCrystal = idx % 3 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: isCrystal ? 4.4 + Math.random() * 2.8 : 1.7 + Math.random() * 2.1,
        speedY: isCrystal ? 0.5 + Math.random() * 0.55 : 0.42 + Math.random() * 0.95,
        driftAmp: 0.25 + Math.random() * 0.45,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.011 + Math.random() * 0.016,
        opacity: isCrystal ? 0.24 + Math.random() * 0.2 : 0.18 + Math.random() * 0.24,
        isCrystal,
        isGoldTint: idx % 13 === 0,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.011,
      };
    });

    const tick = (now: number) => {
      if (!document.hidden) {
        const dt = Math.min((now - lastTime) / 16.667, 2.5);
        lastTime = now;

        ctx.clearRect(0, 0, width, height);

        const isLightTheme =
          theme === 'light' || document.documentElement.getAttribute('data-theme') === 'light';

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.driftPhase += f.driftSpeed * dt;
          f.y += f.speedY * dt;
          f.x += Math.sin(f.driftPhase) * f.driftAmp * dt;
          f.rotation += f.rotationSpeed * dt;

          if (f.y - f.radius * 2 > height + 12) {
            f.y = -f.radius * 2 - 8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 14) f.x = -14;
          if (f.x < -14) f.x = width + 14;

          const rgb = f.isGoldTint
            ? isLightTheme
              ? '202, 146, 20'
              : '245, 185, 22'
            : isLightTheme
              ? '148, 178, 214'
              : '226, 238, 252';

          if (f.isCrystal) {
            ctx.strokeStyle = `rgba(${rgb}, ${f.opacity})`;
            ctx.lineWidth = 1;
            drawSixPointCrystal(ctx, f.x, f.y, f.radius, f.rotation);
          } else {
            drawSoftSnowFlake(ctx, f.x, f.y, f.radius, rgb, f.opacity);
          }
        }
      } else {
        lastTime = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', configureCanvasSize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', configureCanvasSize);
    };
  }, [newYearMode, snowEnabled, theme]);

  if (!newYearMode) return null;

  return (
    <>
      {/* Subtle festive silver-gold top frost hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 z-[28] h-[2px] bg-gradient-to-r from-[#0A1E3D]/0 via-[#93C5FD]/60 via-[#F5B916]/75 to-[#0A1E3D]/0"
      />
      {/* Strictly background-layer snowfall below navbars, floating controls, drawers, and modals */}
      {snowEnabled && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[15]"
        />
      )}
    </>
  );
};
